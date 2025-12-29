# 智能体系统开发文档

本文档说明AI科学家多智能体助手的智能体系统架构和使用方法。

## 📚 智能体系统概述

系统包含**9个专业智能体**,协同完成从需求分析到论文评审的全流程科研任务。

### 智能体列表

| 序号 | 智能体 | 功能职责 | 输入 | 输出 |
|------|--------|----------|------|------|
| 1 | **RequirementsAnalyzer** | 需求分析 | 研究主题、文章类型 | 学科领域、关键词、研究计划 |
| 2 | **LiteratureRetriever** | 文献检索 | 研究主题、关键词 | 论文列表(Semantic Scholar + PubMed + arXiv) |
| 3 | **PaperReader** | 深度研读 | 论文列表 | 结构化论文、文献综述、研究空白 |
| 4 | **IdeaGenerator** | Idea生成 | 文献分析、研究空白 | 10个创新性研究方向 |
| 5 | **ExperimentDesigner** | 实验设计 | 选定的Idea | 详细实验方案 |
| 6 | **CodeExecutor** | 代码执行 | 实验方案 | 可执行代码及结果 |
| 7 | **ResultAnalyzer** | 结果分析 | 执行结果 | 关键发现、可视化、统计分析 |
| 8 | **PaperWriter** | 论文撰写 | 所有前置输出 | 完整学术论文 |
| 9 | **PaperReviewer** | 论文评审 | 完整论文 | 评审意见、幻觉检测、改进建议 |

## 🏗️ 系统架构

### 核心组件

```
src/
├── agents/                              # 智能体实现
│   ├── base/
│   │   └── base-agent.ts                # 智能体基类
│   ├── requirements-analyzer.agent.ts
│   ├── literature-retriever.agent.ts
│   ├── paper-reader.agent.ts
│   ├── idea-generator.agent.ts
│   ├── experiment-designer.agent.ts
│   ├── code-executor.agent.ts
│   ├── result-analyzer.agent.ts
│   ├── paper-writer.agent.ts
│   ├── paper-reviewer.agent.ts
│   └── agent-factory.ts                 # 智能体工厂
├── services/
│   └── agent-coordinator.ts             # 智能体协调器
├── lib/
│   ├── deepseek.ts                      # DeepSeek客户端
│   ├── pdf-parser.ts                    # PDF解析工具
│   └── external-apis/                   # 外部API集成
│       ├── semantic-scholar.ts
│       ├── pubmed.ts
│       └── arxiv.ts
└── types/                               # TypeScript类型定义
    ├── requirements-analyzer.ts
    ├── literature-retriever.ts
    ├── paper-reader.ts
    ├── idea-generator.ts
    ├── experiment-designer.ts
    ├── code-executor.ts
    ├── result-analyzer.ts
    ├── paper-writer.ts
    └── paper-reviewer.ts
```

## 🚀 使用方法

### 1. 初始化智能体系统

```typescript
import { DeepSeekClient } from '@/lib/deepseek';
import { AgentCoordinator } from '@/services/agent-coordinator';
import { PaperType, Domain } from '@/types/session';

// 创建DeepSeek客户端
const deepseek = new DeepSeekClient({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  model: 'deepseek-chat',
});

// 创建智能体协调器
const coordinator = new AgentCoordinator(deepseek);
```

### 2. 执行完整工作流

```typescript
const result = await coordinator.executeWorkflow({
  sessionId: 'session_12345',
  userId: 'user_001',
  researchTopic: '基于Transformer的中文文本分类方法研究',
  paperType: PaperType.CONFERENCE_PAPER,
  domain: Domain.COMPUTER_SCIENCE,
});

console.log('需求分析结果:', result.requirements);
console.log('文献检索结果:', result.literature);
console.log('深度研读结果:', result.paperAnalysis);
console.log('生成的Ideas:', result.ideas);
```

### 3. 单独执行某个智能体

```typescript
import { getAgentFactory } from '@/agents/agent-factory';
import { AgentType } from '@/types/session';

// 获取智能体工厂
const factory = getAgentFactory(deepseek);

// 获取需求分析智能体
const requirementsAgent = factory.getAgent(AgentType.REQUIREMENTS_ANALYZER);

// 执行智能体
const { output, metadata } = await requirementsAgent.execute(
  {
    researchTopic: '深度学习在自然语言处理中的应用',
    paperType: PaperType.JOURNAL_PAPER,
  },
  'session_12345'
);

console.log('输出:', output);
console.log('执行时间:', metadata.executionTime, 'ms');
```

## 📝 智能体详细说明

### BaseAgent基类

所有智能体继承自`BaseAgent`,提供统一功能:

```typescript
export abstract class BaseAgent<TInput, TOutput> {
  // 必须实现的属性
  abstract readonly agentType: AgentType;
  abstract readonly dependencies: AgentType[];

  // 必须实现的方法
  protected abstract run(input: TInput, sessionId: string): Promise<TOutput>;

  // 提供的工具方法
  protected async callDeepSeek(messages, options): Promise<string>
  protected parseJSON<T>(jsonString: string): T
  protected async getDependencyOutput<T>(sessionId, agentType): Promise<T>
  protected async checkDependencies(sessionId): Promise<void>
}
```

### 智能体依赖关系

```mermaid
graph TD
    A[RequirementsAnalyzer] --> B[LiteratureRetriever]
    A --> C[PaperReader]
    B --> C
    C --> D[IdeaGenerator]
    D --> E[ExperimentDesigner]
    E --> F[CodeExecutor]
    F --> G[ResultAnalyzer]
    G --> H[PaperWriter]
    H --> I[PaperReviewer]
```

## 🔧 配置说明

### 环境变量

```bash
# DeepSeek API配置
DEEPSEEK_API_KEY=sk-your-api-key-here
DEEPSEEK_MODEL=deepseek-chat

# Redis配置 (用于会话管理和缓存)
REDIS_HOST=localhost
REDIS_PORT=6379

# Qdrant配置 (用于向量检索)
QDRANT_URL=http://localhost:6333

# 文献检索API
SEMANTIC_SCHOLAR_API_KEY=your-key-here  # 可选

# OpenAI API (用于嵌入向量生成)
OPENAI_API_KEY=sk-your-openai-key-here
```

### 智能体配置

```typescript
// agents/config/agent.config.ts
export const AGENT_CONFIG = {
  // 需求分析智能体
  requirementsAnalyzer: {
    temperature: 0.3,
    maxTokens: 2048,
    timeout: 60000,
  },

  // 文献检索智能体
  literatureRetriever: {
    maxPapers: 50,
    sources: ['semantic_scholar', 'pubmed', 'arxiv'],
    cacheEnabled: true,
  },

  // Idea生成智能体
  ideaGenerator: {
    temperature: 0.8,  // 较高温度,鼓励创新
    ideaCount: 10,
    maxTokens: 4096,
  },

  // 论文撰写智能体
  paperWriter: {
    temperature: 0.5,
    maxTokens: 8192,
    sections: [
      'title', 'abstract', 'introduction',
      'related_work', 'methodology', 'experiments',
      'results', 'discussion', 'conclusion', 'references'
    ],
  },
};
```

## 🧪 测试

### 单元测试

```typescript
// __tests__/agents/requirements-analyzer.test.ts
import { RequirementsAnalyzerAgent } from '@/agents/requirements-analyzer.agent';

describe('RequirementsAnalyzerAgent', () => {
  it('should identify domain correctly', async () => {
    const agent = new RequirementsAnalyzerAgent(mockDeepSeek);

    const { output } = await agent.execute({
      researchTopic: '深度学习在图像识别中的应用',
      paperType: PaperType.CONFERENCE_PAPER,
    }, 'test-session');

    expect(output.domain).toBe(Domain.COMPUTER_SCIENCE);
    expect(output.keywords.length).toBeGreaterThanOrEqual(3);
  });
});
```

### 集成测试

```typescript
// __tests__/integration/workflow.test.ts
describe('Agent Workflow Integration', () => {
  it('should complete full workflow', async () => {
    const coordinator = new AgentCoordinator(deepseek);

    const result = await coordinator.executeWorkflow({
      sessionId: 'test-session',
      userId: 'test-user',
      researchTopic: '基于BERT的情感分析',
      paperType: PaperType.JOURNAL_PAPER,
    });

    expect(result.requirements).toBeDefined();
    expect(result.literature.papers.length).toBeGreaterThan(0);
    expect(result.ideas.ideas.length).toBeGreaterThanOrEqual(5);
  });
});
```

## 📊 性能监控

### Token使用统计

```typescript
import { deepseekClient } from '@/lib/deepseek';

// 获取今日token使用情况
const usage = await deepseekClient.getTodayUsage();

console.log('今日统计:');
console.log(`- 输入tokens: ${usage.promptTokens}`);
console.log(`- 输出tokens: ${usage.completionTokens}`);
console.log(`- 总tokens: ${usage.totalTokens}`);
console.log(`- 总成本: $${usage.totalCost.toFixed(4)}`);
```

### 执行时间追踪

智能体执行时会自动记录元数据:

```typescript
const { output, metadata } = await agent.execute(input, sessionId);

console.log(`执行时间: ${metadata.executionTime}ms`);
console.log(`重试次数: ${metadata.retryCount}`);
console.log(`Token使用: ${metadata.tokenUsage?.totalTokens}`);
console.log(`成本: $${metadata.cost}`);
```

## 🛡️ 错误处理

智能体系统内置错误处理机制:

```typescript
try {
  const result = await coordinator.executeWorkflow(input);
} catch (error) {
  if (error.message.includes('Dependency not satisfied')) {
    // 处理依赖错误
    console.error('前置智能体未执行');
  } else if (error.message.includes('DeepSeek调用失败')) {
    // 处理API错误
    console.error('DeepSeek API调用失败,已重试3次');
  } else if (error.message.includes('JSON解析失败')) {
    // 处理解析错误
    console.error('智能体输出格式错误');
  }
}
```

## 🔄 扩展智能体

要添加新的智能体:

1. **创建类型定义** (`src/types/your-agent.ts`)
2. **实现智能体类** (`src/agents/your-agent.agent.ts`)
3. **注册到工厂** (`src/agents/agent-factory.ts`)
4. **更新协调器** (`src/services/agent-coordinator.ts`)

示例:

```typescript
// 1. 定义类型
export interface YourAgentInput {
  // ...
}

export interface YourAgentOutput {
  // ...
}

// 2. 实现智能体
export class YourAgent extends BaseAgent<YourAgentInput, YourAgentOutput> {
  readonly agentType = AgentType.YOUR_AGENT;
  readonly dependencies = [/* 依赖的智能体 */];

  protected async run(input, sessionId): Promise<YourAgentOutput> {
    // 实现逻辑
  }
}

// 3. 注册到工厂
this.agents.set(AgentType.YOUR_AGENT, new YourAgent(this.deepseek));
```

## 📚 参考资料

- [DeepSeek API文档](https://platform.deepseek.com/api-docs/)
- [Semantic Scholar API文档](https://www.semanticscholar.org/product/api)
- [PubMed E-utilities文档](https://www.ncbi.nlm.nih.gov/books/NBK25501/)
- [arXiv API文档](https://info.arxiv.org/help/api/index.html)
- [智能体开发文档](../开发文档/06-智能体开发文档-Part1.md)
