/**
 * 文献检索智能体 - 类型定义
 */

import { Paper } from './agent';
import { Domain } from './session';

/**
 * 文献检索智能体输入
 */
export interface LiteratureRetrieverInput {
  researchTopic: string;        // 研究主题
  keywords: string[];           // 关键词列表
  domain: Domain;               // 学科领域
  maxPapers?: number;           // 最大论文数 (默认50)
  startYear?: number;           // 起始年份
  sources?: Array<'semantic_scholar' | 'pubmed' | 'arxiv'>; // 数据源
}

/**
 * 文献检索智能体输出
 */
export interface LiteratureRetrieverOutput {
  papers: Paper[];              // 检索到的论文列表
  totalFound: number;           // 总共找到的论文数
  sources: {
    semanticScholar: number;    // Semantic Scholar数量
    pubmed: number;             // PubMed数量
    arxiv: number;              // arXiv数量
  };
  query: string;                // 构建的查询字符串
}
