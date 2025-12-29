# AI科学家多智能体助手 - 智能体开发文档 Part 1

> **文档版本**: v1.0.0
> **创建日期**: 2025-12-27
> **适用范围**: MVP v0.1 - v2.0
> **涵盖智能体**: Requirements Analyzer, Literature Retriever, Paper Reader
> **技术栈**: TypeScript + DeepSeek Chat + Semantic Scholar + PubMed + arXiv
> **文档目标**: 提供前3个智能体的完整实现方案

---

## 📚 目录

1. [智能体基类设计](#1-智能体基类设计)
2. [需求分析智能体](#2-需求分析智能体)
3. [文献检索智能体](#3-文献检索智能体)
4. [深度研读智能体](#4-深度研读智能体)
5. [测试与验证](#5-测试与验证)

---

## 1. 智能体基类设计

### 1.1 BaseAgent抽象类

所有智能体都继承自BaseAgent,提供统一的接口和通用功能。

```typescript
// agents/base/base-agent.ts
import { DeepSeekClient } from '@/lib/deepseek';
import { RedisLogger } from '@/lib/redis/logger';
import { AgentOutputManager } from '@/lib/redis/agent-output-manager';

export enum AgentType {
  REQUIREMENTS_ANALYZER = 'requirements_analyzer',
  LITERATURE_RETRIEVER = 'literature_retriever',
  PAPER_READER = 'paper_reader',
  IDEA_GENERATOR = 'idea_generator',
  EXPERIMENT_DESIGNER = 'experiment_designer',
  CODE_EXECUTOR = 'code_executor',
  RESULT_ANALYZER = 'result_analyzer',
  PAPER_WRITER = 'paper_writer',
  PAPER_REVIEWER = 'paper_reviewer',
}

export interface AgentExecutionMetadata {
  startTime: number;
  endTime: number;
  executionTime: number;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  cost?: number;
  retryCount: number;
}

export abstract class BaseAgent<TInput = any, TOutput = any> {
  protected deepseek: DeepSeekClient;
  protected logger: RedisLogger;
  protected outputManager: AgentOutputManager;

  // 子类必须定义
  abstract readonly agentType: AgentType;
  abstract readonly dependencies: AgentType[];

  constructor(
    deepseek: DeepSeekClient,
    logger: RedisLogger,
    outputManager: AgentOutputManager
  ) {
    this.deepseek = deepseek;
    this.logger = logger;
    this.outputManager = outputManager;
  }

  /**
   * 执行智能体
   * @param input 输入参数
   * @param sessionId 会话ID
   * @returns 智能体输出
   */
  async execute(
    input: TInput,
    sessionId: string
  ): Promise<{ output: TOutput; metadata: AgentExecutionMetadata }> {
    const startTime = Date.now();
    let retryCount = 0;
    let lastError: Error | null = null;

    // 记录开始执行
    await this.logger.info(
      sessionId,
      this.agentType,
      `开始执行智能体: ${this.agentType}`
    );

    try {
      // 检查前置依赖
      await this.checkDependencies(sessionId);

      // 执行核心逻辑
      const output = await this.run(input, sessionId);

      // 计算执行时间
      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // 构建元数据
      const metadata: AgentExecutionMetadata = {
        startTime,
        endTime,
        executionTime,
        retryCount,
      };

      // 保存输出到Redis
      await this.outputManager.saveAgentOutput(
        sessionId,
        this.agentType,
        output,
        metadata
      );

      // 记录完成
      await this.logger.info(
        sessionId,
        this.agentType,
        `智能体执行完成,耗时: ${executionTime}ms`
      );

      return { output, metadata };
    } catch (error) {
      lastError = error as Error;

      // 记录错误
      await this.logger.error(
        sessionId,
        this.agentType,
        `智能体执行失败: ${lastError.message}`
      );

      throw lastError;
    }
  }

  /**
   * 核心执行逻辑 (子类必须实现)
   */
  protected abstract run(input: TInput, sessionId: string): Promise<TOutput>;

  /**
   * 验证输入 (子类可选重写)
   */
  protected async validateInput(input: TInput): Promise<void> {
    if (!input) {
      throw new Error('Input is required');
    }
  }

  /**
   * 检查前置依赖 (检查依赖的智能体是否已执行)
   */
  protected async checkDependencies(sessionId: string): Promise<void> {
    for (const dependency of this.dependencies) {
      const output = await this.outputManager.getAgentOutput(
        sessionId,
        dependency
      );

      if (!output) {
        throw new Error(
          `Dependency not satisfied: ${dependency} must be executed first`
        );
      }
    }
  }

  /**
   * 调用DeepSeek (带重试)
   */
  protected async callDeepSeek(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    options?: {
      temperature?: number;
      maxTokens?: number;
      sessionId?: string;
    }
  ): Promise<string> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.deepseek.chat(messages, options);
      } catch (error) {
        lastError = error as Error;

        if (options?.sessionId) {
          await this.logger.warn(
            options.sessionId,
            this.agentType,
            `DeepSeek调用失败 (尝试 ${attempt}/${maxRetries}): ${lastError.message}`
          );
        }

        if (attempt < maxRetries) {
          // 指数退避
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(
      `DeepSeek调用失败,已重试${maxRetries}次: ${lastError?.message}`
    );
  }

  /**
   * 解析JSON输出 (带错误处理)
   */
  protected parseJSON<T>(jsonString: string): T {
    try {
      // 去除可能的markdown代码块标记
      const cleaned = jsonString
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (error) {
      throw new Error(`JSON解析失败: ${error.message}\n原始内容: ${jsonString}`);
    }
  }
}
```

### 1.2 通用类型定义

```typescript
// types/agent.ts
export enum Domain {
  COMPUTER_SCIENCE = 'computer_science',
  GEO_SCIENCE = 'geo_science',
  BIOMEDICAL = 'biomedical',
  PHYSICS = 'physics',
  CHEMISTRY = 'chemistry',
  MATERIALS_SCIENCE = 'materials_science',
}

export enum PaperType {
  LITERATURE_REVIEW = 'literature_review',
  EXPERIMENTAL_REPORT = 'experimental_report',
  CONFERENCE_PAPER = 'conference_paper',
  JOURNAL_PAPER = 'journal_paper',
  THESIS = 'thesis',
}

export interface Paper {
  paperId: string;
  title: string;
  authors: string[];
  abstract: string;
  year: number;
  venue: string;
  citationCount: number;
  url: string;
  pdfUrl?: string;
}
```

---

## 2. 需求分析智能体

### 2.1 功能职责

需求分析智能体是整个流水线的第一个智能体,负责:

1. **识别学科领域**: 根据研究主题自动识别所属学科(计算机科学、地球科学、生物医学等)
2. **提取关键词**: 分析研究主题,提取核心关键词和子领域
3. **生成研究计划**: 规划后续需要执行的智能体和步骤
4. **识别交互点**: 确定需要人工确认的关键节点

### 2.2 输入输出定义

```typescript
// types/requirements-analyzer.ts
export interface RequirementsAnalyzerInput {
  researchTopic: string;       // 研究主题
  paperType: PaperType;         // 文章类型
  domain?: Domain;              // 可选:预设领域
  wordCountTarget?: number;     // 可选:目标字数
  deadline?: string;            // 可选:截止日期
}

export interface RequirementsAnalyzerOutput {
  // 识别的学科领域
  domain: Domain;

  // 提取的关键词
  keywords: string[];

  // 研究计划
  researchPlan: Array<{
    phase: string;              // 阶段名称
    description: string;        // 阶段描述
    agent: string;              // 负责的智能体
    estimatedTime: number;      // 预计耗时(分钟)
  }>;

  // 智能体执行序列
  agentSequence: AgentType[];

  // 人机交互节点
  interactionPoints: Array<{
    step: string;               // 步骤名称
    type: InteractionType;      // 交互类型
    description: string;        // 交互描述
  }>;
}

export enum InteractionType {
  CONFIRM_REQUIREMENTS = 'confirm_requirements',
  SELECT_IDEA = 'select_idea',
  REVIEW_EXPERIMENT = 'review_experiment',
  APPROVE_OUTLINE = 'approve_outline',
  REVIEW_PAPER = 'review_paper',
}
```

### 2.3 Prompt模板

```typescript
// prompts/requirements-analysis.prompt.ts
import { PaperType, Domain } from '@/types/agent';

export function buildRequirementsAnalysisPrompt(
  researchTopic: string,
  paperType: PaperType,
  domain?: Domain
): string {
  const domainHint = domain
    ? `\n用户已指定学科领域: ${domain}`
    : '';

  const paperTypeDescriptions = {
    [PaperType.LITERATURE_REVIEW]: '文献综述 (Literature Review): 系统梳理特定领域的研究现状和发展趋势',
    [PaperType.EXPERIMENTAL_REPORT]: '实验报告 (Experimental Report): 描述实验设计、执行过程和结果分析',
    [PaperType.CONFERENCE_PAPER]: '会议论文 (Conference Paper): 针对学术会议的研究论文',
    [PaperType.JOURNAL_PAPER]: '期刊论文 (Journal Paper): 深度学术研究论文',
    [PaperType.THESIS]: '毕业论文 (Thesis/Dissertation): 学位论文撰写',
  };

  return `# 用户需求分析任务

你是一个专业的科研需求分析专家,请仔细分析以下研究需求并生成结构化的分析结果。

## 输入信息

**研究主题**: ${researchTopic}

**文章类型**: ${paperTypeDescriptions[paperType]}${domainHint}

## 任务要求

请完成以下分析任务:

### 1. 学科领域识别

分析研究主题所属的学科领域,从以下选项中选择最合适的一个:
- computer_science (计算机科学)
- geo_science (地球科学)
- biomedical (生物医学)
- physics (物理学)
- chemistry (化学)
- materials_science (材料科学)

### 2. 关键词提取

提取3-10个核心关键词,包括:
- 主要研究对象或方法
- 相关技术或工具
- 应用领域或场景

### 3. 研究计划生成

根据文章类型,规划详细的研究执行计划,每个阶段包括:
- phase: 阶段名称 (如"文献检索","实验设计"等)
- description: 该阶段的详细描述
- agent: 负责的智能体名称
- estimatedTime: 预计耗时(分钟)

### 4. 智能体执行序列

列出需要依次执行的智能体列表,可选的智能体包括:
- requirements_analyzer (需求分析)
- literature_retriever (文献检索)
- paper_reader (深度研读)
- idea_generator (Idea生成)
- experiment_designer (实验设计)
- code_executor (代码执行)
- result_analyzer (结果分析)
- paper_writer (论文撰写)
- paper_reviewer (论文评审)

### 5. 人机交互节点

识别需要人工确认的关键节点,每个节点包括:
- step: 步骤名称
- type: 交互类型 (confirm_requirements | select_idea | review_experiment | approve_outline | review_paper)
- description: 交互内容描述

## 输出格式

请以JSON格式返回分析结果,严格遵循以下结构:

\`\`\`json
{
  "domain": "computer_science",
  "keywords": ["深度学习", "图像识别", "卷积神经网络"],
  "researchPlan": [
    {
      "phase": "文献检索与分析",
      "description": "检索相关领域的最新文献,了解研究现状",
      "agent": "literature_retriever",
      "estimatedTime": 30
    }
  ],
  "agentSequence": [
    "requirements_analyzer",
    "literature_retriever",
    "paper_reader",
    "idea_generator",
    "experiment_designer",
    "code_executor",
    "result_analyzer",
    "paper_writer",
    "paper_reviewer"
  ],
  "interactionPoints": [
    {
      "step": "Idea选择",
      "type": "select_idea",
      "description": "从生成的多个研究Idea中选择最合适的一个"
    }
  ]
}
\`\`\`

请确保:
1. domain字段必须是预定义的枚举值之一
2. keywords数组包含3-10个关键词
3. researchPlan至少包含5个阶段
4. agentSequence按执行顺序排列
5. interactionPoints标识所有需要人工介入的节点

现在请开始分析并返回JSON结果。`;
}
```

### 2.4 智能体实现

```typescript
// agents/requirements-analyzer.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  RequirementsAnalyzerInput,
  RequirementsAnalyzerOutput,
} from '@/types/requirements-analyzer';
import { buildRequirementsAnalysisPrompt } from '@/prompts/requirements-analysis.prompt';

export class RequirementsAnalyzerAgent extends BaseAgent<
  RequirementsAnalyzerInput,
  RequirementsAnalyzerOutput
> {
  readonly agentType = AgentType.REQUIREMENTS_ANALYZER;
  readonly dependencies: AgentType[] = []; // 无依赖,是第一个智能体

  protected async run(
    input: RequirementsAnalyzerInput,
    sessionId: string
  ): Promise<RequirementsAnalyzerOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    // 2. 构建Prompt
    const prompt = buildRequirementsAnalysisPrompt(
      input.researchTopic,
      input.paperType,
      input.domain
    );

    // 3. 调用DeepSeek
    await this.logger.info(sessionId, this.agentType, '开始调用DeepSeek进行需求分析');

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的科研需求分析专家,擅长识别研究领域、提取关键词和规划研究流程。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3, // 较低温度,保证输出稳定
        maxTokens: 2048,
        sessionId,
      }
    );

    // 4. 解析JSON结果
    const result = this.parseJSON<RequirementsAnalyzerOutput>(response);

    // 5. 验证输出
    this.validateOutput(result);

    await this.logger.info(
      sessionId,
      this.agentType,
      `需求分析完成,识别领域: ${result.domain}, 关键词数量: ${result.keywords.length}`
    );

    return result;
  }

  protected async validateInput(input: RequirementsAnalyzerInput): Promise<void> {
    if (!input.researchTopic || input.researchTopic.trim().length < 10) {
      throw new Error('研究主题至少需要10个字符');
    }

    if (!input.paperType) {
      throw new Error('文章类型是必填项');
    }
  }

  private validateOutput(output: RequirementsAnalyzerOutput): void {
    if (!output.domain) {
      throw new Error('输出缺少domain字段');
    }

    if (!output.keywords || output.keywords.length < 3) {
      throw new Error('至少需要3个关键词');
    }

    if (!output.researchPlan || output.researchPlan.length < 3) {
      throw new Error('研究计划至少需要3个阶段');
    }

    if (!output.agentSequence || output.agentSequence.length < 5) {
      throw new Error('智能体序列至少需要5个智能体');
    }

    if (!output.interactionPoints || output.interactionPoints.length < 1) {
      throw new Error('至少需要1个人机交互节点');
    }
  }
}
```

### 2.5 使用示例

```typescript
// 示例:使用需求分析智能体
import { RequirementsAnalyzerAgent } from '@/agents/requirements-analyzer.agent';
import { DeepSeekClient } from '@/lib/deepseek';
import { RedisLogger } from '@/lib/redis/logger';
import { AgentOutputManager } from '@/lib/redis/agent-output-manager';
import { PaperType } from '@/types/agent';

async function exampleUsage() {
  // 初始化依赖
  const deepseek = new DeepSeekClient({
    apiKey: process.env.DEEPSEEK_API_KEY!,
  }, redis);

  const logger = new RedisLogger();
  const outputManager = new AgentOutputManager();

  // 创建智能体实例
  const agent = new RequirementsAnalyzerAgent(
    deepseek,
    logger,
    outputManager
  );

  // 执行智能体
  const { output, metadata } = await agent.execute(
    {
      researchTopic: '基于Transformer的中文文本分类方法研究',
      paperType: PaperType.CONFERENCE_PAPER,
      wordCountTarget: 8000,
    },
    'session_12345'
  );

  console.log('分析结果:', output);
  console.log('执行元数据:', metadata);
}
```

---

## 3. 文献检索智能体

### 3.1 功能职责

文献检索智能体负责从多个数据源检索相关文献:

1. **多源检索**: 同时从Semantic Scholar、PubMed、arXiv检索
2. **去重合并**: 合并不同来源的结果并去重
3. **排序筛选**: 按引用数和相关性排序,筛选高质量文献
4. **元数据提取**: 提取标题、作者、摘要、引用数等

### 3.2 输入输出定义

```typescript
// types/literature-retriever.ts
import { Paper, Domain } from './agent';

export interface LiteratureRetrieverInput {
  researchTopic: string;        // 研究主题
  keywords: string[];           // 关键词列表
  domain: Domain;               // 学科领域
  maxPapers?: number;           // 最大论文数 (默认50)
  startYear?: number;           // 起始年份
  sources?: Array<'semantic_scholar' | 'pubmed' | 'arxiv'>; // 数据源
}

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
```

### 3.3 外部API集成

#### Semantic Scholar API

```typescript
// lib/external-apis/semantic-scholar.ts
export interface SemanticScholarPaper {
  paperId: string;
  title: string;
  abstract: string;
  authors: Array<{ name: string }>;
  year: number;
  venue: string;
  citationCount: number;
  url: string;
  openAccessPdf?: { url: string };
}

export class SemanticScholarAPI {
  private readonly baseURL = 'https://api.semanticscholar.org/graph/v1';
  private readonly apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.SEMANTIC_SCHOLAR_API_KEY || '';
  }

  async search(
    query: string,
    options?: {
      limit?: number;
      domain?: string;
      year?: string;
    }
  ): Promise<SemanticScholarPaper[]> {
    const limit = options?.limit || 50;
    const params = new URLSearchParams({
      query,
      limit: limit.toString(),
      fields: [
        'paperId',
        'title',
        'abstract',
        'authors',
        'year',
        'venue',
        'citationCount',
        'url',
        'openAccessPdf',
      ].join(','),
    });

    if (options?.year) {
      params.append('year', options.year);
    }

    const response = await fetch(`${this.baseURL}/paper/search?${params}`, {
      headers: this.apiKey
        ? { 'x-api-key': this.apiKey }
        : {},
    });

    if (!response.ok) {
      throw new Error(`Semantic Scholar API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data || [];
  }

  async getPaperById(paperId: string): Promise<SemanticScholarPaper> {
    const response = await fetch(
      `${this.baseURL}/paper/${paperId}?fields=paperId,title,abstract,authors,year,venue,citationCount,url,openAccessPdf`,
      {
        headers: this.apiKey
          ? { 'x-api-key': this.apiKey }
          : {},
      }
    );

    if (!response.ok) {
      throw new Error(`Semantic Scholar API error: ${response.statusText}`);
    }

    return await response.json();
  }
}
```

#### PubMed API

```typescript
// lib/external-apis/pubmed.ts
export interface PubMedPaper {
  pmid: string;
  title: string;
  abstract: string;
  authors: string[];
  year: number;
  journal: string;
  doi?: string;
}

export class PubMedAPI {
  private readonly baseURL = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

  async search(
    query: string,
    options?: {
      limit?: number;
      startYear?: number;
    }
  ): Promise<PubMedPaper[]> {
    const limit = options?.limit || 20;

    // 1. 搜索获取PMID列表
    const searchParams = new URLSearchParams({
      db: 'pubmed',
      term: query,
      retmax: limit.toString(),
      retmode: 'json',
    });

    if (options?.startYear) {
      searchParams.append('mindate', `${options.startYear}/01/01`);
    }

    const searchResponse = await fetch(
      `${this.baseURL}/esearch.fcgi?${searchParams}`
    );

    if (!searchResponse.ok) {
      throw new Error(`PubMed search API error: ${searchResponse.statusText}`);
    }

    const searchData = await searchResponse.json();
    const pmids = searchData.esearchresult?.idlist || [];

    if (pmids.length === 0) {
      return [];
    }

    // 2. 获取详细信息
    const fetchParams = new URLSearchParams({
      db: 'pubmed',
      id: pmids.join(','),
      retmode: 'xml',
    });

    const fetchResponse = await fetch(
      `${this.baseURL}/efetch.fcgi?${fetchParams}`
    );

    if (!fetchResponse.ok) {
      throw new Error(`PubMed fetch API error: ${fetchResponse.statusText}`);
    }

    const xmlText = await fetchResponse.text();

    // 3. 解析XML (简化版,实际需要使用XML解析库)
    return this.parseXML(xmlText);
  }

  private parseXML(xml: string): PubMedPaper[] {
    // 实际实现需要使用xml2js或fast-xml-parser
    // 这里返回空数组作为示例
    return [];
  }
}
```

#### arXiv API

```typescript
// lib/external-apis/arxiv.ts
export interface ArxivPaper {
  id: string;
  title: string;
  abstract: string;
  authors: string[];
  year: number;
  category: string;
  pdfUrl: string;
}

export class ArxivAPI {
  private readonly baseURL = 'http://export.arxiv.org/api/query';

  async search(
    query: string,
    options?: {
      limit?: number;
      category?: string;
    }
  ): Promise<ArxivPaper[]> {
    const limit = options?.limit || 20;
    const params = new URLSearchParams({
      search_query: `all:${query}`,
      start: '0',
      max_results: limit.toString(),
      sortBy: 'relevance',
      sortOrder: 'descending',
    });

    if (options?.category) {
      params.set('search_query', `cat:${options.category} AND all:${query}`);
    }

    const response = await fetch(`${this.baseURL}?${params}`);

    if (!response.ok) {
      throw new Error(`arXiv API error: ${response.statusText}`);
    }

    const xmlText = await response.text();
    return this.parseXML(xmlText);
  }

  private parseXML(xml: string): ArxivPaper[] {
    // 实际实现需要使用XML解析库
    return [];
  }
}
```

### 3.4 智能体实现

```typescript
// agents/literature-retriever.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  LiteratureRetrieverInput,
  LiteratureRetrieverOutput,
} from '@/types/literature-retriever';
import { Paper } from '@/types/agent';
import { SemanticScholarAPI } from '@/lib/external-apis/semantic-scholar';
import { PubMedAPI } from '@/lib/external-apis/pubmed';
import { ArxivAPI } from '@/lib/external-apis/arxiv';
import { CacheManager } from '@/lib/redis/cache-manager';

export class LiteratureRetrieverAgent extends BaseAgent<
  LiteratureRetrieverInput,
  LiteratureRetrieverOutput
> {
  readonly agentType = AgentType.LITERATURE_RETRIEVER;
  readonly dependencies = [AgentType.REQUIREMENTS_ANALYZER];

  private semanticScholar: SemanticScholarAPI;
  private pubmed: PubMedAPI;
  private arxiv: ArxivAPI;
  private cacheManager: CacheManager;

  constructor(
    deepseek: any,
    logger: any,
    outputManager: any,
    cacheManager: CacheManager
  ) {
    super(deepseek, logger, outputManager);
    this.semanticScholar = new SemanticScholarAPI();
    this.pubmed = new PubMedAPI();
    this.arxiv = new ArxivAPI();
    this.cacheManager = cacheManager;
  }

  protected async run(
    input: LiteratureRetrieverInput,
    sessionId: string
  ): Promise<LiteratureRetrieverOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    // 2. 构建查询字符串
    const query = this.buildQuery(input.researchTopic, input.keywords);

    await this.logger.info(sessionId, this.agentType, `开始文献检索,查询: ${query}`);

    // 3. 检查缓存
    const cached = await this.cacheManager.getCachedLiterature(query);
    if (cached) {
      await this.logger.info(sessionId, this.agentType, `使用缓存结果: ${cached.length}篇论文`);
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
      sources.includes('pubmed') && input.domain === 'biomedical'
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

    await this.logger.info(
      sessionId,
      this.agentType,
      `文献检索完成,找到${sortedPapers.length}篇论文`
    );

    // 7. 缓存结果
    await this.cacheManager.cacheLiterature(query, sortedPapers);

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

  private buildQuery(topic: string, keywords: string[]): string {
    // 合并主题和关键词
    const queryParts = [topic, ...keywords.slice(0, 5)];
    return queryParts.join(' ');
  }

  private async fetchSemanticScholar(
    query: string,
    limit: number,
    sessionId: string
  ): Promise<Paper[]> {
    try {
      await this.logger.info(sessionId, this.agentType, 'Semantic Scholar检索中...');

      const results = await this.semanticScholar.search(query, { limit });

      return results.map(paper => ({
        paperId: paper.paperId,
        title: paper.title,
        authors: paper.authors.map(a => a.name),
        abstract: paper.abstract || '',
        year: paper.year,
        venue: paper.venue || 'Unknown',
        citationCount: paper.citationCount,
        url: paper.url,
        pdfUrl: paper.openAccessPdf?.url,
      }));
    } catch (error) {
      await this.logger.error(
        sessionId,
        this.agentType,
        `Semantic Scholar检索失败: ${error.message}`
      );
      return [];
    }
  }

  private async fetchPubMed(
    query: string,
    limit: number,
    sessionId: string
  ): Promise<Paper[]> {
    try {
      await this.logger.info(sessionId, this.agentType, 'PubMed检索中...');

      const results = await this.pubmed.search(query, { limit });

      return results.map(paper => ({
        paperId: paper.pmid,
        title: paper.title,
        authors: paper.authors,
        abstract: paper.abstract,
        year: paper.year,
        venue: paper.journal,
        citationCount: 0, // PubMed不提供引用数
        url: `https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`,
        pdfUrl: paper.doi ? `https://doi.org/${paper.doi}` : undefined,
      }));
    } catch (error) {
      await this.logger.error(
        sessionId,
        this.agentType,
        `PubMed检索失败: ${error.message}`
      );
      return [];
    }
  }

  private async fetchArxiv(
    query: string,
    limit: number,
    sessionId: string
  ): Promise<Paper[]> {
    try {
      await this.logger.info(sessionId, this.agentType, 'arXiv检索中...');

      const results = await this.arxiv.search(query, { limit });

      return results.map(paper => ({
        paperId: paper.id,
        title: paper.title,
        authors: paper.authors,
        abstract: paper.abstract,
        year: paper.year,
        venue: 'arXiv',
        citationCount: 0, // arXiv不提供引用数
        url: `https://arxiv.org/abs/${paper.id}`,
        pdfUrl: paper.pdfUrl,
      }));
    } catch (error) {
      await this.logger.error(
        sessionId,
        this.agentType,
        `arXiv检索失败: ${error.message}`
      );
      return [];
    }
  }

  private deduplicatePapers(papers: Paper[]): Paper[] {
    const seen = new Set<string>();
    const unique: Paper[] = [];

    for (const paper of papers) {
      // 使用标题的标准化形式作为去重键
      const key = paper.title.toLowerCase().replace(/\s+/g, '');

      if (!seen.has(key)) {
        seen.add(key);
        unique.push(paper);
      }
    }

    return unique;
  }

  private sortPapers(papers: Paper[]): Paper[] {
    // 按引用数降序排序
    return papers.sort((a, b) => b.citationCount - a.citationCount);
  }

  private countSources(papers: Paper[]): {
    semanticScholar: number;
    pubmed: number;
    arxiv: number;
  } {
    return {
      semanticScholar: papers.filter(p => !p.venue.includes('PubMed') && !p.venue.includes('arXiv')).length,
      pubmed: papers.filter(p => p.venue.includes('PubMed')).length,
      arxiv: papers.filter(p => p.venue === 'arXiv').length,
    };
  }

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
```

---

## 4. 深度研读智能体

### 4.1 功能职责

深度研读智能体对检索到的文献进行深度分析:

1. **PDF解析**: 下载并解析PDF全文
2. **结构化提取**: 提取方法、贡献、局限性等
3. **相关性评分**: 评估论文与研究主题的相关性
4. **研究空白识别**: 识别现有研究的局限和未来方向

### 4.2 输入输出定义

```typescript
// types/paper-reader.ts
import { Paper } from './agent';

export interface PaperReaderInput {
  papers: Paper[];              // 待研读的论文列表
  researchTopic: string;        // 研究主题
  maxPapers?: number;           // 最多研读数量 (默认30)
}

export interface StructuredPaper {
  paperId: string;
  title: string;
  summary: string;              // 论文摘要总结
  methodology: string;          // 方法论
  contributions: string[];      // 主要贡献
  limitations: string[];        // 局限性
  futureWork: string[];         // 未来工作方向
  relevanceScore: number;       // 相关性评分 (0-1)
}

export interface PaperReaderOutput {
  structuredPapers: StructuredPaper[];  // 结构化论文列表
  literatureSummary: string;            // 整体文献综述
  researchGaps: string[];               // 识别的研究空白
}
```

### 4.3 PDF解析工具

```typescript
// lib/pdf-parser.ts
import pdf from 'pdf-parse';
import fetch from 'node-fetch';

export class PDFParser {
  async downloadAndParse(pdfUrl: string): Promise<string> {
    try {
      // 1. 下载PDF
      const response = await fetch(pdfUrl, {
        timeout: 30000, // 30秒超时
      });

      if (!response.ok) {
        throw new Error(`Failed to download PDF: ${response.statusText}`);
      }

      const buffer = await response.arrayBuffer();

      // 2. 解析PDF
      const data = await pdf(Buffer.from(buffer));

      return data.text;
    } catch (error) {
      throw new Error(`PDF解析失败: ${error.message}`);
    }
  }

  extractSections(fullText: string): {
    abstract: string;
    introduction: string;
    methodology: string;
    results: string;
    conclusion: string;
  } {
    // 简化版实现,实际需要更复杂的正则或NLP方法
    return {
      abstract: this.extractSection(fullText, /abstract/i, /introduction/i),
      introduction: this.extractSection(fullText, /introduction/i, /method|approach/i),
      methodology: this.extractSection(fullText, /method|approach/i, /result|experiment/i),
      results: this.extractSection(fullText, /result|experiment/i, /conclusion|discussion/i),
      conclusion: this.extractSection(fullText, /conclusion|discussion/i, /reference|acknowledgment/i),
    };
  }

  private extractSection(text: string, startPattern: RegExp, endPattern: RegExp): string {
    const startMatch = text.match(startPattern);
    if (!startMatch) return '';

    const startIndex = startMatch.index!;
    const remainingText = text.slice(startIndex);

    const endMatch = remainingText.match(endPattern);
    const endIndex = endMatch ? endMatch.index! : remainingText.length;

    return remainingText.slice(0, endIndex).trim();
  }
}
```

### 4.4 Prompt模板

```typescript
// prompts/paper-reading.prompt.ts
import { Paper } from '@/types/agent';

export function buildPaperReadingPrompt(
  paper: Paper,
  fullText: string,
  researchTopic: string
): string {
  const textPreview = fullText.slice(0, 8000); // 限制到8000字符

  return `# 深度文献研读任务

你是一个专业的学术论文分析专家,请深度分析以下论文并提取结构化信息。

## 论文信息

**标题**: ${paper.title}

**作者**: ${paper.authors.join(', ')}

**年份**: ${paper.year}

**发表于**: ${paper.venue}

**引用数**: ${paper.citationCount}

**摘要**: ${paper.abstract}

**全文摘录** (前8000字符):
\`\`\`
${textPreview}
\`\`\`

## 当前研究主题

${researchTopic}

## 任务要求

请完成以下分析任务:

### 1. 论文摘要总结 (summary)

用150-300字总结论文的核心内容,包括:
- 研究问题
- 采用方法
- 主要发现
- 创新点

### 2. 方法论 (methodology)

详细描述论文采用的方法论,包括:
- 技术路线
- 算法或模型
- 实验设计
- 数据集

### 3. 主要贡献 (contributions)

列出3-5个主要贡献点,每个贡献点用一句话概括。

### 4. 局限性 (limitations)

识别论文的3-5个局限性,包括:
- 方法的局限
- 实验的不足
- 应用的限制
- 未解决的问题

### 5. 未来工作方向 (futureWork)

提取论文中提到的2-4个未来研究方向。

### 6. 相关性评分 (relevanceScore)

基于以下标准评估论文与研究主题的相关性 (0-1之间的小数):
- 1.0: 高度相关,直接解决相同问题
- 0.7-0.9: 相关,使用类似方法或研究相关领域
- 0.4-0.6: 一般相关,有参考价值
- 0.1-0.3: 弱相关,仅作为背景知识
- 0.0: 不相关

## 输出格式

请以JSON格式返回分析结果:

\`\`\`json
{
  "summary": "论文摘要总结...",
  "methodology": "方法论描述...",
  "contributions": [
    "贡献1",
    "贡献2",
    "贡献3"
  ],
  "limitations": [
    "局限性1",
    "局限性2",
    "局限性3"
  ],
  "futureWork": [
    "未来方向1",
    "未来方向2"
  ],
  "relevanceScore": 0.85
}
\`\`\`

现在请开始分析并返回JSON结果。`;
}

export function buildLiteratureSummaryPrompt(
  structuredPapers: any[],
  researchTopic: string
): string {
  const papersText = structuredPapers
    .map(
      (p, i) => `${i + 1}. ${p.title}
   摘要: ${p.summary}
   贡献: ${p.contributions.join('; ')}
   局限性: ${p.limitations.join('; ')}`
    )
    .join('\n\n');

  return `# 文献综述生成任务

基于以下${structuredPapers.length}篇已分析的论文,生成一份结构化的文献综述。

## 研究主题

${researchTopic}

## 已分析论文列表

${papersText}

## 任务要求

### 1. 整体文献综述 (literatureSummary)

生成一份500-800字的文献综述,包括:
- 研究领域的整体发展脉络
- 主流研究方法和技术
- 近年来的主要进展
- 当前研究热点

### 2. 研究空白识别 (researchGaps)

识别5-10个具体的研究空白,每个空白应该:
- 基于多篇论文的局限性
- 指出具体的未解决问题
- 具有研究价值

## 输出格式

请以JSON格式返回:

\`\`\`json
{
  "literatureSummary": "文献综述内容...",
  "researchGaps": [
    "研究空白1",
    "研究空白2",
    "研究空白3"
  ]
}
\`\`\`

现在请开始分析并返回JSON结果。`;
}
```

### 4.5 智能体实现

```typescript
// agents/paper-reader.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  PaperReaderInput,
  PaperReaderOutput,
  StructuredPaper,
} from '@/types/paper-reader';
import { buildPaperReadingPrompt, buildLiteratureSummaryPrompt } from '@/prompts/paper-reading.prompt';
import { PDFParser } from '@/lib/pdf-parser';

export class PaperReaderAgent extends BaseAgent<
  PaperReaderInput,
  PaperReaderOutput
> {
  readonly agentType = AgentType.PAPER_READER;
  readonly dependencies = [AgentType.LITERATURE_RETRIEVER];

  private pdfParser: PDFParser;

  constructor(deepseek: any, logger: any, outputManager: any) {
    super(deepseek, logger, outputManager);
    this.pdfParser = new PDFParser();
  }

  protected async run(
    input: PaperReaderInput,
    sessionId: string
  ): Promise<PaperReaderOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    const maxPapers = input.maxPapers || 30;
    const papersToRead = input.papers.slice(0, maxPapers);

    await this.logger.info(
      sessionId,
      this.agentType,
      `开始研读${papersToRead.length}篇论文`
    );

    // 2. 批量研读论文
    const structuredPapers = await Promise.all(
      papersToRead.map((paper, index) =>
        this.readSinglePaper(paper, input.researchTopic, sessionId, index + 1, papersToRead.length)
      )
    );

    // 3. 筛选高相关性论文
    const relevantPapers = structuredPapers
      .filter(p => p.relevanceScore >= 0.4)
      .sort((a, b) => b.relevanceScore - a.relevanceScore);

    await this.logger.info(
      sessionId,
      this.agentType,
      `筛选出${relevantPapers.length}篇高相关性论文`
    );

    // 4. 生成文献综述和研究空白
    const { literatureSummary, researchGaps } = await this.generateLiteratureSummary(
      relevantPapers,
      input.researchTopic,
      sessionId
    );

    return {
      structuredPapers: relevantPapers,
      literatureSummary,
      researchGaps,
    };
  }

  private async readSinglePaper(
    paper: any,
    researchTopic: string,
    sessionId: string,
    current: number,
    total: number
  ): Promise<StructuredPaper> {
    await this.logger.info(
      sessionId,
      this.agentType,
      `研读论文 ${current}/${total}: ${paper.title}`
    );

    // 1. 尝试下载和解析PDF
    let fullText = paper.abstract || '';

    if (paper.pdfUrl) {
      try {
        fullText = await this.pdfParser.downloadAndParse(paper.pdfUrl);
        await this.logger.info(
          sessionId,
          this.agentType,
          `成功解析PDF: ${paper.title.slice(0, 50)}...`
        );
      } catch (error) {
        await this.logger.warn(
          sessionId,
          this.agentType,
          `PDF解析失败,使用摘要: ${error.message}`
        );
      }
    }

    // 2. 构建Prompt
    const prompt = buildPaperReadingPrompt(paper, fullText, researchTopic);

    // 3. 调用DeepSeek
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术论文分析专家,擅长提取论文的核心信息和评估研究价值。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3,
        maxTokens: 2048,
        sessionId,
      }
    );

    // 4. 解析结果
    const structured = this.parseJSON<Omit<StructuredPaper, 'paperId' | 'title'>>(response);

    return {
      paperId: paper.paperId,
      title: paper.title,
      ...structured,
    };
  }

  private async generateLiteratureSummary(
    structuredPapers: StructuredPaper[],
    researchTopic: string,
    sessionId: string
  ): Promise<{ literatureSummary: string; researchGaps: string[] }> {
    await this.logger.info(
      sessionId,
      this.agentType,
      '生成文献综述和研究空白'
    );

    const prompt = buildLiteratureSummaryPrompt(structuredPapers, researchTopic);

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的文献综述专家,擅长总结研究领域的发展脉络和识别研究空白。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.4,
        maxTokens: 2048,
        sessionId,
      }
    );

    return this.parseJSON<{ literatureSummary: string; researchGaps: string[] }>(response);
  }

  protected async validateInput(input: PaperReaderInput): Promise<void> {
    if (!input.papers || input.papers.length === 0) {
      throw new Error('没有可研读的论文');
    }

    if (!input.researchTopic || input.researchTopic.trim().length < 5) {
      throw new Error('研究主题至少需要5个字符');
    }
  }
}
```

---

## 5. 测试与验证

### 5.1 单元测试

```typescript
// __tests__/agents/requirements-analyzer.test.ts
import { RequirementsAnalyzerAgent } from '@/agents/requirements-analyzer.agent';
import { PaperType } from '@/types/agent';

describe('RequirementsAnalyzerAgent', () => {
  let agent: RequirementsAnalyzerAgent;
  let mockDeepSeek: any;
  let mockLogger: any;
  let mockOutputManager: any;

  beforeEach(() => {
    mockDeepSeek = {
      chat: jest.fn(),
    };

    mockLogger = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    };

    mockOutputManager = {
      saveAgentOutput: jest.fn(),
      getAgentOutput: jest.fn(),
    };

    agent = new RequirementsAnalyzerAgent(
      mockDeepSeek,
      mockLogger,
      mockOutputManager
    );
  });

  it('should analyze requirements correctly', async () => {
    const mockOutput = {
      domain: 'computer_science',
      keywords: ['深度学习', '图像识别', 'CNN'],
      researchPlan: [
        {
          phase: '文献检索',
          description: '检索相关文献',
          agent: 'literature_retriever',
          estimatedTime: 30,
        },
      ],
      agentSequence: [
        'requirements_analyzer',
        'literature_retriever',
        'paper_reader',
      ],
      interactionPoints: [
        {
          step: 'Idea选择',
          type: 'select_idea',
          description: '选择研究方向',
        },
      ],
    };

    mockDeepSeek.chat.mockResolvedValue(JSON.stringify(mockOutput));

    const result = await agent.execute(
      {
        researchTopic: '深度学习在图像识别中的应用',
        paperType: PaperType.CONFERENCE_PAPER,
      },
      'test-session-123'
    );

    expect(result.output.domain).toBe('computer_science');
    expect(result.output.keywords).toHaveLength(3);
    expect(mockOutputManager.saveAgentOutput).toHaveBeenCalled();
  });

  it('should reject invalid input', async () => {
    await expect(
      agent.execute(
        {
          researchTopic: 'short',
          paperType: PaperType.CONFERENCE_PAPER,
        },
        'test-session-123'
      )
    ).rejects.toThrow('研究主题至少需要10个字符');
  });
});
```

### 5.2 集成测试

```typescript
// __tests__/integration/agent-pipeline.test.ts
import { RequirementsAnalyzerAgent } from '@/agents/requirements-analyzer.agent';
import { LiteratureRetrieverAgent } from '@/agents/literature-retriever.agent';
import { PaperReaderAgent } from '@/agents/paper-reader.agent';

describe('Agent Pipeline Integration', () => {
  it('should execute first 3 agents in sequence', async () => {
    const sessionId = 'integration-test-123';

    // 1. Requirements Analyzer
    const reqAgent = new RequirementsAnalyzerAgent(
      deepseek,
      logger,
      outputManager
    );

    const reqResult = await reqAgent.execute(
      {
        researchTopic: '基于Transformer的文本分类',
        paperType: 'conference_paper',
      },
      sessionId
    );

    expect(reqResult.output.domain).toBeDefined();

    // 2. Literature Retriever
    const litAgent = new LiteratureRetrieverAgent(
      deepseek,
      logger,
      outputManager,
      cacheManager
    );

    const litResult = await litAgent.execute(
      {
        researchTopic: '基于Transformer的文本分类',
        keywords: reqResult.output.keywords,
        domain: reqResult.output.domain,
      },
      sessionId
    );

    expect(litResult.output.papers.length).toBeGreaterThan(0);

    // 3. Paper Reader
    const readerAgent = new PaperReaderAgent(
      deepseek,
      logger,
      outputManager
    );

    const readerResult = await readerAgent.execute(
      {
        papers: litResult.output.papers,
        researchTopic: '基于Transformer的文本分类',
        maxPapers: 5,
      },
      sessionId
    );

    expect(readerResult.output.structuredPapers.length).toBeGreaterThan(0);
    expect(readerResult.output.literatureSummary).toBeDefined();
    expect(readerResult.output.researchGaps).toBeDefined();
  }, 300000); // 5分钟超时
});
```

### 5.3 E2E测试

```typescript
// __tests__/e2e/full-workflow.test.ts
describe('Full Workflow E2E Test', () => {
  it('should complete first 3 agents workflow', async () => {
    const coordinator = new AgentCoordinator();

    const result = await coordinator.executePartialWorkflow(
      {
        researchTopic: '使用BERT进行中文情感分析',
        paperType: 'journal_paper',
      },
      'e2e-test-session',
      ['requirements_analyzer', 'literature_retriever', 'paper_reader']
    );

    expect(result.requirements).toBeDefined();
    expect(result.papers).toBeDefined();
    expect(result.structuredPapers).toBeDefined();
    expect(result.literatureSummary).toBeDefined();
  }, 600000); // 10分钟超时
});
```

---

## 总结

本文档提供了前3个智能体的完整实现方案:

1. ✅ **BaseAgent基类**: 统一的智能体接口和通用功能
2. ✅ **需求分析智能体**: 领域识别、关键词提取、研究计划生成
3. ✅ **文献检索智能体**: 多源检索、去重合并、排序筛选
4. ✅ **深度研读智能体**: PDF解析、结构化提取、相关性评分

**核心特性**:

- 🎯 **类型安全**: 完整的TypeScript类型定义
- 🔄 **错误重试**: 自动重试机制,指数退避
- 📝 **日志记录**: 详细的执行日志
- 💾 **输出缓存**: Redis缓存提升性能
- 🧪 **完整测试**: 单元测试、集成测试、E2E测试

**下一步**:
- 📖 阅读 [07-智能体开发文档-Part2.md](./07-智能体开发文档-Part2.md) 实现Agents 4-6
- 📖 阅读 [08-智能体开发文档-Part3.md](./08-智能体开发文档-Part3.md) 实现Agents 7-9

---

**文档版本**: v1.0.0
**最后更新**: 2025-12-27
**维护者**: AI科学家助手开发团队
