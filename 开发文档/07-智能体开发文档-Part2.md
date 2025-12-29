# AI科学家多智能体助手 - 智能体开发文档 Part 2

> **文档版本**: v1.0.0
> **创建日期**: 2025-12-27
> **适用范围**: MVP v0.1 - v2.0
> **涵盖智能体**: Idea Generator, Experiment Designer, Code Executor
> **技术栈**: TypeScript + DeepSeek Chat + Docker + Python Sandbox
> **文档目标**: 提供中间3个智能体的完整实现方案

---

## 📚 目录

1. [Idea生成智能体](#1-idea生成智能体)
2. [实验设计智能体](#2-实验设计智能体)
3. [代码执行智能体](#3-代码执行智能体)
4. [测试与验证](#4-测试与验证)

---

## 1. Idea生成智能体

### 1.1 功能职责

Idea生成智能体负责创新性研究方向的生成:

1. **研究空白分析**: 基于文献研读结果,分析研究空白
2. **Idea生成**: 生成5-10个创新性研究方向
3. **可行性评估**: 评估每个Idea的新颖性和可行性
4. **实验方案建议**: 为每个Idea提供初步的实验思路

### 1.2 输入输出定义

```typescript
// types/idea-generator.ts
export interface IdeaGeneratorInput {
  literatureSummary: string;      // 文献综述
  researchGaps: string[];         // 研究空白列表
  structuredPapers: Array<{       // 结构化论文
    title: string;
    summary: string;
    methodology: string;
    contributions: string[];
    limitations: string[];
  }>;
  domain: Domain;                 // 学科领域
  researchTopic: string;          // 原始研究主题
  ideaCount?: number;             // Idea数量 (默认10)
}

export interface Idea {
  ideaId: string;                 // Idea唯一ID
  title: string;                  // Idea标题
  description: string;            // 详细描述
  noveltyStrategy: 'novel' | 'extension' | 'integration' | 'optimization';
  noveltyScore: number;           // 新颖性评分 (0-1)
  feasibilityScore: number;       // 可行性评分 (0-1)
  supportingEvidence: string[];   // 支持证据 (相关论文标题)
  experimentalApproach: string;   // 实验方案概述
  estimatedTime: number;          // 预计时间 (天)
  risks: string[];                // 潜在风险
}

export interface IdeaGeneratorOutput {
  ideas: Idea[];                  // 生成的Idea列表
  selectedIdea?: Idea;            // 用户选择的Idea (人机交互后)
}
```

### 1.3 Prompt模板

```typescript
// prompts/idea-generation.prompt.ts
import { Domain } from '@/types/agent';

export function buildIdeaGenerationPrompt(
  literatureSummary: string,
  researchGaps: string[],
  domain: Domain,
  researchTopic: string,
  ideaCount: number
): string {
  const domainContext = {
    computer_science: '计算机科学领域,注重算法创新、系统设计和工程实现',
    geo_science: '地球科学领域,注重观测数据分析、模型构建和预测验证',
    biomedical: '生物医学领域,注重实验设计、统计分析和临床应用',
    physics: '物理学领域,注重理论推导、实验验证和现象解释',
    chemistry: '化学领域,注重合成方法、性能表征和机理研究',
    materials_science: '材料科学领域,注重材料设计、制备工艺和性能优化',
  };

  return `# 研究Idea生成任务

你是一个富有创造力的科研Idea生成专家,请基于以下文献分析结果生成创新性研究方向。

## 研究背景

**原始研究主题**: ${researchTopic}

**学科领域**: ${domain} (${domainContext[domain]})

**文献综述**:
${literatureSummary}

**识别的研究空白** (${researchGaps.length}个):
${researchGaps.map((gap, i) => `${i + 1}. ${gap}`).join('\n')}

## 任务要求

请生成**${ideaCount}个**创新性研究Idea,每个Idea必须:

### 1. 基本信息

- **title**: 简洁的标题 (10-20字)
- **description**: 详细描述 (200-400字),包括:
  - 要解决的具体问题
  - 创新点在哪里
  - 如何解决该问题
  - 预期的贡献

### 2. 创新策略 (noveltyStrategy)

从以下4种策略中选择最合适的一种:

- **novel**: 全新方法或理论,之前从未被研究过
- **extension**: 对现有方法的改进和扩展
- **integration**: 整合多种现有方法,产生新的效果
- **optimization**: 优化现有方法的性能或效率

### 3. 评分指标

- **noveltyScore** (0-1): 新颖性评分
  - 1.0: 完全创新,开辟新方向
  - 0.7-0.9: 显著创新,有重要改进
  - 0.4-0.6: 一定创新,有一定改进
  - 0.1-0.3: 创新较少,主要是应用

- **feasibilityScore** (0-1): 可行性评分
  - 1.0: 极易实现,资源需求低
  - 0.7-0.9: 较易实现,资源需求适中
  - 0.4-0.6: 中等难度,需要一定资源
  - 0.1-0.3: 实现困难,资源需求高

### 4. 支持证据 (supportingEvidence)

列出2-4篇相关论文的标题,说明为什么这些论文支持该Idea的可行性。

### 5. 实验方案概述 (experimentalApproach)

用150-300字描述初步的实验方案,包括:
- 使用的方法或算法
- 需要的数据集
- 评估指标
- 预期结果

### 6. 时间和风险

- **estimatedTime**: 预计完成时间 (天数)
- **risks**: 列出2-4个潜在风险

## 创新性要求

确保生成的Idea具有多样性:
- 至少2个Idea使用不同的创新策略
- 新颖性和可行性评分分布均匀
- 覆盖不同的研究角度和方法

## 输出格式

请以JSON数组格式返回${ideaCount}个Idea:

\`\`\`json
[
  {
    "ideaId": "idea_1",
    "title": "基于自注意力机制的多模态文本分类",
    "description": "针对现有文本分类方法忽略模态间交互的问题...",
    "noveltyStrategy": "integration",
    "noveltyScore": 0.8,
    "feasibilityScore": 0.75,
    "supportingEvidence": [
      "Attention Is All You Need (Transformer架构)",
      "BERT: Pre-training of Deep Bidirectional Transformers"
    ],
    "experimentalApproach": "采用Transformer架构,设计多头注意力机制...",
    "estimatedTime": 60,
    "risks": [
      "多模态数据融合可能导致过拟合",
      "计算资源需求较大"
    ]
  },
  ...
]
\`\`\`

现在请开始生成${ideaCount}个创新性研究Idea。`;
}
```

### 1.4 智能体实现

```typescript
// agents/idea-generator.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  IdeaGeneratorInput,
  IdeaGeneratorOutput,
  Idea,
} from '@/types/idea-generator';
import { buildIdeaGenerationPrompt } from '@/prompts/idea-generation.prompt';
import { v4 as uuidv4 } from 'uuid';

export class IdeaGeneratorAgent extends BaseAgent<
  IdeaGeneratorInput,
  IdeaGeneratorOutput
> {
  readonly agentType = AgentType.IDEA_GENERATOR;
  readonly dependencies = [AgentType.PAPER_READER];

  protected async run(
    input: IdeaGeneratorInput,
    sessionId: string
  ): Promise<IdeaGeneratorOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    const ideaCount = input.ideaCount || 10;

    await this.logger.info(
      sessionId,
      this.agentType,
      `开始生成${ideaCount}个研究Idea`
    );

    // 2. 构建Prompt
    const prompt = buildIdeaGenerationPrompt(
      input.literatureSummary,
      input.researchGaps,
      input.domain,
      input.researchTopic,
      ideaCount
    );

    // 3. 调用DeepSeek (使用较高温度鼓励创新)
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个富有创造力的科研Idea生成专家,擅长从文献分析中发现创新机会并提出可行的研究方案。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.8, // 较高温度鼓励创新
        maxTokens: 8192,
        sessionId,
      }
    );

    // 4. 解析结果
    const ideas = this.parseJSON<Idea[]>(response);

    // 5. 为每个Idea生成唯一ID
    const ideasWithIds = ideas.map((idea, index) => ({
      ...idea,
      ideaId: idea.ideaId || `idea_${uuidv4()}`,
    }));

    // 6. 验证和排序
    this.validateIdeas(ideasWithIds);
    const sortedIdeas = this.sortIdeasByQuality(ideasWithIds);

    await this.logger.info(
      sessionId,
      this.agentType,
      `成功生成${sortedIdeas.length}个研究Idea`
    );

    return {
      ideas: sortedIdeas,
    };
  }

  private validateIdeas(ideas: Idea[]): void {
    for (const idea of ideas) {
      if (!idea.title || idea.title.length < 5) {
        throw new Error(`Idea标题过短: ${idea.title}`);
      }

      if (!idea.description || idea.description.length < 100) {
        throw new Error(`Idea描述过短: ${idea.ideaId}`);
      }

      if (idea.noveltyScore < 0 || idea.noveltyScore > 1) {
        throw new Error(`新颖性评分超出范围: ${idea.noveltyScore}`);
      }

      if (idea.feasibilityScore < 0 || idea.feasibilityScore > 1) {
        throw new Error(`可行性评分超出范围: ${idea.feasibilityScore}`);
      }

      if (!idea.experimentalApproach || idea.experimentalApproach.length < 50) {
        throw new Error(`实验方案描述过短: ${idea.ideaId}`);
      }
    }
  }

  private sortIdeasByQuality(ideas: Idea[]): Idea[] {
    // 综合评分 = 新颖性 * 0.6 + 可行性 * 0.4
    return ideas.sort((a, b) => {
      const scoreA = a.noveltyScore * 0.6 + a.feasibilityScore * 0.4;
      const scoreB = b.noveltyScore * 0.6 + b.feasibilityScore * 0.4;
      return scoreB - scoreA;
    });
  }

  protected async validateInput(input: IdeaGeneratorInput): Promise<void> {
    if (!input.literatureSummary || input.literatureSummary.length < 100) {
      throw new Error('文献综述过短');
    }

    if (!input.researchGaps || input.researchGaps.length === 0) {
      throw new Error('没有识别到研究空白');
    }

    if (!input.structuredPapers || input.structuredPapers.length === 0) {
      throw new Error('没有结构化论文数据');
    }
  }
}
```

---

## 2. 实验设计智能体

### 2.1 功能职责

实验设计智能体负责将选定的Idea转化为可执行的实验方案:

1. **研究假设**: 明确研究假设
2. **方法论设计**: 详细的技术路线和算法设计
3. **数据集选择**: 选择合适的数据集和预处理方法
4. **模型架构**: 设计模型架构和超参数
5. **评估指标**: 定义评估指标和baseline
6. **实验计划**: 制定详细的实验步骤和时间线

### 2.2 输入输出定义

```typescript
// types/experiment-designer.ts
import { Idea } from './idea-generator';

export interface ExperimentDesignerInput {
  selectedIdea: Idea;                  // 用户选择的Idea
  structuredPapers: Array<{            // 相关论文
    title: string;
    methodology: string;
  }>;
  domain: Domain;                      // 学科领域
}

export interface Dataset {
  name: string;                        // 数据集名称
  source: string;                      // 数据来源
  size: number;                        // 数据量
  description: string;                 // 数据集描述
  preprocessing: string[];             // 预处理步骤
}

export interface Model {
  architecture: string;                // 模型架构
  hyperparameters: Record<string, any>;  // 超参数
  trainingStrategy: string;            // 训练策略
}

export interface ExperimentPlan {
  researchHypothesis: string;          // 研究假设
  methodology: string;                 // 方法论描述
  datasets: Dataset[];                 // 使用的数据集
  model: Model;                        // 模型设计
  evaluationMetrics: string[];         // 评估指标
  baseline: string[];                  // Baseline方法
  expectedResults: string;             // 预期结果
  timeline: Array<{                    // 时间线
    phase: string;
    duration: number;                  // 天数
  }>;
}

export interface ExperimentDesignerOutput {
  experimentPlan: ExperimentPlan;
  code: string;                        // 初步代码框架
}
```

### 2.3 Prompt模板

```typescript
// prompts/experiment-design.prompt.ts
import { Idea } from '@/types/idea-generator';
import { Domain } from '@/types/agent';

export function buildExperimentDesignPrompt(
  selectedIdea: Idea,
  structuredPapers: any[],
  domain: Domain
): string {
  const relatedPapers = structuredPapers
    .slice(0, 10)
    .map(p => `- ${p.title}: ${p.methodology}`)
    .join('\n');

  return `# 实验设计任务

你是一个专业的实验设计专家,请为以下研究Idea设计详细的实验方案。

## 选定的研究Idea

**标题**: ${selectedIdea.title}

**描述**: ${selectedIdea.description}

**创新策略**: ${selectedIdea.noveltyStrategy}

**初步实验思路**: ${selectedIdea.experimentalApproach}

## 相关论文的方法论

${relatedPapers}

## 学科领域

${domain}

## 任务要求

请设计一个完整且详细的实验方案,包括以下部分:

### 1. 研究假设 (researchHypothesis)

明确陈述要验证的研究假设,格式为:
"通过[方法],可以在[任务]上实现[改进],因为[理论依据]。"

### 2. 方法论 (methodology)

详细描述技术路线 (300-500字),包括:
- 总体框架
- 核心算法或模型
- 关键创新点
- 实现步骤

### 3. 数据集 (datasets)

选择2-3个合适的数据集,每个包括:
- **name**: 数据集名称
- **source**: 数据来源 (URL或论文)
- **size**: 数据规模 (样本数量)
- **description**: 数据集描述
- **preprocessing**: 预处理步骤列表

### 4. 模型设计 (model)

- **architecture**: 模型架构描述
- **hyperparameters**: 关键超参数及推荐值
  \`\`\`json
  {
    "learning_rate": 0.001,
    "batch_size": 32,
    "epochs": 100,
    ...
  }
  \`\`\`
- **trainingStrategy**: 训练策略 (优化器、学习率调度等)

### 5. 评估指标 (evaluationMetrics)

列出3-5个评估指标,如:
- Accuracy, Precision, Recall, F1-Score
- AUC, RMSE, MAE
- 领域特定指标

### 6. Baseline方法 (baseline)

列出2-4个对比的Baseline方法,包括:
- 经典方法
- 近期SOTA方法

### 7. 预期结果 (expectedResults)

描述预期的实验结果,包括:
- 相比Baseline的改进程度
- 在不同数据集上的表现
- 可能的发现

### 8. 时间线 (timeline)

分解为5-7个阶段,每个阶段包括:
- **phase**: 阶段名称
- **duration**: 持续时间 (天数)

示例:
\`\`\`json
[
  { "phase": "数据准备与预处理", "duration": 7 },
  { "phase": "模型实现与调试", "duration": 14 },
  { "phase": "模型训练", "duration": 10 },
  { "phase": "结果分析与可视化", "duration": 5 }
]
\`\`\`

## 输出格式

请以JSON格式返回实验方案:

\`\`\`json
{
  "researchHypothesis": "通过引入多头自注意力机制...",
  "methodology": "本研究提出一种基于Transformer的...",
  "datasets": [
    {
      "name": "IMDB Movie Reviews",
      "source": "https://ai.stanford.edu/~amaas/data/sentiment/",
      "size": 50000,
      "description": "电影评论情感分类数据集",
      "preprocessing": [
        "文本清洗和分词",
        "构建词表 (vocab_size=30000)",
        "序列填充/截断至最大长度512"
      ]
    }
  ],
  "model": {
    "architecture": "基于BERT的多头注意力分类模型...",
    "hyperparameters": {
      "learning_rate": 2e-5,
      "batch_size": 16,
      "epochs": 10,
      "max_seq_length": 512,
      "num_attention_heads": 12,
      "hidden_size": 768,
      "dropout": 0.1
    },
    "trainingStrategy": "使用AdamW优化器,线性学习率衰减..."
  },
  "evaluationMetrics": [
    "Accuracy",
    "Precision",
    "Recall",
    "F1-Score",
    "AUC-ROC"
  ],
  "baseline": [
    "TextCNN",
    "BiLSTM",
    "BERT-base"
  ],
  "expectedResults": "预期在IMDB数据集上达到94%的准确率...",
  "timeline": [
    { "phase": "数据准备", "duration": 7 },
    { "phase": "模型实现", "duration": 14 },
    { "phase": "模型训练", "duration": 10 },
    { "phase": "结果分析", "duration": 5 }
  ]
}
\`\`\`

现在请开始设计详细的实验方案。`;
}
```

### 2.4 智能体实现

```typescript
// agents/experiment-designer.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  ExperimentDesignerInput,
  ExperimentDesignerOutput,
  ExperimentPlan,
} from '@/types/experiment-designer';
import { buildExperimentDesignPrompt } from '@/prompts/experiment-design.prompt';

export class ExperimentDesignerAgent extends BaseAgent<
  ExperimentDesignerInput,
  ExperimentDesignerOutput
> {
  readonly agentType = AgentType.EXPERIMENT_DESIGNER;
  readonly dependencies = [AgentType.IDEA_GENERATOR];

  protected async run(
    input: ExperimentDesignerInput,
    sessionId: string
  ): Promise<ExperimentDesignerOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    await this.logger.info(
      sessionId,
      this.agentType,
      `开始设计实验方案: ${input.selectedIdea.title}`
    );

    // 2. 构建Prompt
    const prompt = buildExperimentDesignPrompt(
      input.selectedIdea,
      input.structuredPapers,
      input.domain
    );

    // 3. 调用DeepSeek
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的实验设计专家,擅长将研究Idea转化为可执行的实验方案,包括数据集选择、模型设计和评估策略。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.5, // 中等温度,平衡创造性和准确性
        maxTokens: 4096,
        sessionId,
      }
    );

    // 4. 解析结果
    const experimentPlan = this.parseJSON<ExperimentPlan>(response);

    // 5. 验证实验方案
    this.validateExperimentPlan(experimentPlan);

    // 6. 生成初步代码框架
    const code = await this.generateCodeFramework(
      experimentPlan,
      input.selectedIdea,
      sessionId
    );

    await this.logger.info(
      sessionId,
      this.agentType,
      `实验方案设计完成,包含${experimentPlan.datasets.length}个数据集`
    );

    return {
      experimentPlan,
      code,
    };
  }

  private validateExperimentPlan(plan: ExperimentPlan): void {
    if (!plan.researchHypothesis || plan.researchHypothesis.length < 20) {
      throw new Error('研究假设过短');
    }

    if (!plan.methodology || plan.methodology.length < 100) {
      throw new Error('方法论描述过短');
    }

    if (!plan.datasets || plan.datasets.length === 0) {
      throw new Error('至少需要1个数据集');
    }

    if (!plan.evaluationMetrics || plan.evaluationMetrics.length < 2) {
      throw new Error('至少需要2个评估指标');
    }

    if (!plan.baseline || plan.baseline.length === 0) {
      throw new Error('至少需要1个Baseline方法');
    }

    if (!plan.timeline || plan.timeline.length < 3) {
      throw new Error('时间线至少需要3个阶段');
    }
  }

  private async generateCodeFramework(
    plan: ExperimentPlan,
    idea: any,
    sessionId: string
  ): Promise<string> {
    await this.logger.info(sessionId, this.agentType, '生成代码框架中...');

    const prompt = `# 代码框架生成

基于以下实验方案,生成一个完整的Python代码框架:

**研究假设**: ${plan.researchHypothesis}

**模型架构**: ${plan.model.architecture}

**数据集**: ${plan.datasets.map(d => d.name).join(', ')}

**评估指标**: ${plan.evaluationMetrics.join(', ')}

请生成一个完整的Python脚本,包括:
1. 导入必要的库
2. 数据加载和预处理
3. 模型定义
4. 训练循环
5. 评估函数
6. 主函数

代码应该:
- 使用PyTorch作为深度学习框架
- 包含详细的注释
- 定义清晰的函数结构
- 可以直接运行 (假设数据已下载)

请直接返回Python代码,不要包含其他说明文字。`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的Python开发专家,擅长编写清晰、可维护的深度学习代码。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3,
        maxTokens: 4096,
        sessionId,
      }
    );

    // 提取代码块
    const codeMatch = response.match(/```python\n([\s\S]*?)\n```/);
    return codeMatch ? codeMatch[1] : response;
  }

  protected async validateInput(input: ExperimentDesignerInput): Promise<void> {
    if (!input.selectedIdea) {
      throw new Error('未选择Idea');
    }

    if (!input.structuredPapers || input.structuredPapers.length === 0) {
      throw new Error('没有结构化论文数据');
    }
  }
}
```

---

## 3. 代码执行智能体

### 3.1 功能职责

代码执行智能体负责在安全的沙箱环境中执行AI生成的代码:

1. **代码验证**: 验证代码语法和安全性
2. **Docker沙箱**: 在隔离的Docker容器中执行
3. **资源限制**: CPU、内存、网络限制
4. **结果收集**: 收集输出、日志、图表、模型
5. **错误处理**: 捕获异常并提供修复建议

### 3.2 输入输出定义

```typescript
// types/code-executor.ts
import { ExperimentPlan } from './experiment-designer';

export interface CodeExecutorInput {
  experimentPlan: ExperimentPlan;       // 实验方案
  code: string;                         // 待执行的代码
  timeout?: number;                     // 超时时间 (秒,默认300)
  maxRetries?: number;                  // 最大重试次数 (默认3)
}

export interface ExecutionResult {
  stdout: string;                       // 标准输出
  stderr: string;                       // 标准错误
  exitCode: number;                     // 退出码
  executionTime: number;                // 执行时间 (ms)
  metrics: Record<string, number>;      // 评估指标
  plots: Array<{                        // 生成的图表
    name: string;
    path: string;
    description: string;
  }>;
  models: Array<{                       // 保存的模型
    name: string;
    path: string;
    metrics: Record<string, number>;
  }>;
}

export interface CodeExecutorOutput {
  executionResults: ExecutionResult;
  retryCount: number;
  success: boolean;
  errorAnalysis?: string;               // 错误分析 (如果失败)
  suggestedFix?: string;                // 建议修复 (如果失败)
}
```

### 3.3 Docker沙箱实现

```typescript
// lib/docker-executor.ts
import Docker from 'dockerode';
import { Readable } from 'stream';
import fs from 'fs/promises';
import path from 'path';

export interface DockerExecutionOptions {
  image: string;                        // Docker镜像
  timeout: number;                      // 超时时间 (秒)
  memory: string;                       // 内存限制
  cpus: string;                         // CPU限制
  networkMode: string;                  // 网络模式
}

export class DockerCodeExecutor {
  private docker: Docker;
  private readonly workspaceRoot: string;

  constructor(workspaceRoot: string = '/tmp/ai-scientist') {
    this.docker = new Docker();
    this.workspaceRoot = workspaceRoot;
  }

  async executeCode(
    sessionId: string,
    code: string,
    options: Partial<DockerExecutionOptions> = {}
  ): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
    executionTime: number;
  }> {
    const startTime = Date.now();

    // 1. 创建工作目录
    const workDir = path.join(this.workspaceRoot, sessionId);
    await fs.mkdir(workDir, { recursive: true });

    // 2. 写入代码文件
    const codeFilePath = path.join(workDir, 'experiment.py');
    await fs.writeFile(codeFilePath, code, 'utf-8');

    // 3. 创建容器配置
    const containerConfig = {
      Image: options.image || 'python:3.11-slim',
      Cmd: ['python', '/workspace/experiment.py'],
      WorkingDir: '/workspace',
      HostConfig: {
        Binds: [`${workDir}:/workspace`],
        Memory: this.parseMemory(options.memory || '2g'),
        NanoCpus: this.parseCPUs(options.cpus || '2'),
        NetworkMode: options.networkMode || 'none', // 默认禁用网络
        AutoRemove: true,
      },
      AttachStdout: true,
      AttachStderr: true,
    };

    try {
      // 4. 创建并启动容器
      const container = await this.docker.createContainer(containerConfig);
      await container.start();

      // 5. 收集输出
      const stream = await container.logs({
        follow: true,
        stdout: true,
        stderr: true,
      });

      let stdout = '';
      let stderr = '';

      // 解析Docker日志流
      stream.on('data', (chunk: Buffer) => {
        const header = chunk.slice(0, 8);
        const payload = chunk.slice(8);
        const streamType = header[0];

        if (streamType === 1) {
          // stdout
          stdout += payload.toString('utf-8');
        } else if (streamType === 2) {
          // stderr
          stderr += payload.toString('utf-8');
        }
      });

      // 6. 等待容器完成 (带超时)
      const timeout = (options.timeout || 300) * 1000;
      const containerResult = await Promise.race([
        container.wait(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Execution timeout')), timeout)
        ),
      ]);

      const executionTime = Date.now() - startTime;

      // 7. 清理
      await fs.rm(workDir, { recursive: true, force: true });

      return {
        stdout,
        stderr,
        exitCode: (containerResult as any).StatusCode,
        executionTime,
      };
    } catch (error) {
      // 清理
      await fs.rm(workDir, { recursive: true, force: true });

      if (error.message === 'Execution timeout') {
        return {
          stdout: '',
          stderr: 'Execution timeout exceeded',
          exitCode: -1,
          executionTime: Date.now() - startTime,
        };
      }

      throw error;
    }
  }

  private parseMemory(mem: string): number {
    const units: Record<string, number> = {
      b: 1,
      k: 1024,
      m: 1024 ** 2,
      g: 1024 ** 3,
    };

    const match = mem.toLowerCase().match(/^(\d+)([bkmg])$/);
    if (!match) {
      throw new Error(`Invalid memory format: ${mem}`);
    }

    return parseInt(match[1]) * units[match[2]];
  }

  private parseCPUs(cpus: string): number {
    // Docker NanoCpus: 1 CPU = 1e9 NanoCpus
    return parseFloat(cpus) * 1e9;
  }
}
```

### 3.4 智能体实现

```typescript
// agents/code-executor.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  CodeExecutorInput,
  CodeExecutorOutput,
  ExecutionResult,
} from '@/types/code-executor';
import { DockerCodeExecutor } from '@/lib/docker-executor';

export class CodeExecutorAgent extends BaseAgent<
  CodeExecutorInput,
  CodeExecutorOutput
> {
  readonly agentType = AgentType.CODE_EXECUTOR;
  readonly dependencies = [AgentType.EXPERIMENT_DESIGNER];

  private dockerExecutor: DockerCodeExecutor;

  constructor(deepseek: any, logger: any, outputManager: any) {
    super(deepseek, logger, outputManager);
    this.dockerExecutor = new DockerCodeExecutor();
  }

  protected async run(
    input: CodeExecutorInput,
    sessionId: string
  ): Promise<CodeExecutorOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    const maxRetries = input.maxRetries || 3;
    const timeout = input.timeout || 300;

    await this.logger.info(
      sessionId,
      this.agentType,
      `开始执行代码,最大重试次数: ${maxRetries}`
    );

    // 2. 代码静态检查
    const codeIssues = await this.staticCodeCheck(input.code, sessionId);
    if (codeIssues.length > 0) {
      await this.logger.warn(
        sessionId,
        this.agentType,
        `代码检查发现${codeIssues.length}个问题: ${codeIssues.join(', ')}`
      );
    }

    // 3. 尝试执行 (带重试)
    let lastError: string | null = null;
    let executionResult: any = null;
    let retryCount = 0;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      retryCount = attempt - 1;

      try {
        await this.logger.info(
          sessionId,
          this.agentType,
          `执行尝试 ${attempt}/${maxRetries}`
        );

        // 执行代码
        const result = await this.dockerExecutor.executeCode(
          sessionId,
          input.code,
          {
            timeout,
            memory: '4g',
            cpus: '2',
            networkMode: 'bridge', // 允许网络访问(下载数据集)
          }
        );

        if (result.exitCode === 0) {
          // 执行成功
          executionResult = await this.parseExecutionResult(
            result,
            input.experimentPlan,
            sessionId
          );

          await this.logger.info(
            sessionId,
            this.agentType,
            `代码执行成功,耗时: ${result.executionTime}ms`
          );

          return {
            executionResults: executionResult,
            retryCount,
            success: true,
          };
        } else {
          // 执行失败
          lastError = result.stderr || 'Unknown error';

          await this.logger.error(
            sessionId,
            this.agentType,
            `执行失败 (退出码 ${result.exitCode}): ${lastError}`
          );

          // 如果未达到最大重试次数,尝试修复代码
          if (attempt < maxRetries) {
            const fixedCode = await this.attemptCodeFix(
              input.code,
              lastError,
              sessionId
            );

            if (fixedCode !== input.code) {
              await this.logger.info(
                sessionId,
                this.agentType,
                '已生成修复代码,将在下次尝试中使用'
              );
              input.code = fixedCode;
            }
          }
        }
      } catch (error) {
        lastError = (error as Error).message;

        await this.logger.error(
          sessionId,
          this.agentType,
          `执行异常: ${lastError}`
        );
      }
    }

    // 所有重试都失败
    const errorAnalysis = await this.analyzeError(lastError!, sessionId);
    const suggestedFix = await this.generateFixSuggestion(
      input.code,
      lastError!,
      sessionId
    );

    return {
      executionResults: {
        stdout: '',
        stderr: lastError!,
        exitCode: -1,
        executionTime: 0,
        metrics: {},
        plots: [],
        models: [],
      },
      retryCount: maxRetries,
      success: false,
      errorAnalysis,
      suggestedFix,
    };
  }

  private async staticCodeCheck(code: string, sessionId: string): Promise<string[]> {
    const issues: string[] = [];

    // 简单的静态检查
    if (code.includes('rm -rf') || code.includes('os.remove')) {
      issues.push('可能包含危险的文件删除操作');
    }

    if (code.includes('eval(') || code.includes('exec(')) {
      issues.push('包含动态代码执行,存在安全风险');
    }

    if (!code.includes('import')) {
      issues.push('没有导入任何库');
    }

    return issues;
  }

  private async parseExecutionResult(
    result: any,
    experimentPlan: any,
    sessionId: string
  ): Promise<ExecutionResult> {
    // 从stdout解析评估指标
    const metrics: Record<string, number> = {};

    // 简单的正则匹配 (实际应该更复杂)
    const metricPatterns = [
      /Accuracy:\s*([\d.]+)/i,
      /Precision:\s*([\d.]+)/i,
      /Recall:\s*([\d.]+)/i,
      /F1-Score:\s*([\d.]+)/i,
    ];

    for (const pattern of metricPatterns) {
      const match = result.stdout.match(pattern);
      if (match) {
        const metricName = pattern.source.split(':')[0].replace(/\\/g, '');
        metrics[metricName] = parseFloat(match[1]);
      }
    }

    return {
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
      executionTime: result.executionTime,
      metrics,
      plots: [], // 需要实现图表识别
      models: [], // 需要实现模型文件识别
    };
  }

  private async attemptCodeFix(
    code: string,
    error: string,
    sessionId: string
  ): Promise<string> {
    await this.logger.info(sessionId, this.agentType, '尝试自动修复代码...');

    const prompt = `# 代码修复任务

以下Python代码执行时出现错误,请分析错误并修复代码。

## 原始代码

\`\`\`python
${code}
\`\`\`

## 错误信息

\`\`\`
${error}
\`\`\`

## 任务要求

请:
1. 分析错误原因
2. 修复代码中的问题
3. 返回修复后的完整代码

注意:
- 保持代码的主要逻辑不变
- 只修复导致错误的部分
- 代码应该可以直接运行

请直接返回修复后的Python代码,不要包含其他说明。`;

    try {
      const response = await this.callDeepSeek(
        [
          {
            role: 'system',
            content: '你是一个Python调试专家,擅长分析错误信息并修复代码问题。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        {
          temperature: 0.2,
          maxTokens: 4096,
          sessionId,
        }
      );

      // 提取代码
      const codeMatch = response.match(/```python\n([\s\S]*?)\n```/);
      return codeMatch ? codeMatch[1] : code;
    } catch (error) {
      await this.logger.error(
        sessionId,
        this.agentType,
        `代码修复失败: ${error.message}`
      );
      return code;
    }
  }

  private async analyzeError(error: string, sessionId: string): Promise<string> {
    const prompt = `请分析以下Python错误信息,用中文简洁说明错误原因 (50-100字):

\`\`\`
${error}
\`\`\``;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个Python错误分析专家。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.2,
        maxTokens: 256,
        sessionId,
      }
    );

    return response.trim();
  }

  private async generateFixSuggestion(
    code: string,
    error: string,
    sessionId: string
  ): Promise<string> {
    const prompt = `基于错误信息,提供修复建议 (100-200字):

错误: ${error}

请提供:
1. 可能的原因
2. 具体修复步骤
3. 需要注意的事项`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个Python调试专家。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3,
        maxTokens: 512,
        sessionId,
      }
    );

    return response.trim();
  }

  protected async validateInput(input: CodeExecutorInput): Promise<void> {
    if (!input.code || input.code.trim().length === 0) {
      throw new Error('代码不能为空');
    }

    if (!input.experimentPlan) {
      throw new Error('实验方案是必填项');
    }
  }
}
```

---

## 4. 测试与验证

### 4.1 Idea生成智能体测试

```typescript
// __tests__/agents/idea-generator.test.ts
import { IdeaGeneratorAgent } from '@/agents/idea-generator.agent';

describe('IdeaGeneratorAgent', () => {
  it('should generate creative research ideas', async () => {
    const agent = new IdeaGeneratorAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        literatureSummary: '深度学习在文本分类领域取得显著进展...',
        researchGaps: [
          '缺乏对多模态文本的研究',
          '少样本学习场景下的性能不足',
        ],
        structuredPapers: mockPapers,
        domain: 'computer_science',
        researchTopic: '文本分类',
        ideaCount: 5,
      },
      'test-session'
    );

    expect(result.output.ideas).toHaveLength(5);
    expect(result.output.ideas[0].noveltyScore).toBeGreaterThan(0);
    expect(result.output.ideas[0].feasibilityScore).toBeGreaterThan(0);
  });
});
```

### 4.2 实验设计智能体测试

```typescript
// __tests__/agents/experiment-designer.test.ts
import { ExperimentDesignerAgent } from '@/agents/experiment-designer.agent';

describe('ExperimentDesignerAgent', () => {
  it('should design complete experiment plan', async () => {
    const agent = new ExperimentDesignerAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        selectedIdea: mockIdea,
        structuredPapers: mockPapers,
        domain: 'computer_science',
      },
      'test-session'
    );

    expect(result.output.experimentPlan.researchHypothesis).toBeDefined();
    expect(result.output.experimentPlan.datasets.length).toBeGreaterThan(0);
    expect(result.output.code).toContain('import torch');
  });
});
```

### 4.3 代码执行智能体测试

```typescript
// __tests__/agents/code-executor.test.ts
import { CodeExecutorAgent } from '@/agents/code-executor.agent';

describe('CodeExecutorAgent', () => {
  it('should execute simple Python code', async () => {
    const agent = new CodeExecutorAgent(deepseek, logger, outputManager);

    const simpleCode = `
print("Hello World")
print("Accuracy: 0.95")
`;

    const result = await agent.execute(
      {
        experimentPlan: mockPlan,
        code: simpleCode,
        timeout: 60,
      },
      'test-session'
    );

    expect(result.output.success).toBe(true);
    expect(result.output.executionResults.exitCode).toBe(0);
    expect(result.output.executionResults.stdout).toContain('Hello World');
  }, 120000);

  it('should retry on failure', async () => {
    const agent = new CodeExecutorAgent(deepseek, logger, outputManager);

    const buggyCode = `
import os
os.remove('/nonexistent')  # Will fail
`;

    const result = await agent.execute(
      {
        experimentPlan: mockPlan,
        code: buggyCode,
        maxRetries: 2,
      },
      'test-session'
    );

    expect(result.output.success).toBe(false);
    expect(result.output.retryCount).toBe(2);
    expect(result.output.errorAnalysis).toBeDefined();
  }, 180000);
});
```

---

## 总结

本文档提供了中间3个智能体的完整实现方案:

1. ✅ **Idea生成智能体**: 创新性研究方向生成,新颖性和可行性评估
2. ✅ **实验设计智能体**: 完整实验方案设计,代码框架生成
3. ✅ **代码执行智能体**: Docker沙箱执行,自动错误修复

**核心特性**:

- 💡 **创新性**: 高温度DeepSeek调用鼓励创新思维
- 🔬 **完整性**: 从假设到代码到执行的完整闭环
- 🛡️ **安全性**: Docker隔离,资源限制,网络控制
- 🔄 **自我修复**: 错误分析和自动代码修复
- 📊 **可追溯**: 详细的执行日志和元数据

**下一步**:
- 📖 阅读 [08-智能体开发文档-Part3.md](./08-智能体开发文档-Part3.md) 实现最后3个智能体

---

**文档版本**: v1.0.0
**最后更新**: 2025-12-27
**维护者**: AI科学家助手开发团队
