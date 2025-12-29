# AI科学家多智能体助手 - 项目配置指南

> **项目类型**: AI驱动的科研自动化系统
> **核心能力**: 文献检索、Idea生成、实验设计、代码执行、论文撰写
> **技术栈**: Next.js 14 + TypeScript + Redis + DeepSeek + Python沙箱

---

## 📋 项目基础信息

### 核心功能

AI科学家多智能体助手是一个支持人类科学家进行全流程科研活动的智能系统。用户输入研究主题和文章类型（文献综述、实验报告、会议论文、学术论文、毕业论文等），系统通过9个专业智能体协同处理，中间在关键节点进行人机交互确认，最终输出专业级的学术文章。

### 支持的文章类型

- **文献综述** (Literature Review): 系统梳理特定领域的研究现状和发展趋势
- **实验报告** (Experimental Report): 描述实验设计、执行过程和结果分析
- **会议论文** (Conference Paper): 针对学术会议的研究论文
- **期刊论文** (Journal Paper): 深度学术研究论文
- **毕业论文** (Thesis/Dissertation): 学位论文撰写

### 技术架构亮点

- **多智能体协作**: 9个专业智能体协同处理科研任务
- **人在回路设计**: 关键节点需要人工确认，保证质量
- **全流程自动化**: 从需求分析到论文输出的完整闭环
- **DeepSeek驱动**: 使用DeepSeek Chat作为核心大模型
- **Redis数据管理**: 高性能的会话状态和中间产物管理
- **安全代码执行**: Docker沙箱环境执行AI生成的代码
- **多学科支持**: 可适配计算机科学、地球科学、生物医学等不同领域

---

## 🏗️ 系统架构

### 多智能体流水线

```mermaid
graph TB
    A[用户输入研究主题+文章类型] --> B[需求分析智能体]
    B --> C[文献检索智能体]
    C --> D[深度文献研读智能体]
    D --> E{主题是否明确?}
    E -->|否| F[Idea生成智能体]
    F --> G[实验设计智能体]
    E -->|是| G
    G --> H[代码生成与执行智能体]
    H --> I[结果分析智能体]
    I --> J[论文撰写智能体]
    J --> K[论文评审智能体]
    K --> L{评审通过?}
    L -->|否| J
    L -->|是| M[输出专业文章]

    style B fill:#e1f5ff
    style F fill:#fff4e1
    style G fill:#fff4e1
    style J fill:#ffe1f5
    style K fill:#ffe1f5
```

### 技术栈选型

```
前端层: Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
后端层: Next.js API Routes + Redis (ioredis)
AI服务: DeepSeek Chat (主要) + DeepSeek R1 (复杂推理)
代码执行: Docker沙箱 + Python REPL
文件处理: PDF解析 (pdfjs) + 向量数据库
文献检索: Semantic Scholar API + PubMed + arXiv
部署平台: Vercel (Serverless) + Vercel Blob Storage
```

---

## 💻 代码规范

### 命名规范

- **组件**: PascalCase (`RequirementsAnalyzer.tsx`, `LiteratureRetriever.tsx`)
- **函数/变量**: camelCase (`analyzeRequirements`, `retrievePapers`)
- **常量**: UPPER_SNAKE_CASE (`API_BASE_URL`, `REDIS_KEYS`, `MAX_PAPERS`)
- **文件夹**: kebab-case (`requirements-analyzer/`, `literature-retriever/`, `paper-writer/`)
- **CSS类**: kebab-case (`agent-container`, `interaction-panel`)

### 智能体命名规范

```typescript
// 智能体类命名
class RequirementsAnalyzerAgent extends BaseAgent {}
class LiteratureRetrieverAgent extends BaseAgent {}
class PaperReaderAgent extends BaseAgent {}
class IdeaGeneratorAgent extends BaseAgent {}
class ExperimentDesignerAgent extends BaseAgent {}
class CodeExecutorAgent extends BaseAgent {}
class ResultAnalyzerAgent extends BaseAgent {}
class PaperWriterAgent extends BaseAgent {}
class PaperReviewerAgent extends BaseAgent {}

// 智能体文件命名
src/agents/requirements-analyzer.agent.ts
src/agents/literature-retriever.agent.ts
src/agents/paper-reader.agent.ts
src/agents/idea-generator.agent.ts
src/agents/experiment-designer.agent.ts
src/agents/code-executor.agent.ts
src/agents/result-analyzer.agent.ts
src/agents/paper-writer.agent.ts
src/agents/paper-reviewer.agent.ts
```

### 文件结构规范

```text
src/
├── app/                              # Next.js App Router
│   ├── (main)/                       # 主应用路由组
│   │   ├── dashboard/                # 项目看板
│   │   ├── new-project/              # 创建新项目
│   │   ├── project/[id]/             # 项目详情
│   │   │   ├── overview/             # 项目概览
│   │   │   ├── requirements/         # 需求分析
│   │   │   ├── literature/           # 文献检索
│   │   │   ├── ideas/                # Idea生成与选择
│   │   │   ├── experiment/           # 实验设计
│   │   │   ├── execution/            # 代码执行
│   │   │   ├── results/              # 结果分析
│   │   │   ├── paper/                # 论文撰写
│   │   │   └── review/               # 论文评审
│   │   └── history/                  # 历史项目
│   ├── api/                          # API Routes
│   │   ├── agent/                    # 智能体API
│   │   │   ├── requirements/         # 需求分析
│   │   │   ├── literature/           # 文献检索
│   │   │   ├── paper-reader/         # 文献研读
│   │   │   ├── idea-generator/       # Idea生成
│   │   │   ├── experiment/           # 实验设计
│   │   │   ├── code-executor/        # 代码执行
│   │   │   ├── result-analyzer/      # 结果分析
│   │   │   ├── paper-writer/         # 论文撰写
│   │   │   └── paper-reviewer/       # 论文评审
│   │   ├── session/                  # 会话管理
│   │   │   └── [sessionId]/          # 会话操作
│   │   ├── interaction/              # 人机交互
│   │   └── export/                   # 导出功能
│   └── globals.css                   # 全局样式
├── components/                       # React组件
│   ├── ui/                          # shadcn/ui基础组件
│   └── features/                     # 业务组件
│       ├── requirements-analyzer/    # 需求分析组件
│       ├── literature-retriever/     # 文献检索组件
│       ├── paper-reader/             # 文献研读组件
│       ├── idea-generator/           # Idea生成组件
│       ├── experiment-designer/      # 实验设计组件
│       ├── code-executor/            # 代码执行组件
│       ├── result-analyzer/          # 结果分析组件
│       ├── paper-writer/             # 论文撰写组件
│       ├── paper-reviewer/           # 论文评审组件
│       ├── interaction-panel/        # 人机交互面板
│       └── workflow-visualizer/      # 工作流可视化
├── agents/                           # 多智能体系统
│   ├── base/                         # 基础智能体类
│   │   └── base-agent.ts             # Agent基类
│   ├── requirements-analyzer.agent.ts
│   ├── literature-retriever.agent.ts
│   ├── paper-reader.agent.ts
│   ├── idea-generator.agent.ts
│   ├── experiment-designer.agent.ts
│   ├── code-executor.agent.ts
│   ├── result-analyzer.agent.ts
│   ├── paper-writer.agent.ts
│   └── paper-reviewer.agent.ts
├── lib/                              # 工具函数库
│   ├── redis.ts                      # Redis客户端
│   ├── deepseek.ts                   # DeepSeek API客户端
│   ├── paper-parser.ts               # 论文解析工具
│   ├── citation-manager.ts           # 引用管理工具
│   ├── code-generator.ts             # 代码生成工具
│   ├── docker-executor.ts            # Docker执行器
│   └── hallucination-detector.ts     # 幻觉检测工具
├── services/                         # 业务服务层
│   ├── agent-coordinator.ts          # 智能体协调器
│   ├── session.service.ts            # 会话服务
│   ├── interaction.service.ts        # 交互服务
│   ├── literature.service.ts         # 文献服务
│   ├── experiment.service.ts         # 实验服务
│   └── paper.service.ts              # 论文服务
├── hooks/                            # 自定义Hooks
│   ├── useAgent.ts                   # 智能体Hook
│   ├── useSession.ts                 # 会话Hook
│   ├── useInteraction.ts             # 交互Hook
│   └── usePaper.ts                   # 论文Hook
├── stores/                           # 状态管理
│   ├── useSessionStore.ts            # 会话状态
│   ├── useAgentStore.ts              # 智能体状态
│   ├── useInteractionStore.ts        # 交互状态
│   └── usePaperStore.ts              # 论文状态
├── types/                            # TypeScript类型
│   ├── agent.ts                      # 智能体类型
│   ├── session.ts                    # 会话类型
│   ├── paper.ts                      # 论文类型
│   ├── experiment.ts                 # 实验类型
│   └── interaction.ts                # 交互类型
├── prompts/                          # AI Prompt模板
│   ├── requirements-analysis.prompt.ts
│   ├── literature-retrieval.prompt.ts
│   ├── paper-reading.prompt.ts
│   ├── idea-generation.prompt.ts
│   ├── experiment-design.prompt.ts
│   ├── result-analysis.prompt.ts
│   ├── paper-writing.prompt.ts
│   └── paper-review.prompt.ts
├── config/                           # 配置文件
│   ├── agent.config.ts               # 智能体配置
│   ├── redis.config.ts               # Redis配置
│   ├── deepseek.config.ts            # DeepSeek配置
│   ├── literature.config.ts          # 文献源配置
│   └── experiment.config.ts          # 实验配置
└── utils/                            # 通用工具
    ├── paper-template.ts             # 论文模板
    ├── citation-formatter.ts         # 引用格式化
    ├── code-template.ts              # 代码模板
    └── export-formats.ts             # 导出格式工具
```

---

## 🔧 TypeScript 规范

### 智能体类型定义

```typescript
// 智能体基类
export abstract class BaseAgent<TInput = any, TOutput = any> {
  abstract agentType: AgentType;
  abstract dependencies: AgentType[];

  // 必须定义返回类型
  abstract async execute(input: TInput): Promise<TOutput>;

  // 状态跟踪
  protected log(sessionId: string, message: string): void {
    console.log(`[${this.agentType}] ${message}`);
    // 写入Redis日志
  }

  // 错误处理
  protected async handleError(
    sessionId: string,
    error: Error
  ): Promise<never> {
    await this.log(sessionId, `Error: ${error.message}`);
    throw error;
  }
}

// 智能体类型枚举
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

// 文章类型
export enum PaperType {
  LITERATURE_REVIEW = 'literature_review',
  EXPERIMENTAL_REPORT = 'experimental_report',
  CONFERENCE_PAPER = 'conference_paper',
  JOURNAL_PAPER = 'journal_paper',
  THESIS = 'thesis',
}

// 学科领域
export enum Domain {
  COMPUTER_SCIENCE = 'computer_science',
  GEO_SCIENCE = 'geo_science',
  BIOMEDICAL = 'biomedical',
  PHYSICS = 'physics',
  CHEMISTRY = 'chemistry',
  MATERIALS_SCIENCE = 'materials_science',
}

// 会话状态
export type SessionStatus =
  | 'pending'
  | 'analyzing_requirements'
  | 'retrieving_literature'
  | 'reading_papers'
  | 'generating_ideas'
  | 'designing_experiment'
  | 'executing_code'
  | 'analyzing_results'
  | 'writing_paper'
  | 'reviewing_paper'
  | 'completed'
  | 'failed';

// 智能体执行状态
export type AgentExecutionStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'awaiting_interaction';

// 人机交互类型
export enum InteractionType {
  CONFIRM_REQUIREMENTS = 'confirm_requirements',
  SELECT_IDEA = 'select_idea',
  REVIEW_EXPERIMENT = 'review_experiment',
  APPROVE_OUTLINE = 'approve_outline',
  REVIEW_PAPER = 'review_paper',
}

// 论文结构
export interface Paper {
  id: string;
  sessionId: string;
  type: PaperType;
  title: string;
  abstract: string;
  keywords: string[];
  sections: PaperSection[];
  references: Reference[];
  figures: Figure[];
  tables: Table[];
  metadata: PaperMetadata;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface PaperSection {
  id: string;
  name: string;
  order: number;
  content: string;
  wordCount: number;
  subsections?: PaperSection[];
}

export interface Reference {
  id: string;
  authors: string[];
  title: string;
  venue: string;
  year: number;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
  citationCount?: number;
}

export interface PaperMetadata {
  totalWordCount: number;
  citationCount: number;
  figureCount: number;
  tableCount: number;
  domain: Domain;
}

// Redis存储的会话数据
export interface SessionData {
  sessionId: string;
  status: SessionStatus;
  currentAgent: AgentType;
  researchTopic: string;
  paperType: PaperType;
  domain: Domain;
  startTime: number;
  lastUpdate: number;
  completedAgents: AgentType[];
  interactionHistory: InteractionRecord[];
  artifacts: SessionArtifacts;
}

export interface SessionArtifacts {
  requirements?: RequirementsOutput;
  papers?: Paper[];
  structuredPapers?: StructuredPaper[];
  ideas?: Idea[];
  selectedIdea?: Idea;
  experimentPlan?: ExperimentPlan;
  executionResults?: CodeExecutionOutput;
  analysisResults?: ResultAnalysisOutput;
  paperDraft?: Paper;
  reviewResults?: PaperReviewOutput;
}
```

---

## 🔌 DeepSeek API 规范

### DeepSeek客户端配置

```typescript
// lib/deepseek.ts
import Redis from 'ioredis';

export interface DeepSeekConfig {
  apiKey: string;
  baseURL?: string;
  model?: 'deepseek-chat' | 'deepseek-reasoner';
  maxTokens?: number;
  temperature?: number;
  topP?: number;
}

export class DeepSeekClient {
  private config: DeepSeekConfig;
  private redis: Redis;

  constructor(config: DeepSeekConfig, redis: Redis) {
    this.config = {
      ...config,
      baseURL: config.baseURL || 'https://api.deepseek.com/v1',
      model: config.model || 'deepseek-chat',
      maxTokens: config.maxTokens || 4096,
      temperature: config.temperature || 0.7,
    };
    this.redis = redis;
  }

  async chat(
    messages: ChatMessage[],
    options?: {
      temperature?: number;
      maxTokens?: number;
      stream?: boolean;
      sessionId?: string;
    }
  ): Promise<string> {
    try {
      // 记录请求到Redis（用于调试和监控）
      if (options?.sessionId) {
        await this.redis.lpush(
          `session:${options.sessionId}:deepseek_calls`,
          JSON.stringify({
            timestamp: Date.now(),
            model: this.config.model,
            messages: messages.length,
          })
        );
      }

      const response = await fetch(`${this.config.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          temperature: options?.temperature ?? this.config.temperature,
          max_tokens: options?.maxTokens ?? this.config.maxTokens,
          stream: options?.stream ?? false,
        }),
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error('DeepSeek API call failed:', error);
      throw error;
    }
  }

  async chatWithRetry(
    messages: ChatMessage[],
    maxRetries: number = 3,
    options?: DeepSeekConfig
  ): Promise<string> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.chat(messages, options);
      } catch (error) {
        lastError = error as Error;
        console.warn(`DeepSeek API attempt ${attempt} failed:`, error);

        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000; // 指数退避
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError!;
  }
}
```

### Prompt模板示例

```typescript
// prompts/requirements-analysis.prompt.ts
export function buildRequirementsAnalysisPrompt(
  researchTopic: string,
  paperType: PaperType
): string {
  return `# 用户需求分析

请分析以下研究需求:

研究主题: ${researchTopic}
文章类型: ${paperType}

你的任务是:
1. 识别研究的学科领域
2. 分析研究主题的关键词和子领域
3. 生成初步的研究计划
4. 确定需要调用的智能体列表
5. 识别需要人工确认的关键节点

请以JSON格式返回分析结果...`;
}

// prompts/idea-generation.prompt.ts
export function buildIdeaGenerationPrompt(
  literatureSummary: string,
  researchGaps: string[],
  domain: Domain
): string {
  return `# 研究Idea生成

基于以下文献分析结果,生成创新性的研究方向:

## 文献总结
${literatureSummary}

## 研究空白
${researchGaps.map((gap, i) => `${i + 1}. ${gap}`).join('\n')}

## 学科领域
${domain}

请生成5-10个创新性研究Idea,每个Idea包括:
- 标题
- 详细描述
- 创新策略(novel/extension/integration/optimization)
- 新颖性评分(0-1)
- 可行性评分(0-1)
- 支持证据(相关论文)
- 建议的实验方案
- 预计时间
- 潜在风险

请以JSON格式返回...`;
}
```

---

## 🗄️ Redis 数据管理

### Redis连接配置

```typescript
// lib/redis.ts
import Redis from 'ioredis';

export const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  tls: process.env.NODE_ENV === 'production' ? {} : undefined,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// 会话管理
export async function createSession(
  sessionId: string,
  initialData: Partial<SessionData>
): Promise<void> {
  await redis.hset(`session:${sessionId}`, {
    status: 'pending',
    startTime: Date.now(),
    lastUpdate: Date.now(),
    ...initialData,
  });
}

export async function updateSessionStatus(
  sessionId: string,
  status: SessionStatus,
  currentAgent: AgentType
): Promise<void> {
  await redis.hset(`session:${sessionId}`, {
    status,
    currentAgent,
    lastUpdate: Date.now(),
  });
}

export async function getSessionData(
  sessionId: string
): Promise<SessionData | null> {
  const data = await redis.hgetall(`session:${sessionId}`);
  if (!data || Object.keys(data).length === 0) return null;

  return {
    ...data,
    completedAgents: JSON.parse(data.completedAgents || '[]'),
    interactionHistory: JSON.parse(data.interactionHistory || '[]'),
    artifacts: JSON.parse(data.artifacts || '{}'),
  };
}

// 中间产物存储
export async function saveAgentOutput(
  sessionId: string,
  agentName: string,
  output: any
): Promise<void> {
  await redis.hset(
    `session:${sessionId}:agent:${agentName}`,
    'output',
    JSON.stringify(output)
  );
  await redis.hset(
    `session:${sessionId}:agent:${agentName}`,
    'timestamp',
    Date.now()
  );
}

export async function getAgentOutput(
  sessionId: string,
  agentName: string
): Promise<any> {
  const data = await redis.hget(`session:${sessionId}:agent:${agentName}`, 'output');
  return data ? JSON.parse(data) : null;
}

// 人机交互记录
export async function saveInteraction(
  sessionId: string,
  interaction: InteractionRecord
): Promise<void> {
  await redis.lpush(
    `session:${sessionId}:interactions`,
    JSON.stringify({
      ...interaction,
      timestamp: Date.now(),
    })
  );
}

export async function getInteractions(
  sessionId: string
): Promise<InteractionRecord[]> {
  const interactions = await redis.lrange(`session:${sessionId}:interactions`, 0, -1);
  return interactions.map(i => JSON.parse(i));
}

// 论文版本控制
export async function savePaperVersion(
  sessionId: string,
  paper: Paper
): Promise<void> {
  await redis.lpush(
    `session:${sessionId}:paper_versions`,
    JSON.stringify({
      version: paper.version,
      timestamp: Date.now(),
      content: paper,
      wordCount: paper.metadata.totalWordCount,
    })
  );
}

export async function getPaperHistory(
  sessionId: string
): Promise<Paper[]> {
  const versions = await redis.lrange(`session:${sessionId}:paper_versions`, 0, -1);
  return versions.map(v => JSON.parse(v).content);
}
```

---

## 🛡️ 安全注意事项

### 代码执行安全

```typescript
// lib/docker-executor.ts
import { Docker } from 'docker-cli-js';

export class DockerCodeExecutor {
  private docker: Docker;

  constructor() {
    this.docker = new Docker();
  }

  async executeCode(
    sessionId: string,
    code: string,
    timeout: number = 300 // 5分钟
  ): Promise<ExecutionResult> {
    // 1. 创建临时容器
    const containerName = `ai-scientist-${sessionId}`;

    // 2. 资源限制
    const limits = {
      mem: '2g',
      'cpus': '2',
      'cpu-period': 100000,
      'cpu-quota': 200000,
    };

    // 3. 网络隔离
    const networkMode = 'none'; // 完全隔离网络

    try {
      // 4. 执行代码
      const result = await this.docker.run({
        image: 'python:3.11-slim',
        name: containerName,
        cmd: ['python', '-c', code],
        rm: true,
        network: networkMode,
        ...limits,
      });

      return {
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: parseInt(result.exitCode),
        executionTime: result.executionTime,
      };
    } catch (error) {
      // 5. 错误处理
      return {
        stdout: '',
        stderr: error.message,
        exitCode: -1,
        executionTime: 0,
      };
    }
  }
}
```

### API安全

```typescript
// middleware/rate-limit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 每分钟10次请求
  analytics: true,
});

export async function middleware(request: Request) {
  const ip = request.headers.get('x-forwarded-for') ?? 'anonymous';
  const { success } = await ratelimit.limit(ip);

  if (!success) {
    return new Response('Too Many Requests', { status: 429 });
  }

  return Response.next();
}
```

---

## ⚡ 性能优化

### 智能体并行执行

```typescript
// services/agent-coordinator.ts
export class AgentCoordinator {
  // 并行执行独立的智能体
  async executeParallelAgents(
    sessionId: string,
    agents: Array<{ type: AgentType; input: any }>
  ): Promise<Map<AgentType, any>> {
    const results = new Map<AgentType, any>();

    // 并行执行
    const promises = agents.map(async ({ type, input }) => {
      const agent = this.agentRegistry.getAgent(type);
      const result = await agent.execute(input);
      return { type, result };
    });

    const outputs = await Promise.all(promises);

    // 收集结果
    outputs.forEach(({ type, result }) => {
      results.set(type, result);
    });

    return results;
  }

  // 流式响应
  async *streamAgentExecution(
    sessionId: string,
    agentType: AgentType,
    input: any
  ): AsyncGenerator<string> {
    const agent = this.agentRegistry.getAgent(agentType);

    // 如果智能体支持流式输出
    if (agent.supportsStreaming) {
      yield* agent.executeStream(input);
    } else {
      // 否则等待完整结果
      const result = await agent.execute(input);
      yield JSON.stringify(result);
    }
  }
}
```

### 缓存策略

```typescript
// lib/cache.ts
export class AgentOutputCache {
  private cache = new Map<string, { output: any; timestamp: number }>();
  private readonly TTL = 3600000; // 1小时

  async getCachedOutput(
    sessionId: string,
    agentName: string,
    inputHash: string
  ): Promise<any> {
    // 先查内存缓存
    const memKey = `${sessionId}:${agentName}:${inputHash}`;
    const memCached = this.cache.get(memKey);
    if (memCached && Date.now() - memCached.timestamp < this.TTL) {
      return memCached.output;
    }

    // 再查Redis缓存
    const redisKey = `cache:${agentName}:${inputHash}`;
    const redisCached = await redis.get(redisKey);
    if (redisCached) {
      const result = JSON.parse(redisCached);
      this.cache.set(memKey, { output: result, timestamp: Date.now() });
      return result;
    }

    return null;
  }

  async setCachedOutput(
    sessionId: string,
    agentName: string,
    inputHash: string,
    output: any
  ): Promise<void> {
    const memKey = `${sessionId}:${agentName}:${inputHash}`;
    this.cache.set(memKey, { output, timestamp: Date.now() });

    const redisKey = `cache:${agentName}:${inputHash}`;
    await redis.setex(redisKey, 3600, JSON.stringify(output));
  }
}
```

---

## 🧪 开发流程

### Git工作流

```bash
# 功能开发分支
git checkout -b feature/paper-writer-agent

# Commit格式规范
git commit -m "feat(paper-writer): add LaTeX export support"

# 提交类型说明
feat: 新功能（feature）
fix: Bug修复
docs: 文档更新
style: 代码格式调整
refactor: 代码重构
perf: 性能优化
test: 测试相关
chore: 构建/工具相关
```

### 测试规范

```typescript
// 智能体单元测试
describe('RequirementsAnalyzerAgent', () => {
  it('should correctly identify research domain', async () => {
    const agent = new RequirementsAnalyzerAgent();
    const input = {
      researchTopic: '深度学习在图像识别中的应用',
      paperType: PaperType.CONFERENCE_PAPER,
    };

    const output = await agent.execute(input);

    expect(output.domain).toBe(Domain.COMPUTER_SCIENCE);
    expect(output.researchPlan).toBeDefined();
  });
});

// 集成测试
describe('Agent Workflow Integration', () => {
  it('should complete full workflow end-to-end', async () => {
    const coordinator = new AgentCoordinator();
    const result = await coordinator.executeWorkflow(
      {
        researchTopic: '基于Transformer的文本分类',
        paperType: PaperType.JOURNAL_PAPER,
      },
      'test-session'
    );

    expect(result.finalPaper).toBeDefined();
    expect(result.metadata.executionTime).toBeLessThan(14400000); // <4小时
  });
});
```

---

## 📝 总结

本项目构建了一个完整的AI科学家多智能体系统,核心要点:

1. **9个专业智能体**: 覆盖科研全流程
2. **人在回路**: 关键节点人工确认,确保质量
3. **DeepSeek驱动**: 使用DeepSeek作为核心大模型
4. **Redis存储**: 高性能的会话和中间产物管理
5. **安全执行**: Docker沙箱执行AI生成的代码
6. **多文章类型**: 支持5种学术文章类型
7. **多学科支持**: 可适配不同学科的规范和工具

**核心特性**:

- ✅ **端到端自动化**: 从主题输入到文章输出
- ✅ **智能协作**: 多智能体协同工作
- ✅ **人机协同**: 关键决策点人工介入
- ✅ **质量保障**: 幻觉检测和同行评审
- ✅ **可追溯性**: 每个结论都有证据链
- ✅ **可扩展性**: 插件化架构易于扩展

通过遵循这些规范,确保系统的高可靠性、可维护性和可扩展性,为用户提供专业的科研辅助能力。
