/**
 * 文献检索智能体
 * 负责从多个数据源检索相关文献
 */

import { BaseAgent } from './base/base-agent';
import { AgentType, Domain } from '@/types/session';
import {
  LiteratureRetrieverInput,
  LiteratureRetrieverOutput,
} from '@/types/literature-retriever';
import { Paper } from '@/types/agent';
import { SemanticScholarAPI } from '@/lib/external-apis/semantic-scholar';
import { PubMedAPI } from '@/lib/external-apis/pubmed';
import { ArxivAPI } from '@/lib/external-apis/arxiv';
import { cacheManager } from '@/lib/redis/cache-manager';
import { DeepSeekClient } from '@/lib/deepseek';
import { redisLogger } from '@/lib/redis/logger';

/**
 * 文献检索智能体类
 */
export class LiteratureRetrieverAgent extends BaseAgent<
  LiteratureRetrieverInput,
  LiteratureRetrieverOutput
> {
  readonly agentType = AgentType.LITERATURE_RETRIEVER;
  readonly dependencies = [AgentType.REQUIREMENTS_ANALYZER];

  private semanticScholar: SemanticScholarAPI;
  private pubmed: PubMedAPI;
  private arxiv: ArxivAPI;

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
    this.semanticScholar = new SemanticScholarAPI();
    this.pubmed = new PubMedAPI();
    this.arxiv = new ArxivAPI();
  }

  protected async run(
    input: LiteratureRetrieverInput,
    sessionId: string
  ): Promise<LiteratureRetrieverOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    // 2. 构建查询字符串
    const query = this.buildQuery(input.researchTopic, input.keywords);

    await redisLogger.info(sessionId, this.agentType, `开始文献检索,查询: ${query}`);

    // 3. 检查缓存
    const cached = await cacheManager.getCachedLiterature(query);
    if (cached) {
      await redisLogger.info(sessionId, this.agentType, `使用缓存结果: ${cached.length}篇论文`);
      return {
        papers: cached,
        totalFound: cached.length,
        sources: this.countSources(cached),
        query,
      };
    }

    // 4. 并行检索多个数据源
    const sources = input.sources || ['semantic_scholar', 'pubmed', 'arxiv'];
    const maxPapers = input.maxPapers || 50;

    const [semanticScholarPapers, pubmedPapers, arxivPapers] = await Promise.all([
      sources.includes('semantic_scholar')
        ? this.fetchSemanticScholar(query, maxPapers, sessionId)
        : Promise.resolve([]),
      sources.includes('pubmed') && input.domain === Domain.BIOMEDICAL
        ? this.fetchPubMed(query, Math.floor(maxPapers / 2), sessionId)
        : Promise.resolve([]),
      sources.includes('arxiv')
        ? this.fetchArxiv(query, Math.floor(maxPapers / 2), sessionId)
        : Promise.resolve([]),
    ]);

    // 5. 合并和去重
    const allPapers = [
      ...semanticScholarPapers,
      ...pubmedPapers,
      ...arxivPapers,
    ];

    const uniquePapers = this.deduplicatePapers(allPapers);

    // 6. 排序和筛选
    const sortedPapers = this.sortPapers(uniquePapers).slice(0, maxPapers);

    await redisLogger.info(
      sessionId,
      this.agentType,
      `文献检索完成,找到${sortedPapers.length}篇论文`
    );

    // 7. 缓存结果
    await cacheManager.cacheLiterature(query, sortedPapers);

    return {
      papers: sortedPapers,
      totalFound: allPapers.length,
      sources: {
        semanticScholar: semanticScholarPapers.length,
        pubmed: pubmedPapers.length,
        arxiv: arxivPapers.length,
      },
      query,
    };
  }

  /**
   * 构建查询字符串
   */
  private buildQuery(topic: string, keywords: string[]): string {
    const queryParts = [topic, ...keywords.slice(0, 5)];
    return queryParts.join(' ');
  }

  /**
   * 从Semantic Scholar检索
   */
  private async fetchSemanticScholar(
    query: string,
    limit: number,
    sessionId: string
  ): Promise<Paper[]> {
    try {
      await redisLogger.info(sessionId, this.agentType, 'Semantic Scholar检索中...');

      const results = await this.semanticScholar.search(query, { limit });

      return results.map(paper => ({
        paperId: paper.paperId,
        title: paper.title,
        authors: paper.authors.map(a => a.name),
        abstract: paper.abstract || '',
        year: paper.year || 0,
        venue: paper.venue || 'Unknown',
        citationCount: paper.citationCount,
        url: paper.url,
        doi: undefined,
      }));
    } catch (error) {
      const err = error as Error;
      await redisLogger.error(
        sessionId,
        this.agentType,
        `Semantic Scholar检索失败: ${err.message}`
      );
      return [];
    }
  }

  /**
   * 从PubMed检索
   */
  private async fetchPubMed(
    query: string,
    limit: number,
    sessionId: string
  ): Promise<Paper[]> {
    try {
      await redisLogger.info(sessionId, this.agentType, 'PubMed检索中...');

      const results = await this.pubmed.search(query, { limit });

      return results.map(paper => ({
        paperId: paper.pmid,
        title: paper.title,
        authors: paper.authors,
        abstract: paper.abstract,
        year: paper.year,
        venue: paper.journal,
        citationCount: 0,
        url: `https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`,
        doi: paper.doi,
      }));
    } catch (error) {
      const err = error as Error;
      await redisLogger.error(
        sessionId,
        this.agentType,
        `PubMed检索失败: ${err.message}`
      );
      return [];
    }
  }

  /**
   * 从arXiv检索
   */
  private async fetchArxiv(
    query: string,
    limit: number,
    sessionId: string
  ): Promise<Paper[]> {
    try {
      await redisLogger.info(sessionId, this.agentType, 'arXiv检索中...');

      const results = await this.arxiv.search(query, { limit });

      return results.map(paper => ({
        paperId: paper.id,
        title: paper.title,
        authors: paper.authors,
        abstract: paper.abstract,
        year: paper.year,
        venue: 'arXiv',
        citationCount: 0,
        url: `https://arxiv.org/abs/${paper.id}`,
        doi: undefined,
      }));
    } catch (error) {
      const err = error as Error;
      await redisLogger.error(
        sessionId,
        this.agentType,
        `arXiv检索失败: ${err.message}`
      );
      return [];
    }
  }

  /**
   * 去重论文
   */
  private deduplicatePapers(papers: Paper[]): Paper[] {
    const seen = new Set<string>();
    const unique: Paper[] = [];

    for (const paper of papers) {
      const key = paper.title.toLowerCase().replace(/\s+/g, '');

      if (!seen.has(key)) {
        seen.add(key);
        unique.push(paper);
      }
    }

    return unique;
  }

  /**
   * 排序论文(按引用数降序)
   */
  private sortPapers(papers: Paper[]): Paper[] {
    return papers.sort((a, b) => b.citationCount - a.citationCount);
  }

  /**
   * 统计各来源数量
   */
  private countSources(papers: Paper[]): {
    semanticScholar: number;
    pubmed: number;
    arxiv: number;
  } {
    return {
      semanticScholar: papers.filter(
        p => !p.venue.includes('PubMed') && p.venue !== 'arXiv'
      ).length,
      pubmed: papers.filter(p => p.venue.includes('PubMed')).length,
      arxiv: papers.filter(p => p.venue === 'arXiv').length,
    };
  }

  /**
   * 验证输入
   */
  protected async validateInput(input: LiteratureRetrieverInput): Promise<void> {
    if (!input.researchTopic || input.researchTopic.trim().length < 5) {
      throw new Error('研究主题至少需要5个字符');
    }

    if (!input.keywords || input.keywords.length === 0) {
      throw new Error('至少需要1个关键词');
    }

    if (!input.domain) {
      throw new Error('学科领域是必填项');
    }
  }
}
