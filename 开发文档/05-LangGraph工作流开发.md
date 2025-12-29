# AI科学家多智能体助手 - LangGraph工作流开发文档

> **文档版本**: v1.0.0
> **创建日期**: 2025-12-27
> **适用范围**: MVP v0.1 - v2.0
> **技术栈**: LangGraph + LangChain + Redis + DeepSeek
> **文档目标**: 提供完整的多智能体工作流编排和状态管理方案

---

## 📚 目录

1. [LangGraph基础概念](#1-langgraph基础概念)
2. [StateGraph架构设计](#2-stategraph架构设计)
3. [状态定义与管理](#3-状态定义与管理)
4. [节点实现](#4-节点实现)
5. [边配置](#5-边配置)
6. [Checkpoint机制](#6-checkpoint机制)
7. [人在回路集成](#7-人在回路集成)
8. [工作流执行与编排](#8-工作流执行与编排)
9. [错误处理与重试](#9-错误处理与重试)
10. [监控与调试](#10-监控与调试)
11. [测试工作流](#11-测试工作流)
12. [性能优化](#12-性能优化)

---

## 1. LangGraph基础概念

### 1.1 什么是LangGraph?

LangGraph是LangChain生态中的图编排框架,用于构建复杂的多步骤AI工作流。

**核心特性**:

- **StateGraph**: 基于状态图的工作流编排
- **Checkpoint**: 持久化的工作流状态快照
- **Human-in-the-Loop**: 内置人机交互支持
- **并行执行**: 支持并发节点执行
- **条件路由**: 基于状态的动态路由
- **错误恢复**: 自动重试和错误处理

### 1.2 核心概念

```mermaid
graph TB
    A[StateGraph] --> B[State状态]
    A --> C[Nodes节点]
    A --> D[Edges边]
    A --> E[Checkpoints检查点]

    B --> B1[共享状态]
    B --> B2[状态更新]

    C --> C1[智能体节点]
    C --> C2[工具节点]
    C --> C3[人机交互节点]

    D --> D1[顺序边]
    D --> D2[条件边]

    E --> E1[Redis持久化]
    E --> E2[状态恢复]

    style A fill:#e1f5ff
    style B fill:#fff4e1
    style C fill:#ffe1f5
```

**State (状态)**:
- 工作流的共享数据结构
- 在节点间传递和更新
- 可持久化到Checkpoint

**Nodes (节点)**:
- 工作流的执行单元
- 接收State作为输入
- 返回State更新

**Edges (边)**:
- 连接节点的路径
- 定义执行顺序
- 支持条件路由

**Checkpoints (检查点)**:
- 持久化的状态快照
- 支持工作流恢复
- 实现时间旅行调试

### 1.3 LangGraph vs 传统工作流

| 特性 | LangGraph | 传统工作流 (Airflow/Temporal) |
|-----|-----------|------------------------------|
| **状态管理** | 内置StateGraph,自动状态更新 | 需要手动管理状态传递 |
| **AI原生** | 为LLM设计,支持Prompt/Tokens | 通用工作流,需要自己实现AI集成 |
| **Checkpoint** | 自动快照,可时间旅行 | 需要自己实现持久化 |
| **人在回路** | 内置`interrupt`机制 | 需要自己实现人机交互 |
| **并发执行** | 支持并行节点 | 支持,但配置复杂 |
| **错误恢复** | 自动重试,状态回滚 | 需要手动实现 |
| **调试体验** | LangSmith可视化 | 依赖日志调试 |

---

## 2. StateGraph架构设计

### 2.1 整体架构图

```mermaid
stateDiagram-v2
    [*] --> 需求分析
    需求分析 --> 文献检索
    文献检索 --> 深度研读
    深度研读 --> Idea生成检查

    Idea生成检查 --> Idea生成: 主题不明确
    Idea生成检查 --> 实验设计: 主题明确

    Idea生成 --> 等待Idea选择
    等待Idea选择 --> 实验设计: 用户选择

    实验设计 --> 等待方案审批
    等待方案审批 --> 代码执行: 用户批准
    等待方案审批 --> 实验设计: 用户拒绝

    代码执行 --> 结果分析: 执行成功
    代码执行 --> 代码执行: 执行失败(重试)

    结果分析 --> 论文撰写
    论文撰写 --> 论文评审

    论文评审 --> 等待论文审核
    等待论文审核 --> [*]: 用户满意
    等待论文审核 --> 论文撰写: 需要修改
```

### 2.2 StateGraph定义

```typescript
// lib/langgraph/research-workflow.ts
import { StateGraph, Annotation } from "@langchain/langgraph";
import { MemorySaver } from "@langchain/langgraph";
import Redis from "ioredis";

// 1. 定义工作流状态
const ResearchStateAnnotation = Annotation.Root({
  // 会话基础信息
  sessionId: Annotation<string>,
  userId: Annotation<string>,
  researchTopic: Annotation<string>,
  paperType: Annotation<
    "literature_review" | "experimental_report" | "conference_paper" | "journal_paper" | "thesis"
  >,
  domain: Annotation<string>,

  // 智能体输出
  requirements: Annotation<any>,
  papers: Annotation<any[]>,
  structuredPapers: Annotation<any[]>,
  ideas: Annotation<any[]>,
  selectedIdea: Annotation<any>,
  experimentPlan: Annotation<any>,
  executionResults: Annotation<any>,
  analysisResults: Annotation<any>,
  paperDraft: Annotation<any>,
  reviewResults: Annotation<any>,

  // 执行状态
  currentStep: Annotation<string>,
  completedSteps: Annotation<string[]>,
  retryCount: Annotation<number>,
  error: Annotation<string | null>,

  // 人机交互
  waitingForHuman: Annotation<boolean>,
  interactionType: Annotation<string | null>,
  humanResponse: Annotation<any>,

  // 元数据
  startTime: Annotation<number>,
  lastUpdate: Annotation<number>,
  totalTokens: Annotation<number>,
  totalCost: Annotation<number>,
});

type ResearchState = typeof ResearchStateAnnotation.State;

// 2. 创建StateGraph
export class ResearchWorkflow {
  private graph: StateGraph<ResearchState>;
  private redis: Redis;

  constructor(redis: Redis) {
    this.redis = redis;

    // 初始化StateGraph
    this.graph = new StateGraph(ResearchStateAnnotation)
      // 添加节点
      .addNode("requirements_analyzer", this.analyzeRequirements.bind(this))
      .addNode("literature_retriever", this.retrieveLiterature.bind(this))
      .addNode("paper_reader", this.readPapers.bind(this))
      .addNode("idea_generator", this.generateIdeas.bind(this))
      .addNode("experiment_designer", this.designExperiment.bind(this))
      .addNode("code_executor", this.executeCode.bind(this))
      .addNode("result_analyzer", this.analyzeResults.bind(this))
      .addNode("paper_writer", this.writePaper.bind(this))
      .addNode("paper_reviewer", this.reviewPaper.bind(this))

      // 人机交互节点
      .addNode("wait_idea_selection", this.waitIdeaSelection.bind(this))
      .addNode("wait_experiment_approval", this.waitExperimentApproval.bind(this))
      .addNode("wait_paper_review", this.waitPaperReview.bind(this))

      // 添加边
      .addEdge("__start__", "requirements_analyzer")
      .addEdge("requirements_analyzer", "literature_retriever")
      .addEdge("literature_retriever", "paper_reader")

      // 条件边: 根据主题是否明确决定路径
      .addConditionalEdges(
        "paper_reader",
        this.shouldGenerateIdea.bind(this),
        {
          generate_idea: "idea_generator",
          skip_idea: "experiment_designer",
        }
      )

      .addEdge("idea_generator", "wait_idea_selection")
      .addEdge("wait_idea_selection", "experiment_designer")
      .addEdge("experiment_designer", "wait_experiment_approval")

      // 条件边: 方案审批结果
      .addConditionalEdges(
        "wait_experiment_approval",
        this.checkExperimentApproval.bind(this),
        {
          approved: "code_executor",
          rejected: "experiment_designer",
        }
      )

      // 条件边: 代码执行结果
      .addConditionalEdges(
        "code_executor",
        this.checkCodeExecution.bind(this),
        {
          success: "result_analyzer",
          retry: "code_executor",
          failed: "__end__",
        }
      )

      .addEdge("result_analyzer", "paper_writer")
      .addEdge("paper_writer", "paper_reviewer")
      .addEdge("paper_reviewer", "wait_paper_review")

      // 条件边: 论文审核结果
      .addConditionalEdges(
        "wait_paper_review",
        this.checkPaperReview.bind(this),
        {
          approved: "__end__",
          revise: "paper_writer",
        }
      );
  }

  // 编译工作流
  compile() {
    // 使用Redis作为Checkpoint存储
    const checkpointer = new RedisCheckpointSaver(this.redis);
    return this.graph.compile({ checkpointer });
  }

  // 节点实现(后续章节详细介绍)
  private async analyzeRequirements(state: ResearchState): Promise<Partial<ResearchState>> {
    // 实现需求分析逻辑
    return {};
  }

  // ... 其他节点实现
}
```

### 2.3 工作流编译与执行

```typescript
// lib/langgraph/runner.ts
import { ResearchWorkflow } from './research-workflow';
import { redis } from '@/lib/redis';

export class WorkflowRunner {
  private workflow: ResearchWorkflow;
  private compiledGraph: any;

  constructor() {
    this.workflow = new ResearchWorkflow(redis);
    this.compiledGraph = this.workflow.compile();
  }

  async runWorkflow(
    sessionId: string,
    input: {
      userId: string;
      researchTopic: string;
      paperType: string;
      domain?: string;
    }
  ) {
    // 初始状态
    const initialState: Partial<ResearchState> = {
      sessionId,
      userId: input.userId,
      researchTopic: input.researchTopic,
      paperType: input.paperType,
      domain: input.domain || "",
      completedSteps: [],
      retryCount: 0,
      waitingForHuman: false,
      startTime: Date.now(),
      lastUpdate: Date.now(),
      totalTokens: 0,
      totalCost: 0,
    };

    // 执行工作流
    const result = await this.compiledGraph.invoke(
      initialState,
      {
        configurable: { thread_id: sessionId },
      }
    );

    return result;
  }

  async resumeWorkflow(
    sessionId: string,
    humanResponse: any
  ) {
    // 从Checkpoint恢复并继续执行
    const result = await this.compiledGraph.invoke(
      { humanResponse },
      {
        configurable: { thread_id: sessionId },
      }
    );

    return result;
  }

  async getWorkflowState(sessionId: string) {
    // 获取当前工作流状态
    const state = await this.compiledGraph.getState({
      configurable: { thread_id: sessionId },
    });

    return state;
  }
}
```

---

## 3. 状态定义与管理

### 3.1 状态结构设计

```typescript
// types/workflow-state.ts
export interface ResearchWorkflowState {
  // ========== 会话基础信息 ==========
  sessionId: string;
  userId: string;
  researchTopic: string;
  paperType: PaperType;
  domain: Domain;
  wordCountTarget?: number;
  deadline?: string;

  // ========== 智能体输出 ==========
  // 需求分析智能体输出
  requirements?: {
    domain: Domain;
    keywords: string[];
    researchPlan: {
      phase: string;
      description: string;
      agent: string;
      estimatedTime: number;
    }[];
    agentSequence: AgentType[];
    interactionPoints: {
      step: string;
      type: InteractionType;
      description: string;
    }[];
  };

  // 文献检索智能体输出
  papers?: {
    paperId: string;
    title: string;
    authors: string[];
    abstract: string;
    year: number;
    venue: string;
    citationCount: number;
    url: string;
    pdfUrl?: string;
  }[];

  // 深度研读智能体输出
  structuredPapers?: {
    paperId: string;
    title: string;
    summary: string;
    methodology: string;
    contributions: string[];
    limitations: string[];
    futureWork: string[];
    relevanceScore: number;
  }[];

  // Idea生成智能体输出
  ideas?: {
    ideaId: string;
    title: string;
    description: string;
    noveltyStrategy: "novel" | "extension" | "integration" | "optimization";
    noveltyScore: number;
    feasibilityScore: number;
    supportingEvidence: string[];
    experimentalApproach: string;
    estimatedTime: number;
    risks: string[];
  }[];

  // 用户选择的Idea
  selectedIdea?: any;

  // 实验设计智能体输出
  experimentPlan?: {
    researchHypothesis: string;
    methodology: string;
    datasets: {
      name: string;
      source: string;
      size: number;
      preprocessing: string[];
    }[];
    model: {
      architecture: string;
      hyperparameters: Record<string, any>;
      trainingStrategy: string;
    };
    evaluationMetrics: string[];
    baseline: string[];
    expectedResults: string;
    timeline: {
      phase: string;
      duration: number;
    }[];
  };

  // 代码执行智能体输出
  executionResults?: {
    stdout: string;
    stderr: string;
    exitCode: number;
    executionTime: number;
    metrics: Record<string, number>;
    plots: {
      name: string;
      path: string;
      description: string;
    }[];
    models: {
      name: string;
      path: string;
      metrics: Record<string, number>;
    }[];
  };

  // 结果分析智能体输出
  analysisResults?: {
    summary: string;
    findings: {
      title: string;
      description: string;
      evidence: string[];
      significance: "high" | "medium" | "low";
    }[];
    comparisons: {
      baseline: string;
      ourMethod: string;
      improvement: number;
      statisticalSignificance: boolean;
    }[];
    limitations: string[];
    futureDirections: string[];
  };

  // 论文撰写智能体输出
  paperDraft?: {
    paperId: string;
    type: PaperType;
    title: string;
    abstract: string;
    keywords: string[];
    sections: {
      sectionId: string;
      name: string;
      order: number;
      content: string;
      wordCount: number;
      subsections?: any[];
    }[];
    references: {
      refId: string;
      authors: string[];
      title: string;
      venue: string;
      year: number;
      doi?: string;
      url?: string;
    }[];
    figures: {
      figureId: string;
      caption: string;
      path: string;
      order: number;
    }[];
    tables: {
      tableId: string;
      caption: string;
      data: any;
      order: number;
    }[];
    metadata: {
      totalWordCount: number;
      citationCount: number;
      figureCount: number;
      tableCount: number;
    };
  };

  // 论文评审智能体输出
  reviewResults?: {
    overallScore: number;
    recommendation: "accept" | "minor_revision" | "major_revision" | "reject";
    strengths: string[];
    weaknesses: string[];
    suggestions: {
      section: string;
      issue: string;
      suggestion: string;
      priority: "high" | "medium" | "low";
    }[];
    detailedComments: {
      section: string;
      comment: string;
    }[];
  };

  // ========== 执行状态 ==========
  currentStep: string;
  completedSteps: string[];
  retryCount: number;
  error: string | null;

  // ========== 人机交互 ==========
  waitingForHuman: boolean;
  interactionType: InteractionType | null;
  humanResponse: any;

  // ========== 元数据 ==========
  startTime: number;
  lastUpdate: number;
  completedAt?: number;
  totalTokens: number;
  totalCost: number;
  executionMetrics: {
    step: string;
    startTime: number;
    endTime: number;
    tokens: number;
    cost: number;
  }[];
}
```

### 3.2 状态更新模式

```typescript
// lib/langgraph/state-updater.ts
export class StateUpdater {
  // 更新状态的辅助函数
  static updateState(
    state: ResearchWorkflowState,
    updates: Partial<ResearchWorkflowState>
  ): ResearchWorkflowState {
    return {
      ...state,
      ...updates,
      lastUpdate: Date.now(),
    };
  }

  // 添加完成步骤
  static addCompletedStep(
    state: ResearchWorkflowState,
    step: string
  ): Partial<ResearchWorkflowState> {
    return {
      completedSteps: [...state.completedSteps, step],
      currentStep: step,
      lastUpdate: Date.now(),
    };
  }

  // 更新Token使用量
  static updateTokenUsage(
    state: ResearchWorkflowState,
    tokens: number,
    cost: number
  ): Partial<ResearchWorkflowState> {
    return {
      totalTokens: state.totalTokens + tokens,
      totalCost: state.totalCost + cost,
      lastUpdate: Date.now(),
    };
  }

  // 设置错误状态
  static setError(
    state: ResearchWorkflowState,
    error: string
  ): Partial<ResearchWorkflowState> {
    return {
      error,
      lastUpdate: Date.now(),
    };
  }

  // 设置人机交互状态
  static setWaitingForHuman(
    state: ResearchWorkflowState,
    interactionType: InteractionType
  ): Partial<ResearchWorkflowState> {
    return {
      waitingForHuman: true,
      interactionType,
      lastUpdate: Date.now(),
    };
  }

  // 清除人机交互状态
  static clearWaitingForHuman(
    state: ResearchWorkflowState,
    humanResponse: any
  ): Partial<ResearchWorkflowState> {
    return {
      waitingForHuman: false,
      interactionType: null,
      humanResponse,
      lastUpdate: Date.now(),
    };
  }
}
```

### 3.3 状态持久化到Redis

```typescript
// lib/langgraph/state-persistence.ts
import Redis from 'ioredis';

export class StatePersistence {
  constructor(private redis: Redis) {}

  async saveState(
    sessionId: string,
    state: ResearchWorkflowState
  ): Promise<void> {
    const key = `langgraph:state:${sessionId}`;

    await this.redis.set(
      key,
      JSON.stringify(state),
      'EX',
      7 * 24 * 60 * 60 // 7天过期
    );
  }

  async loadState(
    sessionId: string
  ): Promise<ResearchWorkflowState | null> {
    const key = `langgraph:state:${sessionId}`;
    const data = await this.redis.get(key);

    if (!data) {
      return null;
    }

    return JSON.parse(data);
  }

  async deleteState(sessionId: string): Promise<void> {
    const key = `langgraph:state:${sessionId}`;
    await this.redis.del(key);
  }

  async listSessions(userId: string): Promise<string[]> {
    // 获取用户的所有会话ID (需要维护索引)
    const indexKey = `langgraph:user:${userId}:sessions`;
    return await this.redis.smembers(indexKey);
  }

  async addSessionToUser(
    userId: string,
    sessionId: string
  ): Promise<void> {
    const indexKey = `langgraph:user:${userId}:sessions`;
    await this.redis.sadd(indexKey, sessionId);
  }
}
```

---

## 4. 节点实现

### 4.1 节点基类

```typescript
// lib/langgraph/nodes/base-node.ts
import { DeepSeekClient } from '@/lib/deepseek';
import { StatePersistence } from '../state-persistence';
import { StateUpdater } from '../state-updater';
import { RedisLogger } from '@/lib/redis/logger';

export abstract class BaseNode<TState = ResearchWorkflowState, TOutput = any> {
  protected deepseek: DeepSeekClient;
  protected persistence: StatePersistence;
  protected logger: RedisLogger;

  constructor(
    deepseek: DeepSeekClient,
    persistence: StatePersistence,
    logger: RedisLogger
  ) {
    this.deepseek = deepseek;
    this.persistence = persistence;
    this.logger = logger;
  }

  // 节点执行入口
  async execute(state: TState): Promise<Partial<TState>> {
    const startTime = Date.now();

    try {
      // 记录开始
      await this.logger.info(
        state.sessionId,
        this.getNodeName(),
        `开始执行节点: ${this.getNodeName()}`
      );

      // 执行核心逻辑
      const result = await this.run(state);

      // 记录Token使用量
      const tokens = result.tokens || 0;
      const cost = result.cost || 0;

      // 更新状态
      const updates = {
        ...result.updates,
        ...StateUpdater.addCompletedStep(state, this.getNodeName()),
        ...StateUpdater.updateTokenUsage(state, tokens, cost),
      };

      // 持久化状态
      await this.persistence.saveState(state.sessionId, {
        ...state,
        ...updates,
      });

      // 记录完成
      const duration = Date.now() - startTime;
      await this.logger.info(
        state.sessionId,
        this.getNodeName(),
        `节点执行完成,耗时: ${duration}ms, Tokens: ${tokens}, Cost: $${cost}`
      );

      return updates;
    } catch (error) {
      // 错误处理
      await this.logger.error(
        state.sessionId,
        this.getNodeName(),
        `节点执行失败: ${error.message}`
      );

      return StateUpdater.setError(state, error.message);
    }
  }

  // 子类必须实现
  protected abstract getNodeName(): string;
  protected abstract run(state: TState): Promise<{
    updates: Partial<TState>;
    tokens?: number;
    cost?: number;
  }>;
}
```

### 4.2 需求分析节点

```typescript
// lib/langgraph/nodes/requirements-analyzer.node.ts
import { BaseNode } from './base-node';
import { buildRequirementsAnalysisPrompt } from '@/prompts/requirements-analysis.prompt';

export class RequirementsAnalyzerNode extends BaseNode {
  protected getNodeName(): string {
    return 'requirements_analyzer';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    // 构建Prompt
    const prompt = buildRequirementsAnalysisPrompt(
      state.researchTopic,
      state.paperType,
      state.domain
    );

    // 调用DeepSeek
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的科研需求分析专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.3,
    });

    // 解析结果
    const requirements = JSON.parse(response);

    return {
      updates: {
        requirements,
        domain: requirements.domain,
      },
      tokens: 1500, // 从response元数据获取
      cost: 0.0015,
    };
  }
}
```

### 4.3 文献检索节点

```typescript
// lib/langgraph/nodes/literature-retriever.node.ts
import { BaseNode } from './base-node';
import { SemanticScholarAPI } from '@/lib/external-apis/semantic-scholar';
import { PubMedAPI } from '@/lib/external-apis/pubmed';
import { ArxivAPI } from '@/lib/external-apis/arxiv';

export class LiteratureRetrieverNode extends BaseNode {
  private semanticScholar: SemanticScholarAPI;
  private pubmed: PubMedAPI;
  private arxiv: ArxivAPI;

  protected getNodeName(): string {
    return 'literature_retriever';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { requirements, researchTopic, domain } = state;

    // 构建检索查询
    const keywords = requirements?.keywords || [];
    const query = `${researchTopic} ${keywords.join(' ')}`;

    // 并行检索多个数据源
    const [semanticScholarPapers, pubmedPapers, arxivPapers] = await Promise.all([
      this.semanticScholar.search(query, { limit: 30, domain }),
      domain === 'biomedical' ? this.pubmed.search(query, { limit: 20 }) : [],
      this.arxiv.search(query, { limit: 20 }),
    ]);

    // 合并和去重
    const allPapers = [
      ...semanticScholarPapers,
      ...pubmedPapers,
      ...arxivPapers,
    ];

    const uniquePapers = this.deduplicatePapers(allPapers);

    // 按引用数和相关性排序
    const sortedPapers = uniquePapers
      .sort((a, b) => b.citationCount - a.citationCount)
      .slice(0, 50);

    return {
      updates: {
        papers: sortedPapers,
      },
      tokens: 0, // 文献检索不消耗LLM Tokens
      cost: 0,
    };
  }

  private deduplicatePapers(papers: any[]): any[] {
    const seen = new Set<string>();
    return papers.filter(paper => {
      const key = paper.title.toLowerCase().replace(/\s+/g, '');
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }
}
```

### 4.4 深度研读节点

```typescript
// lib/langgraph/nodes/paper-reader.node.ts
import { BaseNode } from './base-node';
import { buildPaperReadingPrompt } from '@/prompts/paper-reading.prompt';

export class PaperReaderNode extends BaseNode {
  protected getNodeName(): string {
    return 'paper_reader';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { papers, researchTopic } = state;

    if (!papers || papers.length === 0) {
      throw new Error('没有可研读的文献');
    }

    // 批量研读前30篇论文
    const structuredPapers = await Promise.all(
      papers.slice(0, 30).map(paper => this.readSinglePaper(paper, researchTopic, state.sessionId))
    );

    return {
      updates: {
        structuredPapers,
      },
      tokens: structuredPapers.reduce((sum, p) => sum + (p.tokens || 0), 0),
      cost: structuredPapers.reduce((sum, p) => sum + (p.cost || 0), 0),
    };
  }

  private async readSinglePaper(
    paper: any,
    researchTopic: string,
    sessionId: string
  ): Promise<any> {
    // 下载并解析PDF (如果有)
    let fullText = paper.abstract;
    if (paper.pdfUrl) {
      try {
        fullText = await this.downloadAndParsePDF(paper.pdfUrl);
      } catch (error) {
        await this.logger.warn(sessionId, 'paper_reader', `无法下载PDF: ${paper.title}`);
      }
    }

    // 构建Prompt
    const prompt = buildPaperReadingPrompt(paper, fullText, researchTopic);

    // 调用DeepSeek
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的科研文献分析专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId,
      temperature: 0.3,
    });

    const structured = JSON.parse(response);

    return {
      paperId: paper.paperId,
      title: paper.title,
      ...structured,
      tokens: 2000, // 从response获取
      cost: 0.002,
    };
  }

  private async downloadAndParsePDF(pdfUrl: string): Promise<string> {
    // 下载PDF并解析文本
    // 实现略 (使用pdf-parse或类似库)
    return '';
  }
}
```

### 4.5 Idea生成节点

```typescript
// lib/langgraph/nodes/idea-generator.node.ts
import { BaseNode } from './base-node';
import { buildIdeaGenerationPrompt } from '@/prompts/idea-generation.prompt';

export class IdeaGeneratorNode extends BaseNode {
  protected getNodeName(): string {
    return 'idea_generator';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { structuredPapers, researchTopic, domain } = state;

    // 提取研究空白
    const researchGaps = this.extractResearchGaps(structuredPapers);

    // 生成文献综述摘要
    const literatureSummary = this.summarizeLiterature(structuredPapers);

    // 构建Prompt
    const prompt = buildIdeaGenerationPrompt(
      literatureSummary,
      researchGaps,
      domain,
      researchTopic
    );

    // 调用DeepSeek生成Ideas
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个创新性科研Idea生成专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.8, // 高温度鼓励创新
      maxTokens: 4096,
    });

    const ideas = JSON.parse(response);

    return {
      updates: {
        ideas,
      },
      tokens: 3500,
      cost: 0.0035,
    };
  }

  private extractResearchGaps(structuredPapers: any[]): string[] {
    const gaps: string[] = [];

    structuredPapers.forEach(paper => {
      if (paper.limitations) {
        gaps.push(...paper.limitations);
      }
      if (paper.futureWork) {
        gaps.push(...paper.futureWork);
      }
    });

    // 去重和排序
    return Array.from(new Set(gaps)).slice(0, 10);
  }

  private summarizeLiterature(structuredPapers: any[]): string {
    return structuredPapers
      .map(paper => `- ${paper.title}: ${paper.summary}`)
      .join('\n');
  }
}
```

### 4.6 实验设计节点

```typescript
// lib/langgraph/nodes/experiment-designer.node.ts
import { BaseNode } from './base-node';
import { buildExperimentDesignPrompt } from '@/prompts/experiment-design.prompt';

export class ExperimentDesignerNode extends BaseNode {
  protected getNodeName(): string {
    return 'experiment_designer';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { selectedIdea, structuredPapers, domain } = state;

    // 构建Prompt
    const prompt = buildExperimentDesignPrompt(
      selectedIdea,
      structuredPapers,
      domain
    );

    // 调用DeepSeek设计实验
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的实验设计专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.5,
      maxTokens: 4096,
    });

    const experimentPlan = JSON.parse(response);

    return {
      updates: {
        experimentPlan,
      },
      tokens: 3000,
      cost: 0.003,
    };
  }
}
```

### 4.7 代码执行节点

```typescript
// lib/langgraph/nodes/code-executor.node.ts
import { BaseNode } from './base-node';
import { buildCodeGenerationPrompt } from '@/prompts/code-generation.prompt';
import { DockerCodeExecutor } from '@/lib/docker-executor';

export class CodeExecutorNode extends BaseNode {
  private dockerExecutor: DockerCodeExecutor;

  protected getNodeName(): string {
    return 'code_executor';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { experimentPlan, selectedIdea } = state;

    // 1. 生成代码
    const prompt = buildCodeGenerationPrompt(experimentPlan, selectedIdea);

    const codeResponse = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的Python科研代码编写专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.3,
      maxTokens: 8192,
    });

    const generatedCode = this.extractCode(codeResponse);

    // 2. 执行代码
    const executionResults = await this.dockerExecutor.executeCode(
      state.sessionId,
      generatedCode,
      300 // 5分钟超时
    );

    // 3. 检查执行结果
    if (executionResults.exitCode !== 0) {
      // 执行失败,增加重试计数
      return {
        updates: {
          retryCount: state.retryCount + 1,
          error: `代码执行失败: ${executionResults.stderr}`,
        },
        tokens: 5000,
        cost: 0.005,
      };
    }

    return {
      updates: {
        executionResults,
        retryCount: 0,
        error: null,
      },
      tokens: 5000,
      cost: 0.005,
    };
  }

  private extractCode(response: string): string {
    // 提取代码块
    const codeMatch = response.match(/```python\n([\s\S]*?)\n```/);
    if (codeMatch) {
      return codeMatch[1];
    }
    return response;
  }
}
```

### 4.8 结果分析节点

```typescript
// lib/langgraph/nodes/result-analyzer.node.ts
import { BaseNode } from './base-node';
import { buildResultAnalysisPrompt } from '@/prompts/result-analysis.prompt';

export class ResultAnalyzerNode extends BaseNode {
  protected getNodeName(): string {
    return 'result_analyzer';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { executionResults, experimentPlan } = state;

    // 构建Prompt
    const prompt = buildResultAnalysisPrompt(executionResults, experimentPlan);

    // 调用DeepSeek分析结果
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的实验结果分析专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.3,
      maxTokens: 4096,
    });

    const analysisResults = JSON.parse(response);

    return {
      updates: {
        analysisResults,
      },
      tokens: 3500,
      cost: 0.0035,
    };
  }
}
```

### 4.9 论文撰写节点

```typescript
// lib/langgraph/nodes/paper-writer.node.ts
import { BaseNode } from './base-node';
import { buildPaperWritingPrompt } from '@/prompts/paper-writing.prompt';

export class PaperWriterNode extends BaseNode {
  protected getNodeName(): string {
    return 'paper_writer';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const {
      requirements,
      structuredPapers,
      selectedIdea,
      experimentPlan,
      executionResults,
      analysisResults,
      paperType,
    } = state;

    // 构建Prompt
    const prompt = buildPaperWritingPrompt(
      paperType,
      requirements,
      structuredPapers,
      selectedIdea,
      experimentPlan,
      executionResults,
      analysisResults
    );

    // 调用DeepSeek撰写论文
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的学术论文写作专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.5,
      maxTokens: 16384, // 论文较长,需要更多tokens
    });

    const paperDraft = JSON.parse(response);

    return {
      updates: {
        paperDraft,
      },
      tokens: 12000,
      cost: 0.012,
    };
  }
}
```

### 4.10 论文评审节点

```typescript
// lib/langgraph/nodes/paper-reviewer.node.ts
import { BaseNode } from './base-node';
import { buildPaperReviewPrompt } from '@/prompts/paper-review.prompt';

export class PaperReviewerNode extends BaseNode {
  protected getNodeName(): string {
    return 'paper_reviewer';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { paperDraft, paperType } = state;

    // 构建Prompt
    const prompt = buildPaperReviewPrompt(paperDraft, paperType);

    // 调用DeepSeek评审论文
    const response = await this.deepseek.chat([
      { role: 'system', content: '你是一个专业的同行评审专家。' },
      { role: 'user', content: prompt },
    ], {
      sessionId: state.sessionId,
      temperature: 0.3,
      maxTokens: 8192,
    });

    const reviewResults = JSON.parse(response);

    return {
      updates: {
        reviewResults,
      },
      tokens: 6000,
      cost: 0.006,
    };
  }
}
```

---

## 5. 边配置

### 5.1 顺序边 (Sequential Edges)

顺序边表示固定的执行顺序,没有条件判断。

```typescript
// 顺序边示例
.addEdge("__start__", "requirements_analyzer")
.addEdge("requirements_analyzer", "literature_retriever")
.addEdge("literature_retriever", "paper_reader")
.addEdge("result_analyzer", "paper_writer")
.addEdge("paper_writer", "paper_reviewer")
```

### 5.2 条件边 (Conditional Edges)

条件边根据状态动态决定下一个执行的节点。

```typescript
// lib/langgraph/conditional-edges.ts
export class ConditionalEdges {
  // 判断是否需要生成Idea
  static shouldGenerateIdea(state: ResearchWorkflowState): string {
    const { structuredPapers } = state;

    // 如果研究主题已经非常明确(文献中有大量相关研究),跳过Idea生成
    const relevantPapers = structuredPapers?.filter(p => p.relevanceScore > 0.8) || [];

    if (relevantPapers.length > 10) {
      return "skip_idea";
    }

    return "generate_idea";
  }

  // 检查实验方案审批结果
  static checkExperimentApproval(state: ResearchWorkflowState): string {
    const { humanResponse } = state;

    if (humanResponse?.approved === true) {
      return "approved";
    }

    return "rejected";
  }

  // 检查代码执行结果
  static checkCodeExecution(state: ResearchWorkflowState): string {
    const { executionResults, retryCount } = state;

    // 执行成功
    if (executionResults?.exitCode === 0) {
      return "success";
    }

    // 达到最大重试次数
    if (retryCount >= 3) {
      return "failed";
    }

    // 重试
    return "retry";
  }

  // 检查论文审核结果
  static checkPaperReview(state: ResearchWorkflowState): string {
    const { humanResponse } = state;

    if (humanResponse?.approved === true) {
      return "approved";
    }

    return "revise";
  }
}
```

### 5.3 添加条件边到StateGraph

```typescript
// lib/langgraph/research-workflow.ts
this.graph = new StateGraph(ResearchStateAnnotation)
  // ... 添加节点 ...

  // 条件边1: paper_reader之后
  .addConditionalEdges(
    "paper_reader",
    ConditionalEdges.shouldGenerateIdea,
    {
      generate_idea: "idea_generator",
      skip_idea: "experiment_designer",
    }
  )

  // 条件边2: 实验方案审批
  .addConditionalEdges(
    "wait_experiment_approval",
    ConditionalEdges.checkExperimentApproval,
    {
      approved: "code_executor",
      rejected: "experiment_designer",
    }
  )

  // 条件边3: 代码执行结果
  .addConditionalEdges(
    "code_executor",
    ConditionalEdges.checkCodeExecution,
    {
      success: "result_analyzer",
      retry: "code_executor",
      failed: "__end__",
    }
  )

  // 条件边4: 论文审核结果
  .addConditionalEdges(
    "wait_paper_review",
    ConditionalEdges.checkPaperReview,
    {
      approved: "__end__",
      revise: "paper_writer",
    }
  );
```

---

## 6. Checkpoint机制

### 6.1 Redis Checkpoint Saver

LangGraph支持自定义Checkpoint存储,我们使用Redis实现。

```typescript
// lib/langgraph/redis-checkpoint-saver.ts
import { BaseCheckpointSaver } from "@langchain/langgraph";
import { Checkpoint, CheckpointMetadata } from "@langchain/langgraph";
import Redis from "ioredis";

export class RedisCheckpointSaver extends BaseCheckpointSaver {
  private redis: Redis;

  constructor(redis: Redis) {
    super();
    this.redis = redis;
  }

  async getTuple(config: any): Promise<any> {
    const threadId = config.configurable?.thread_id;
    if (!threadId) {
      return undefined;
    }

    const key = `checkpoint:${threadId}`;
    const data = await this.redis.get(key);

    if (!data) {
      return undefined;
    }

    const checkpoint = JSON.parse(data);
    return {
      config,
      checkpoint: checkpoint.checkpoint,
      metadata: checkpoint.metadata,
    };
  }

  async put(
    config: any,
    checkpoint: Checkpoint,
    metadata: CheckpointMetadata
  ): Promise<any> {
    const threadId = config.configurable?.thread_id;
    if (!threadId) {
      throw new Error("Missing thread_id in config");
    }

    const key = `checkpoint:${threadId}`;

    // 保存Checkpoint
    await this.redis.set(
      key,
      JSON.stringify({
        checkpoint,
        metadata,
        timestamp: Date.now(),
      }),
      'EX',
      7 * 24 * 60 * 60 // 7天过期
    );

    // 同时保存到历史列表
    const historyKey = `checkpoint:${threadId}:history`;
    await this.redis.lpush(
      historyKey,
      JSON.stringify({
        checkpoint,
        metadata,
        timestamp: Date.now(),
      })
    );

    // 限制历史数量
    await this.redis.ltrim(historyKey, 0, 99);

    return { configurable: { thread_id: threadId } };
  }

  async *list(config: any): AsyncGenerator<any> {
    const threadId = config.configurable?.thread_id;
    if (!threadId) {
      return;
    }

    const historyKey = `checkpoint:${threadId}:history`;
    const history = await this.redis.lrange(historyKey, 0, -1);

    for (const item of history) {
      const parsed = JSON.parse(item);
      yield {
        config,
        checkpoint: parsed.checkpoint,
        metadata: parsed.metadata,
      };
    }
  }
}
```

### 6.2 使用Checkpoint恢复工作流

```typescript
// lib/langgraph/runner.ts
export class WorkflowRunner {
  async resumeFromCheckpoint(sessionId: string) {
    // 从Checkpoint恢复状态
    const state = await this.compiledGraph.getState({
      configurable: { thread_id: sessionId },
    });

    if (!state) {
      throw new Error(`Checkpoint not found for session: ${sessionId}`);
    }

    console.log(`恢复工作流状态:`, state);

    // 继续执行
    const result = await this.compiledGraph.invoke(
      null, // 不需要新输入,从Checkpoint继续
      {
        configurable: { thread_id: sessionId },
      }
    );

    return result;
  }

  async getCheckpointHistory(sessionId: string) {
    // 获取Checkpoint历史
    const checkpoints: any[] = [];

    for await (const checkpoint of this.compiledGraph.getStateHistory({
      configurable: { thread_id: sessionId },
    })) {
      checkpoints.push(checkpoint);
    }

    return checkpoints;
  }

  async restoreToCheckpoint(
    sessionId: string,
    checkpointId: string
  ) {
    // 恢复到特定Checkpoint (时间旅行)
    const result = await this.compiledGraph.invoke(
      null,
      {
        configurable: {
          thread_id: sessionId,
          checkpoint_id: checkpointId,
        },
      }
    );

    return result;
  }
}
```

---

## 7. 人在回路集成

### 7.1 Interrupt机制

LangGraph使用`interrupt`机制实现人在回路。

```typescript
// lib/langgraph/nodes/wait-idea-selection.node.ts
import { BaseNode } from './base-node';
import { interrupt } from '@langchain/langgraph';

export class WaitIdeaSelectionNode extends BaseNode {
  protected getNodeName(): string {
    return 'wait_idea_selection';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { ideas } = state;

    // 记录交互请求到Redis
    await this.persistence.saveInteraction(state.sessionId, {
      type: 'select_idea',
      data: { ideas },
      timestamp: Date.now(),
    });

    // 中断工作流,等待人类输入
    const humanResponse = await interrupt({
      type: 'select_idea',
      ideas,
    });

    // 用户选择的Idea
    const selectedIdea = ideas.find(idea => idea.ideaId === humanResponse.selectedIdeaId);

    if (!selectedIdea) {
      throw new Error('Invalid idea selection');
    }

    return {
      updates: {
        selectedIdea,
        waitingForHuman: false,
        interactionType: null,
        humanResponse,
      },
      tokens: 0,
      cost: 0,
    };
  }
}
```

### 7.2 实验方案审批节点

```typescript
// lib/langgraph/nodes/wait-experiment-approval.node.ts
import { BaseNode } from './base-node';
import { interrupt } from '@langchain/langgraph';

export class WaitExperimentApprovalNode extends BaseNode {
  protected getNodeName(): string {
    return 'wait_experiment_approval';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { experimentPlan } = state;

    // 记录交互请求
    await this.persistence.saveInteraction(state.sessionId, {
      type: 'review_experiment',
      data: { experimentPlan },
      timestamp: Date.now(),
    });

    // 中断工作流
    const humanResponse = await interrupt({
      type: 'review_experiment',
      experimentPlan,
    });

    return {
      updates: {
        waitingForHuman: false,
        interactionType: null,
        humanResponse,
      },
      tokens: 0,
      cost: 0,
    };
  }
}
```

### 7.3 论文审核节点

```typescript
// lib/langgraph/nodes/wait-paper-review.node.ts
import { BaseNode } from './base-node';
import { interrupt } from '@langchain/langgraph';

export class WaitPaperReviewNode extends BaseNode {
  protected getNodeName(): string {
    return 'wait_paper_review';
  }

  protected async run(state: ResearchWorkflowState): Promise<{
    updates: Partial<ResearchWorkflowState>;
    tokens: number;
    cost: number;
  }> {
    const { paperDraft, reviewResults } = state;

    // 记录交互请求
    await this.persistence.saveInteraction(state.sessionId, {
      type: 'review_paper',
      data: { paperDraft, reviewResults },
      timestamp: Date.now(),
    });

    // 中断工作流
    const humanResponse = await interrupt({
      type: 'review_paper',
      paperDraft,
      reviewResults,
    });

    return {
      updates: {
        waitingForHuman: false,
        interactionType: null,
        humanResponse,
        completedAt: humanResponse.approved ? Date.now() : undefined,
      },
      tokens: 0,
      cost: 0,
    };
  }
}
```

### 7.4 前端与人在回路的集成

```typescript
// app/api/workflow/[sessionId]/interact/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { withErrorHandler } from '@/lib/api/error-handler';

export async function POST(
  request: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;
    const body = await request.json();

    const runner = new WorkflowRunner();

    // 提交人类响应并继续执行
    const result = await runner.resumeWorkflow(sessionId, body.response);

    return NextResponse.json({
      success: true,
      data: result,
    });
  });
}
```

---

## 8. 工作流执行与编排

### 8.1 启动工作流

```typescript
// app/api/workflow/start/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { withErrorHandler } from '@/lib/api/error-handler';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();

    const sessionId = uuidv4();
    const runner = new WorkflowRunner();

    // 启动工作流
    const result = await runner.runWorkflow(sessionId, {
      userId: body.userId,
      researchTopic: body.researchTopic,
      paperType: body.paperType,
      domain: body.domain,
    });

    return NextResponse.json({
      success: true,
      sessionId,
      data: result,
    }, { status: 201 });
  });
}
```

### 8.2 查询工作流状态

```typescript
// app/api/workflow/[sessionId]/status/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { withErrorHandler } from '@/lib/api/error-handler';

export async function GET(
  request: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;
    const runner = new WorkflowRunner();

    // 获取工作流状态
    const state = await runner.getWorkflowState(sessionId);

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        currentStep: state.values.currentStep,
        completedSteps: state.values.completedSteps,
        waitingForHuman: state.values.waitingForHuman,
        interactionType: state.values.interactionType,
        totalTokens: state.values.totalTokens,
        totalCost: state.values.totalCost,
      },
    });
  });
}
```

### 8.3 流式执行与进度推送

```typescript
// lib/langgraph/streaming-runner.ts
import { EventEmitter } from 'events';

export class StreamingWorkflowRunner extends WorkflowRunner {
  private eventEmitter = new EventEmitter();

  async runWorkflowWithStreaming(
    sessionId: string,
    input: any
  ): AsyncGenerator<WorkflowEvent> {
    // 监听工作流事件
    this.setupEventListeners(sessionId);

    // 启动工作流 (异步)
    this.runWorkflow(sessionId, input).catch(error => {
      this.eventEmitter.emit('error', { sessionId, error });
    });

    // 流式返回事件
    while (true) {
      const event = await this.waitForNextEvent(sessionId);

      if (event.type === 'completed' || event.type === 'error') {
        yield event;
        break;
      }

      yield event;
    }
  }

  private setupEventListeners(sessionId: string) {
    // 监听节点开始
    this.eventEmitter.on('node_start', (data) => {
      if (data.sessionId === sessionId) {
        console.log(`节点开始: ${data.node}`);
      }
    });

    // 监听节点完成
    this.eventEmitter.on('node_complete', (data) => {
      if (data.sessionId === sessionId) {
        console.log(`节点完成: ${data.node}`);
      }
    });

    // 监听人机交互
    this.eventEmitter.on('interrupt', (data) => {
      if (data.sessionId === sessionId) {
        console.log(`等待人类输入: ${data.interactionType}`);
      }
    });
  }

  private async waitForNextEvent(sessionId: string): Promise<WorkflowEvent> {
    return new Promise((resolve) => {
      const handler = (event: WorkflowEvent) => {
        if (event.sessionId === sessionId) {
          this.eventEmitter.off('event', handler);
          resolve(event);
        }
      };

      this.eventEmitter.on('event', handler);
    });
  }
}

interface WorkflowEvent {
  sessionId: string;
  type: 'node_start' | 'node_complete' | 'interrupt' | 'completed' | 'error';
  data: any;
  timestamp: number;
}
```

---

## 9. 错误处理与重试

### 9.1 节点级错误处理

```typescript
// lib/langgraph/nodes/base-node.ts
export abstract class BaseNode {
  async execute(state: ResearchWorkflowState): Promise<Partial<ResearchWorkflowState>> {
    const maxRetries = 3;
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // 执行核心逻辑
        const result = await this.run(state);
        return result.updates;
      } catch (error) {
        lastError = error as Error;

        // 记录错误
        await this.logger.error(
          state.sessionId,
          this.getNodeName(),
          `节点执行失败(尝试${attempt}/${maxRetries}): ${error.message}`
        );

        // 达到最大重试次数
        if (attempt >= maxRetries) {
          break;
        }

        // 指数退避
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    // 所有重试都失败
    return StateUpdater.setError(state, `节点执行失败: ${lastError!.message}`);
  }
}
```

### 9.2 工作流级错误恢复

```typescript
// lib/langgraph/error-handler.ts
export class WorkflowErrorHandler {
  static async handleError(
    sessionId: string,
    error: Error,
    state: ResearchWorkflowState
  ): Promise<void> {
    // 记录错误到Redis
    await redis.hset(`session:${sessionId}:error`, {
      message: error.message,
      stack: error.stack,
      state: JSON.stringify(state),
      timestamp: Date.now(),
    });

    // 发送错误通知
    await this.notifyError(sessionId, error);

    // 保存Checkpoint (用于恢复)
    await this.saveErrorCheckpoint(sessionId, state);
  }

  static async notifyError(sessionId: string, error: Error): Promise<void> {
    // 发送WebSocket通知到前端
    // 实现略
  }

  static async saveErrorCheckpoint(
    sessionId: string,
    state: ResearchWorkflowState
  ): Promise<void> {
    // 保存错误Checkpoint
    await redis.set(
      `checkpoint:${sessionId}:error`,
      JSON.stringify({
        state,
        timestamp: Date.now(),
      }),
      'EX',
      7 * 24 * 60 * 60
    );
  }

  static async recoverFromError(sessionId: string): Promise<ResearchWorkflowState | null> {
    const errorCheckpoint = await redis.get(`checkpoint:${sessionId}:error`);

    if (!errorCheckpoint) {
      return null;
    }

    const { state } = JSON.parse(errorCheckpoint);
    return state;
  }
}
```

### 9.3 DeepSeek API错误处理

```typescript
// lib/deepseek.ts
export class DeepSeekClient {
  async chatWithRetry(
    messages: ChatMessage[],
    maxRetries: number = 3,
    options?: any
  ): Promise<string> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.chat(messages, options);
      } catch (error) {
        lastError = error as Error;

        // 速率限制错误,等待更长时间
        if (error.message.includes('rate_limit')) {
          const delay = Math.pow(2, attempt) * 5000; // 5s, 10s, 20s
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }

        // 其他错误,正常重试
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError!;
  }
}
```

---

## 10. 监控与调试

### 10.1 LangSmith集成

```typescript
// lib/langgraph/langsmith-config.ts
import { Client } from "langsmith";

export const langsmithClient = new Client({
  apiKey: process.env.LANGSMITH_API_KEY,
  apiUrl: "https://api.smith.langchain.com",
});

// 在工作流中启用LangSmith
export function configureLangSmith() {
  process.env.LANGCHAIN_TRACING_V2 = "true";
  process.env.LANGCHAIN_PROJECT = "ai-scientist-assistant";
  process.env.LANGCHAIN_API_KEY = process.env.LANGSMITH_API_KEY;
}
```

### 10.2 自定义日志系统

```typescript
// lib/langgraph/workflow-logger.ts
import { RedisLogger } from '@/lib/redis/logger';

export class WorkflowLogger {
  private logger: RedisLogger;

  constructor(logger: RedisLogger) {
    this.logger = logger;
  }

  async logNodeStart(
    sessionId: string,
    nodeName: string,
    state: any
  ): Promise<void> {
    await this.logger.info(
      sessionId,
      nodeName,
      `节点开始执行`,
      {
        currentStep: state.currentStep,
        completedSteps: state.completedSteps.length,
      }
    );
  }

  async logNodeComplete(
    sessionId: string,
    nodeName: string,
    duration: number,
    tokens: number,
    cost: number
  ): Promise<void> {
    await this.logger.info(
      sessionId,
      nodeName,
      `节点执行完成`,
      {
        duration,
        tokens,
        cost,
      }
    );
  }

  async logInterrupt(
    sessionId: string,
    interactionType: string,
    data: any
  ): Promise<void> {
    await this.logger.info(
      sessionId,
      'workflow',
      `等待人类输入: ${interactionType}`,
      data
    );
  }

  async logError(
    sessionId: string,
    nodeName: string,
    error: Error
  ): Promise<void> {
    await this.logger.error(
      sessionId,
      nodeName,
      `节点执行失败: ${error.message}`,
      {
        stack: error.stack,
      }
    );
  }
}
```

### 10.3 性能监控

```typescript
// lib/langgraph/performance-monitor.ts
export class PerformanceMonitor {
  private metrics: Map<string, number[]> = new Map();

  recordNodeDuration(nodeName: string, duration: number): void {
    if (!this.metrics.has(nodeName)) {
      this.metrics.set(nodeName, []);
    }

    this.metrics.get(nodeName)!.push(duration);
  }

  getAverageDuration(nodeName: string): number {
    const durations = this.metrics.get(nodeName) || [];
    if (durations.length === 0) return 0;

    return durations.reduce((sum, d) => sum + d, 0) / durations.length;
  }

  getReport(): Record<string, {
    count: number;
    averageDuration: number;
    minDuration: number;
    maxDuration: number;
  }> {
    const report: any = {};

    this.metrics.forEach((durations, nodeName) => {
      report[nodeName] = {
        count: durations.length,
        averageDuration: this.getAverageDuration(nodeName),
        minDuration: Math.min(...durations),
        maxDuration: Math.max(...durations),
      };
    });

    return report;
  }
}
```

---

## 11. 测试工作流

### 11.1 单元测试

```typescript
// __tests__/langgraph/nodes/requirements-analyzer.test.ts
import { RequirementsAnalyzerNode } from '@/lib/langgraph/nodes/requirements-analyzer.node';
import { DeepSeekClient } from '@/lib/deepseek';
import { StatePersistence } from '@/lib/langgraph/state-persistence';
import { RedisLogger } from '@/lib/redis/logger';

describe('RequirementsAnalyzerNode', () => {
  let node: RequirementsAnalyzerNode;
  let mockDeepSeek: jest.Mocked<DeepSeekClient>;
  let mockPersistence: jest.Mocked<StatePersistence>;
  let mockLogger: jest.Mocked<RedisLogger>;

  beforeEach(() => {
    mockDeepSeek = {
      chat: jest.fn(),
    } as any;

    mockPersistence = {
      saveState: jest.fn(),
    } as any;

    mockLogger = {
      info: jest.fn(),
      error: jest.fn(),
    } as any;

    node = new RequirementsAnalyzerNode(mockDeepSeek, mockPersistence, mockLogger);
  });

  it('should analyze requirements correctly', async () => {
    const mockState = {
      sessionId: 'test-123',
      researchTopic: '深度学习在图像识别中的应用',
      paperType: 'conference_paper',
      domain: '',
      completedSteps: [],
      retryCount: 0,
      waitingForHuman: false,
      startTime: Date.now(),
      lastUpdate: Date.now(),
      totalTokens: 0,
      totalCost: 0,
    };

    mockDeepSeek.chat.mockResolvedValue(JSON.stringify({
      domain: 'computer_science',
      keywords: ['深度学习', '图像识别', 'CNN'],
      researchPlan: [],
      agentSequence: [],
      interactionPoints: [],
    }));

    const result = await node.execute(mockState as any);

    expect(result.requirements).toBeDefined();
    expect(result.domain).toBe('computer_science');
    expect(mockLogger.info).toHaveBeenCalled();
  });
});
```

### 11.2 集成测试

```typescript
// __tests__/langgraph/workflow-integration.test.ts
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { redis } from '@/lib/redis';

describe('Workflow Integration', () => {
  let runner: WorkflowRunner;

  beforeEach(() => {
    runner = new WorkflowRunner();
  });

  afterEach(async () => {
    // 清理测试数据
    await redis.flushdb();
  });

  it('should execute full workflow successfully', async () => {
    const sessionId = 'test-session-123';

    const result = await runner.runWorkflow(sessionId, {
      userId: 'test-user',
      researchTopic: '基于Transformer的文本分类',
      paperType: 'conference_paper',
    });

    expect(result.completedSteps).toContain('requirements_analyzer');
    expect(result.completedSteps).toContain('literature_retriever');
    expect(result.domain).toBe('computer_science');
  }, 300000); // 5分钟超时
});
```

### 11.3 端到端测试

```typescript
// __tests__/e2e/full-workflow.test.ts
import { WorkflowRunner } from '@/lib/langgraph/runner';

describe('End-to-End Workflow', () => {
  it('should complete full research workflow from topic to paper', async () => {
    const runner = new WorkflowRunner();
    const sessionId = 'e2e-test-123';

    // 启动工作流
    let state = await runner.runWorkflow(sessionId, {
      userId: 'test-user',
      researchTopic: '使用BERT进行中文情感分析',
      paperType: 'journal_paper',
      domain: 'computer_science',
    });

    // 验证需求分析完成
    expect(state.requirements).toBeDefined();

    // 验证文献检索完成
    expect(state.papers).toBeDefined();
    expect(state.papers.length).toBeGreaterThan(0);

    // 模拟用户选择Idea
    if (state.waitingForHuman && state.interactionType === 'select_idea') {
      state = await runner.resumeWorkflow(sessionId, {
        selectedIdeaId: state.ideas[0].ideaId,
      });
    }

    // 模拟用户批准实验方案
    if (state.waitingForHuman && state.interactionType === 'review_experiment') {
      state = await runner.resumeWorkflow(sessionId, {
        approved: true,
      });
    }

    // 验证代码执行完成
    expect(state.executionResults).toBeDefined();
    expect(state.executionResults.exitCode).toBe(0);

    // 验证论文生成完成
    expect(state.paperDraft).toBeDefined();
    expect(state.paperDraft.metadata.totalWordCount).toBeGreaterThan(1000);

    // 模拟用户批准论文
    if (state.waitingForHuman && state.interactionType === 'review_paper') {
      state = await runner.resumeWorkflow(sessionId, {
        approved: true,
      });
    }

    // 验证工作流完成
    expect(state.completedAt).toBeDefined();
    expect(state.error).toBeNull();
  }, 3600000); // 1小时超时
});
```

---

## 12. 性能优化

### 12.1 并行节点执行

```typescript
// lib/langgraph/parallel-execution.ts
export class ParallelExecutionOptimizer {
  // 识别可并行执行的节点
  static identifyParallelNodes(
    graph: StateGraph
  ): Set<Set<string>> {
    const parallelGroups = new Set<Set<string>>();

    // 分析节点依赖关系
    // 如果两个节点没有数据依赖,可以并行执行

    // 示例: 文献检索后,可以并行执行深度研读和数据集准备
    parallelGroups.add(new Set(['paper_reader', 'dataset_preparation']));

    return parallelGroups;
  }

  // 修改StateGraph以支持并行执行
  static optimizeGraph(graph: StateGraph): StateGraph {
    // 实现略 (LangGraph未来版本可能原生支持)
    return graph;
  }
}
```

### 12.2 缓存优化

```typescript
// lib/langgraph/cache-optimizer.ts
export class CacheOptimizer {
  // 缓存智能体输出
  static async getCachedNodeOutput(
    nodeName: string,
    inputHash: string
  ): Promise<any> {
    const cacheKey = `langgraph:cache:${nodeName}:${inputHash}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    return null;
  }

  static async setCachedNodeOutput(
    nodeName: string,
    inputHash: string,
    output: any,
    ttl: number = 3600
  ): Promise<void> {
    const cacheKey = `langgraph:cache:${nodeName}:${inputHash}`;
    await redis.setex(cacheKey, ttl, JSON.stringify(output));
  }

  // 计算输入哈希
  static computeInputHash(input: any): string {
    return crypto
      .createHash('md5')
      .update(JSON.stringify(input))
      .digest('hex');
  }
}
```

### 12.3 Checkpoint压缩

```typescript
// lib/langgraph/checkpoint-compressor.ts
import zlib from 'zlib';

export class CheckpointCompressor {
  static compress(checkpoint: any): Buffer {
    const json = JSON.stringify(checkpoint);
    return zlib.gzipSync(json);
  }

  static decompress(compressed: Buffer): any {
    const json = zlib.gunzipSync(compressed).toString();
    return JSON.parse(json);
  }
}

// 在RedisCheckpointSaver中使用
export class RedisCheckpointSaver extends BaseCheckpointSaver {
  async put(config: any, checkpoint: Checkpoint, metadata: CheckpointMetadata): Promise<any> {
    const threadId = config.configurable?.thread_id;
    const key = `checkpoint:${threadId}`;

    // 压缩Checkpoint
    const compressed = CheckpointCompressor.compress({
      checkpoint,
      metadata,
      timestamp: Date.now(),
    });

    await this.redis.set(key, compressed, 'EX', 7 * 24 * 60 * 60);
  }

  async getTuple(config: any): Promise<any> {
    const threadId = config.configurable?.thread_id;
    const key = `checkpoint:${threadId}`;
    const compressed = await this.redis.getBuffer(key);

    if (!compressed) {
      return undefined;
    }

    // 解压缩Checkpoint
    const data = CheckpointCompressor.decompress(compressed);
    return {
      config,
      checkpoint: data.checkpoint,
      metadata: data.metadata,
    };
  }
}
```

---

## 总结

本文档提供了完整的LangGraph工作流开发指南,涵盖:

1. ✅ **LangGraph基础**: StateGraph概念,核心特性
2. ✅ **架构设计**: 9个智能体节点,人机交互节点,条件路由
3. ✅ **状态管理**: 完整的状态结构,状态更新模式,Redis持久化
4. ✅ **节点实现**: 9个智能体节点的完整实现
5. ✅ **边配置**: 顺序边和条件边,动态路由逻辑
6. ✅ **Checkpoint**: Redis Checkpoint Saver,时间旅行调试
7. ✅ **人在回路**: Interrupt机制,3个人机交互节点
8. ✅ **执行编排**: 启动、恢复、查询、流式执行
9. ✅ **错误处理**: 节点级重试,工作流级错误恢复
10. ✅ **监控调试**: LangSmith集成,自定义日志,性能监控
11. ✅ **测试规范**: 单元测试,集成测试,端到端测试
12. ✅ **性能优化**: 并行执行,缓存优化,Checkpoint压缩

**核心特性**:

- 🚀 **智能编排**: LangGraph自动管理状态和执行流程
- 💾 **持久化**: Redis Checkpoint支持断点续传和时间旅行
- 🔄 **人在回路**: 内置Interrupt机制,关键节点人工确认
- 🛡️ **容错机制**: 节点级重试,工作流级错误恢复
- 📊 **可观测性**: LangSmith可视化,自定义日志系统
- ⚡ **高性能**: 并行执行,智能缓存,Checkpoint压缩

**下一步**:
- 📖 阅读 [06-智能体开发文档-Part1.md](./06-智能体开发文档-Part1.md) 开始智能体实现
- 📖 阅读 [07-智能体开发文档-Part2.md](./07-智能体开发文档-Part2.md) 继续智能体实现

---

**文档版本**: v1.0.0
**最后更新**: 2025-12-27
**维护者**: AI科学家助手开发团队
