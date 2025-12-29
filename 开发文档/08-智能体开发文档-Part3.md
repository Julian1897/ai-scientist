# AI科学家多智能体助手 - 智能体开发文档 Part 3

> **文档版本**: v1.0.0
> **创建日期**: 2025-12-27
> **适用范围**: MVP v0.1 - v2.0
> **涵盖智能体**: Result Analyzer, Paper Writer, Paper Reviewer
> **技术栈**: TypeScript + DeepSeek Chat + LaTeX + Markdown
> **文档目标**: 提供最后3个智能体的完整实现方案

---

## 📚 目录

1. [结果分析智能体](#1-结果分析智能体)
2. [论文撰写智能体](#2-论文撰写智能体)
3. [论文评审智能体](#3-论文评审智能体)
4. [测试与验证](#4-测试与验证)

---

## 1. 结果分析智能体

### 1.1 功能职责

结果分析智能体负责深度分析实验结果:

1. **结果解析**: 从代码执行输出中提取评估指标
2. **统计分析**: 进行统计显著性检验
3. **对比分析**: 与Baseline方法对比
4. **可视化**: 生成图表和表格
5. **发现总结**: 提炼关键发现和意义

### 1.2 输入输出定义

```typescript
// types/result-analyzer.ts
import { ExecutionResult } from './code-executor';
import { ExperimentPlan } from './experiment-designer';

export interface ResultAnalyzerInput {
  executionResults: ExecutionResult;   // 代码执行结果
  experimentPlan: ExperimentPlan;      // 实验方案
  selectedIdea: any;                   // 选定的研究Idea
}

export interface Finding {
  title: string;                       // 发现标题
  description: string;                 // 详细描述
  evidence: string[];                  // 支持证据
  significance: 'high' | 'medium' | 'low';  // 显著性
  type: 'main' | 'secondary' | 'limitation';  // 发现类型
}

export interface Comparison {
  baseline: string;                    // Baseline名称
  ourMethod: string;                   // 我们的方法
  metric: string;                      // 对比指标
  baselineValue: number;               // Baseline值
  ourValue: number;                    // 我们的值
  improvement: number;                 // 改进百分比
  statisticalSignificance: boolean;    // 是否统计显著
  pValue?: number;                     // p值
}

export interface Visualization {
  type: 'line_chart' | 'bar_chart' | 'confusion_matrix' | 'heatmap' | 'scatter_plot';
  title: string;
  description: string;
  dataPath: string;                    // 数据文件路径
  figureId: string;
}

export interface ResultAnalyzerOutput {
  summary: string;                     // 结果总结 (200-400字)
  findings: Finding[];                 // 关键发现
  comparisons: Comparison[];           // 对比结果
  visualizations: Visualization[];     // 可视化图表
  statisticalTests: StatisticalTest[];  // 统计检验结果
  limitations: string[];               // 局限性
  futureDirections: string[];          // 未来方向
}

export interface StatisticalTest {
  testName: string;                    // 检验名称
  hypothesis: string;                  // 假设
  result: 'significant' | 'not_significant';
  pValue: number;
  conclusion: string;
}
```

### 1.3 Prompt模板

```typescript
// prompts/result-analysis.prompt.ts
import { ExecutionResult } from '@/types/code-executor';
import { ExperimentPlan } from '@/types/experiment-designer';

export function buildResultAnalysisPrompt(
  executionResults: ExecutionResult,
  experimentPlan: ExperimentPlan,
  selectedIdea: any
): string {
  const metricsText = Object.entries(executionResults.metrics)
    .map(([metric, value]) => `- ${metric}: ${value}`)
    .join('\n');

  const baselineText = experimentPlan.baseline.join(', ');

  return `# 实验结果分析任务

你是一个专业的实验结果分析专家,请深度分析以下实验结果并提供洞察。

## 研究Idea

**标题**: ${selectedIdea.title}

**假设**: ${experimentPlan.researchHypothesis}

**方法**: ${experimentPlan.methodology}

## 实验结果

### 评估指标

${metricsText}

### 执行信息

- 执行时间: ${executionResults.executionTime}ms
- 退出码: ${executionResults.exitCode}

### 标准输出

\`\`\`
${executionResults.stdout.slice(0, 2000)}
\`\`\`

### Baseline方法

${baselineText}

## 任务要求

请完成以下分析任务:

### 1. 结果总结 (summary)

用200-400字总结实验结果,包括:
- 主要发现
- 与预期的对比
- 结果的意义

### 2. 关键发现 (findings)

识别3-5个关键发现,每个包括:
- **title**: 发现标题
- **description**: 详细描述 (100-200字)
- **evidence**: 支持证据列表 (如"准确率达到95%", "F1-Score提升10%")
- **significance**: 显著性 (high | medium | low)
- **type**: 发现类型 (main | secondary | limitation)

### 3. 对比分析 (comparisons)

与每个Baseline进行对比,包括:
- **baseline**: Baseline方法名称
- **ourMethod**: 我们的方法名称
- **metric**: 对比的指标
- **baselineValue**: Baseline的值
- **ourValue**: 我们的值
- **improvement**: 改进百分比 (正数表示提升,负数表示下降)
- **statisticalSignificance**: 是否统计显著 (boolean)
- **pValue**: p值 (如果有)

### 4. 可视化建议 (visualizations)

建议3-5个可视化图表,每个包括:
- **type**: 图表类型 (line_chart | bar_chart | confusion_matrix | heatmap | scatter_plot)
- **title**: 图表标题
- **description**: 图表描述 (50-100字)
- **dataPath**: 数据文件路径 (虚拟路径,如"/outputs/accuracy_over_epochs.csv")
- **figureId**: 图表ID (如"fig_1")

### 5. 统计检验 (statisticalTests)

建议进行的统计检验,每个包括:
- **testName**: 检验名称 (如"t检验", "卡方检验", "Wilcoxon符号秩检验")
- **hypothesis**: 检验的假设
- **result**: 预期结果 (significant | not_significant)
- **pValue**: 估计的p值
- **conclusion**: 检验结论

### 6. 局限性 (limitations)

识别2-4个实验的局限性,每个用一句话概括。

### 7. 未来方向 (futureDirections)

提出2-4个未来研究方向,每个用一句话概括。

## 输出格式

请以JSON格式返回分析结果:

\`\`\`json
{
  "summary": "实验结果表明,我们提出的方法在IMDB数据集上达到了94.2%的准确率...",
  "findings": [
    {
      "title": "显著的分类性能提升",
      "description": "在IMDB情感分类任务上,我们的方法相比BERT-base提升了3.5%...",
      "evidence": [
        "准确率从90.7%提升到94.2%",
        "F1-Score从0.905提升到0.940"
      ],
      "significance": "high",
      "type": "main"
    }
  ],
  "comparisons": [
    {
      "baseline": "BERT-base",
      "ourMethod": "Multi-head Attention BERT",
      "metric": "Accuracy",
      "baselineValue": 0.907,
      "ourValue": 0.942,
      "improvement": 3.86,
      "statisticalSignificance": true,
      "pValue": 0.003
    }
  ],
  "visualizations": [
    {
      "type": "line_chart",
      "title": "训练过程中的准确率变化",
      "description": "展示训练集和验证集准确率随epoch的变化趋势",
      "dataPath": "/outputs/accuracy_over_epochs.csv",
      "figureId": "fig_1"
    }
  ],
  "statisticalTests": [
    {
      "testName": "配对t检验",
      "hypothesis": "我们的方法在准确率上显著优于BERT-base",
      "result": "significant",
      "pValue": 0.003,
      "conclusion": "在p<0.05的显著性水平下,拒绝原假设,接受备择假设"
    }
  ],
  "limitations": [
    "仅在单个数据集上进行了验证",
    "没有考虑模型的推理时间和计算成本",
    "样本量相对较小,可能影响结论的泛化性"
  ],
  "futureDirections": [
    "在更多数据集上验证方法的泛化能力",
    "研究模型压缩和加速技术",
    "探索在其他NLP任务上的应用"
  ]
}
\`\`\`

现在请开始分析实验结果。`;
}
```

### 1.4 智能体实现

```typescript
// agents/result-analyzer.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  ResultAnalyzerInput,
  ResultAnalyzerOutput,
  Finding,
  Comparison,
} from '@/types/result-analyzer';
import { buildResultAnalysisPrompt } from '@/prompts/result-analysis.prompt';

export class ResultAnalyzerAgent extends BaseAgent<
  ResultAnalyzerInput,
  ResultAnalyzerOutput
> {
  readonly agentType = AgentType.RESULT_ANALYZER;
  readonly dependencies = [AgentType.CODE_EXECUTOR];

  protected async run(
    input: ResultAnalyzerInput,
    sessionId: string
  ): Promise<ResultAnalyzerOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    await this.logger.info(
      sessionId,
      this.agentType,
      '开始分析实验结果'
    );

    // 2. 构建Prompt
    const prompt = buildResultAnalysisPrompt(
      input.executionResults,
      input.experimentPlan,
      input.selectedIdea
    );

    // 3. 调用DeepSeek
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的实验结果分析专家,擅长统计分析、对比研究和科学洞察。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3, // 较低温度,保证分析准确性
        maxTokens: 4096,
        sessionId,
      }
    );

    // 4. 解析结果
    const analysisResults = this.parseJSON<ResultAnalyzerOutput>(response);

    // 5. 验证分析结果
    this.validateAnalysisResults(analysisResults);

    // 6. 增强分析结果
    const enhancedResults = await this.enhanceAnalysisResults(
      analysisResults,
      input,
      sessionId
    );

    await this.logger.info(
      sessionId,
      this.agentType,
      `结果分析完成,识别${enhancedResults.findings.length}个发现`
    );

    return enhancedResults;
  }

  private validateAnalysisResults(results: ResultAnalyzerOutput): void {
    if (!results.summary || results.summary.length < 100) {
      throw new Error('结果总结过短');
    }

    if (!results.findings || results.findings.length < 2) {
      throw new Error('至少需要2个关键发现');
    }

    if (!results.comparisons || results.comparisons.length === 0) {
      throw new Error('至少需要1个对比分析');
    }

    if (!results.limitations || results.limitations.length < 2) {
      throw new Error('至少需要2个局限性');
    }
  }

  private async enhanceAnalysisResults(
    results: ResultAnalyzerOutput,
    input: ResultAnalyzerInput,
    sessionId: string
  ): Promise<ResultAnalyzerOutput> {
    // 1. 计算改进百分比
    const enhancedComparisons = results.comparisons.map(comp => {
      const improvement = ((comp.ourValue - comp.baselineValue) / comp.baselineValue) * 100;
      return {
        ...comp,
        improvement: parseFloat(improvement.toFixed(2)),
      };
    });

    // 2. 排序发现 (按显著性)
    const sortedFindings = results.findings.sort((a, b) => {
      const significanceOrder = { high: 3, medium: 2, low: 1 };
      return significanceOrder[b.significance] - significanceOrder[a.significance];
    });

    // 3. 生成可视化数据 (如果没有)
    const visualizations = results.visualizations.length > 0
      ? results.visualizations
      : await this.generateDefaultVisualizations(input, sessionId);

    return {
      ...results,
      comparisons: enhancedComparisons,
      findings: sortedFindings,
      visualizations,
    };
  }

  private async generateDefaultVisualizations(
    input: ResultAnalyzerInput,
    sessionId: string
  ): Promise<any[]> {
    // 生成默认可视化建议
    return [
      {
        type: 'bar_chart',
        title: '不同方法的性能对比',
        description: '对比我们的方法与各个Baseline在主要评估指标上的表现',
        dataPath: '/outputs/method_comparison.csv',
        figureId: 'fig_1',
      },
      {
        type: 'line_chart',
        title: '训练过程中的损失曲线',
        description: '展示训练损失和验证损失随epoch的变化',
        dataPath: '/outputs/loss_curve.csv',
        figureId: 'fig_2',
      },
    ];
  }

  protected async validateInput(input: ResultAnalyzerInput): Promise<void> {
    if (!input.executionResults) {
      throw new Error('执行结果是必填项');
    }

    if (!input.experimentPlan) {
      throw new Error('实验方案是必填项');
    }

    if (input.executionResults.exitCode !== 0) {
      throw new Error('代码执行失败,无法分析结果');
    }
  }
}
```

---

## 2. 论文撰写智能体

### 2.1 功能职责

论文撰写智能体负责生成完整的学术论文:

1. **结构设计**: 根据文章类型设计章节结构
2. **内容生成**: 逐章节生成高质量内容
3. **引用管理**: 自动引用相关文献
4. **图表集成**: 整合图表和表格
5. **格式化**: 生成LaTeX或Markdown格式

### 2.2 输入输出定义

```typescript
// types/paper-writer.ts
import { PaperType, Domain } from './agent';
import { Idea } from './idea-generator';
import { ExperimentPlan } from './experiment-designer';
import { ResultAnalyzerOutput } from './result-analyzer';

export interface PaperWriterInput {
  paperType: PaperType;                // 文章类型
  domain: Domain;                      // 学科领域
  requirements: any;                   // 需求分析结果
  structuredPapers: any[];             // 结构化论文
  selectedIdea: Idea;                  // 选定的Idea
  experimentPlan: ExperimentPlan;      // 实验方案
  executionResults: any;               // 执行结果
  analysisResults: ResultAnalyzerOutput;  // 分析结果
  wordCountTarget?: number;            // 目标字数
}

export interface PaperSection {
  sectionId: string;                   // 章节ID
  name: string;                        // 章节名称
  order: number;                       // 顺序
  content: string;                     // 内容
  wordCount: number;                   // 字数
  subsections?: PaperSection[];        // 子章节
}

export interface Reference {
  refId: string;                       // 引用ID
  authors: string[];                   // 作者列表
  title: string;                       // 标题
  venue: string;                       // 发表会议/期刊
  year: number;                        // 年份
  volume?: string;                     // 卷号
  issue?: string;                      // 期号
  pages?: string;                      // 页码
  doi?: string;                        // DOI
  url?: string;                        // URL
}

export interface Figure {
  figureId: string;                    // 图表ID
  caption: string;                     // 图注
  path: string;                        // 文件路径
  order: number;                       // 顺序
}

export interface Table {
  tableId: string;                     // 表格ID
  caption: string;                     // 表注
  data: any;                           // 表格数据
  order: number;                       // 顺序
}

export interface PaperMetadata {
  totalWordCount: number;              // 总字数
  citationCount: number;               // 引用数
  figureCount: number;                 // 图表数
  tableCount: number;                  // 表格数
}

export interface PaperWriterOutput {
  paperId: string;                     // 论文ID
  type: PaperType;
  title: string;                       // 标题
  abstract: string;                    // 摘要
  keywords: string[];                  // 关键词
  sections: PaperSection[];            // 章节列表
  references: Reference[];             // 参考文献
  figures: Figure[];                   // 图表
  tables: Table[];                     // 表格
  metadata: PaperMetadata;             // 元数据
  latex?: string;                      // LaTeX格式
  markdown?: string;                   // Markdown格式
}
```

### 2.3 Prompt模板

```typescript
// prompts/paper-writing.prompt.ts
import { PaperType, Domain } from '@/types/agent';

export function buildPaperWritingPrompt(
  paperType: PaperType,
  domain: Domain,
  requirements: any,
  structuredPapers: any[],
  selectedIdea: any,
  experimentPlan: any,
  executionResults: any,
  analysisResults: any
): string {
  const sectionStructure = getPaperStructure(paperType);

  const relatedPapers = structuredPapers
    .slice(0, 10)
    .map((p, i) => `[${i + 1}] ${p.title}`)
    .join('\n');

  const findings = analysisResults.findings
    .map((f: any) => `- ${f.title}: ${f.description}`)
    .join('\n');

  return `# 学术论文撰写任务

你是一个专业的学术论文写作专家,请基于以下研究内容撰写一篇高质量的${getPaperTypeName(paperType)}。

## 研究背景

**研究主题**: ${requirements.researchTopic}

**学科领域**: ${domain}

**文章类型**: ${getPaperTypeName(paperType)}

## 研究Idea

**标题**: ${selectedIdea.title}

**描述**: ${selectedIdea.description}

**创新点**: ${selectedIdea.noveltyStrategy}

## 实验设计

**研究假设**: ${experimentPlan.researchHypothesis}

**方法论**: ${experimentPlan.methodology}

**数据集**: ${experimentPlan.datasets.map((d: any) => d.name).join(', ')}

**评估指标**: ${experimentPlan.evaluationMetrics.join(', ')}

## 实验结果

### 关键发现

${findings}

### 对比结果

${analysisResults.comparisons.map((c: any) =>
  `- ${c.metric}: ${c.ourMethod} (${c.ourValue}) vs ${c.baseline} (${c.baselineValue}), 改进${c.improvement}%`
).join('\n')}

## 相关文献

${relatedPapers}

## 任务要求

请按照以下结构撰写论文,每个章节都要内容详实、论述清晰:

${sectionStructure}

### 写作规范

1. **学术性**: 使用正式的学术语言,避免口语化表达
2. **逻辑性**: 章节间逻辑连贯,论证严密
3. **准确性**: 数据、引用准确无误
4. **规范性**: 符合学术论文格式规范
5. **原创性**: 内容原创,避免抄袭

### 引用规范

- 引用格式: [作者, 年份]
- 确保所有引用都在参考文献列表中
- 引用相关论文时使用提供的文献列表

### 图表说明

- 为每个实验结果生成对应的图表说明
- 图表编号从Figure 1, Table 1开始
- 在正文中引用图表时使用 "如图X所示" 或 "见表X"

## 输出格式

请以JSON格式返回完整论文:

\`\`\`json
{
  "title": "基于多头注意力机制的情感分类方法研究",
  "abstract": "摘要内容 (200-300字)...",
  "keywords": ["情感分类", "注意力机制", "深度学习"],
  "sections": [
    {
      "sectionId": "sec_1",
      "name": "引言",
      "order": 1,
      "content": "章节内容...",
      "wordCount": 500,
      "subsections": []
    }
  ],
  "references": [
    {
      "refId": "ref_1",
      "authors": ["Zhang, Y.", "Li, X."],
      "title": "Attention Is All You Need",
      "venue": "NIPS",
      "year": 2017,
      "doi": "10.xxxx/xxxxx"
    }
  ],
  "figures": [
    {
      "figureId": "fig_1",
      "caption": "不同方法在IMDB数据集上的性能对比",
      "path": "/outputs/method_comparison.png",
      "order": 1
    }
  ],
  "tables": [
    {
      "tableId": "table_1",
      "caption": "实验结果汇总",
      "data": {
        "headers": ["方法", "准确率", "F1-Score"],
        "rows": [
          ["BERT-base", "0.907", "0.905"],
          ["我们的方法", "0.942", "0.940"]
        ]
      },
      "order": 1
    }
  ]
}
\`\`\`

现在请开始撰写论文。`;
}

function getPaperTypeName(paperType: PaperType): string {
  const names: Record<PaperType, string> = {
    literature_review: '文献综述',
    experimental_report: '实验报告',
    conference_paper: '会议论文',
    journal_paper: '期刊论文',
    thesis: '学位论文',
  };
  return names[paperType];
}

function getPaperStructure(paperType: PaperType): string {
  const structures: Record<PaperType, string> = {
    conference_paper: `
### 1. 引言 (Introduction) - 500-800字
- 研究背景和动机
- 相关工作简述
- 本文贡献
- 论文结构

### 2. 相关工作 (Related Work) - 400-600字
- 相关研究综述
- 现有方法的局限性
- 本文与现有工作的区别

### 3. 方法 (Methodology) - 800-1200字
- 问题定义
- 方法框架
- 算法设计
- 实现细节

### 4. 实验 (Experiments) - 600-900字
- 实验设置
- 数据集描述
- 评估指标
- Baseline方法

### 5. 结果与分析 (Results and Analysis) - 600-900字
- 实验结果
- 对比分析
- 消融实验
- 案例分析

### 6. 结论 (Conclusion) - 300-500字
- 主要发现总结
- 贡献概括
- 局限性
- 未来工作
`,
    journal_paper: `
### 1. 摘要 (Abstract) - 200-300字

### 2. 引言 (Introduction) - 800-1200字
- 研究背景
- 研究动机
- 相关工作概述
- 本文贡献
- 论文组织结构

### 3. 相关工作 (Related Work) - 800-1200字
- 详细的文献综述
- 现有方法分类
- 各类方法的优缺点
- 研究空白分析

### 4. 方法论 (Methodology) - 1200-1800字
- 问题形式化定义
- 方法框架设计
- 核心算法描述
- 理论分析
- 实现细节

### 5. 实验设计 (Experimental Design) - 600-900字
- 实验设置
- 数据集详细描述
- 评估指标定义
- Baseline方法介绍

### 6. 实验结果 (Experimental Results) - 1000-1500字
- 主要实验结果
- 与Baseline对比
- 消融实验
- 参数敏感性分析
- 可视化分析

### 7. 讨论 (Discussion) - 600-900字
- 结果解释
- 方法优势分析
- 局限性讨论
- 应用场景

### 8. 结论与未来工作 (Conclusion and Future Work) - 400-600字
- 主要发现
- 贡献总结
- 局限性
- 未来研究方向
`,
    literature_review: `
### 1. 引言 (Introduction) - 600-900字
- 综述主题
- 综述范围
- 综述方法
- 论文结构

### 2. 背景 (Background) - 500-800字
- 领域基础知识
- 核心概念定义
- 发展历程

### 3. 研究现状 (Current State) - 1500-2500字
- 主流方法分类
- 各类方法详细介绍
- 代表性工作分析
- 性能对比

### 4. 挑战与机遇 (Challenges and Opportunities) - 600-900字
- 当前挑战
- 研究空白
- 未来机遇

### 5. 总结与展望 (Conclusion and Outlook) - 400-600字
- 研究现状总结
- 未来发展趋势
- 研究建议
`,
    experimental_report: `
### 1. 实验目的 - 200-300字

### 2. 实验原理 - 400-600字

### 3. 实验方法 - 600-900字
- 实验设计
- 实验步骤
- 数据采集

### 4. 实验结果 - 500-800字
- 原始数据
- 数据处理
- 结果展示

### 5. 结果分析 - 500-800字
- 数据分析
- 误差分析
- 结论

### 6. 讨论 - 300-500字
`,
    thesis: `
### 1. 摘要 (Abstract) - 300-500字

### 2. 引言 (Introduction) - 1200-1800字
- 研究背景
- 研究意义
- 国内外研究现状
- 本文工作
- 论文组织结构

### 3. 相关理论与技术 (Related Theory and Technology) - 1500-2500字
- 理论基础
- 关键技术
- 相关工作

### 4. 问题分析与需求分析 (Problem and Requirement Analysis) - 800-1200字
- 问题描述
- 需求分析
- 可行性分析

### 5. 系统设计 (System Design) - 1200-1800字
- 总体设计
- 详细设计
- 关键技术

### 6. 系统实现 (System Implementation) - 1000-1500字
- 实现环境
- 核心模块实现
- 关键代码

### 7. 实验与分析 (Experiments and Analysis) - 1200-1800字
- 实验环境
- 实验设计
- 实验结果
- 结果分析

### 8. 总结与展望 (Conclusion and Future Work) - 600-900字
- 工作总结
- 创新点
- 不足与改进
- 未来工作
`,
  };

  return structures[paperType];
}
```

### 2.4 智能体实现

```typescript
// agents/paper-writer.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  PaperWriterInput,
  PaperWriterOutput,
  PaperSection,
  Reference,
} from '@/types/paper-writer';
import { buildPaperWritingPrompt } from '@/prompts/paper-writing.prompt';
import { v4 as uuidv4 } from 'uuid';

export class PaperWriterAgent extends BaseAgent<
  PaperWriterInput,
  PaperWriterOutput
> {
  readonly agentType = AgentType.PAPER_WRITER;
  readonly dependencies = [AgentType.RESULT_ANALYZER];

  protected async run(
    input: PaperWriterInput,
    sessionId: string
  ): Promise<PaperWriterOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    await this.logger.info(
      sessionId,
      this.agentType,
      `开始撰写${input.paperType}类型论文`
    );

    // 2. 构建Prompt
    const prompt = buildPaperWritingPrompt(
      input.paperType,
      input.domain,
      input.requirements,
      input.structuredPapers,
      input.selectedIdea,
      input.experimentPlan,
      input.executionResults,
      input.analysisResults
    );

    // 3. 调用DeepSeek生成论文
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术论文写作专家,擅长撰写高质量的科研论文,熟悉各种学术规范和写作技巧。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.5, // 中等温度,平衡创造性和准确性
        maxTokens: 16384, // 论文较长,需要更多tokens
        sessionId,
      }
    );

    // 4. 解析结果
    const paperData = this.parseJSON<any>(response);

    // 5. 构建完整论文
    const paper = await this.buildCompletePaper(
      paperData,
      input,
      sessionId
    );

    // 6. 验证论文
    this.validatePaper(paper);

    // 7. 生成LaTeX和Markdown
    const latex = await this.generateLaTeX(paper, sessionId);
    const markdown = await this.generateMarkdown(paper, sessionId);

    await this.logger.info(
      sessionId,
      this.agentType,
      `论文撰写完成,总字数: ${paper.metadata.totalWordCount}`
    );

    return {
      ...paper,
      latex,
      markdown,
    };
  }

  private async buildCompletePaper(
    paperData: any,
    input: PaperWriterInput,
    sessionId: string
  ): Promise<PaperWriterOutput> {
    const paperId = uuidv4();

    // 计算元数据
    const totalWordCount = paperData.sections.reduce(
      (sum: number, section: PaperSection) => sum + section.wordCount,
      0
    );

    const metadata = {
      totalWordCount,
      citationCount: paperData.references?.length || 0,
      figureCount: paperData.figures?.length || 0,
      tableCount: paperData.tables?.length || 0,
    };

    return {
      paperId,
      type: input.paperType,
      title: paperData.title,
      abstract: paperData.abstract,
      keywords: paperData.keywords || [],
      sections: paperData.sections || [],
      references: paperData.references || [],
      figures: paperData.figures || [],
      tables: paperData.tables || [],
      metadata,
    };
  }

  private validatePaper(paper: PaperWriterOutput): void {
    if (!paper.title || paper.title.length < 10) {
      throw new Error('论文标题过短');
    }

    if (!paper.abstract || paper.abstract.length < 100) {
      throw new Error('摘要过短');
    }

    if (!paper.sections || paper.sections.length < 3) {
      throw new Error('至少需要3个章节');
    }

    if (paper.metadata.totalWordCount < 1000) {
      throw new Error('论文字数不足1000字');
    }

    if (!paper.references || paper.references.length < 5) {
      throw new Error('至少需要5篇参考文献');
    }
  }

  private async generateLaTeX(
    paper: PaperWriterOutput,
    sessionId: string
  ): Promise<string> {
    await this.logger.info(sessionId, this.agentType, '生成LaTeX格式...');

    const latexTemplate = `\\documentclass{article}
\\usepackage{graphicx}
\\usepackage{amsmath}
\\usepackage{cite}

\\title{${paper.title}}
\\author{AI Scientist Assistant}
\\date{\\today}

\\begin{document}

\\maketitle

\\begin{abstract}
${paper.abstract}
\\end{abstract}

${paper.sections.map(section => this.sectionToLaTeX(section)).join('\n\n')}

\\bibliographystyle{plain}
\\begin{thebibliography}{99}
${paper.references.map((ref, i) => this.referenceToLaTeX(ref, i + 1)).join('\n')}
\\end{thebibliography}

\\end{document}`;

    return latexTemplate;
  }

  private sectionToLaTeX(section: PaperSection): string {
    const level = section.order <= 2 ? 'section' : 'subsection';
    let latex = `\\${level}{${section.name}}\n\n${section.content}`;

    if (section.subsections && section.subsections.length > 0) {
      latex += '\n\n' + section.subsections.map(sub => this.sectionToLaTeX(sub)).join('\n\n');
    }

    return latex;
  }

  private referenceToLaTeX(ref: Reference, index: number): string {
    const authors = ref.authors.join(' and ');
    return `\\bibitem{ref${index}} ${authors}. \\textit{${ref.title}}. ${ref.venue}, ${ref.year}.`;
  }

  private async generateMarkdown(
    paper: PaperWriterOutput,
    sessionId: string
  ): Promise<string> {
    await this.logger.info(sessionId, this.agentType, '生成Markdown格式...');

    let markdown = `# ${paper.title}\n\n`;
    markdown += `## Abstract\n\n${paper.abstract}\n\n`;
    markdown += `**Keywords**: ${paper.keywords.join(', ')}\n\n`;

    // 章节
    markdown += paper.sections.map(section => this.sectionToMarkdown(section)).join('\n\n');

    // 参考文献
    markdown += `\n\n## References\n\n`;
    markdown += paper.references.map((ref, i) => {
      const authors = ref.authors.join(', ');
      return `[${i + 1}] ${authors}. "${ref.title}". *${ref.venue}*, ${ref.year}.`;
    }).join('\n\n');

    return markdown;
  }

  private sectionToMarkdown(section: PaperSection, level: number = 2): string {
    const heading = '#'.repeat(level);
    let markdown = `${heading} ${section.name}\n\n${section.content}`;

    if (section.subsections && section.subsections.length > 0) {
      markdown += '\n\n' + section.subsections.map(sub =>
        this.sectionToMarkdown(sub, level + 1)
      ).join('\n\n');
    }

    return markdown;
  }

  protected async validateInput(input: PaperWriterInput): Promise<void> {
    if (!input.paperType) {
      throw new Error('文章类型是必填项');
    }

    if (!input.selectedIdea) {
      throw new Error('未选择研究Idea');
    }

    if (!input.experimentPlan) {
      throw new Error('实验方案是必填项');
    }

    if (!input.analysisResults) {
      throw new Error('分析结果是必填项');
    }
  }
}
```

---

## 3. 论文评审智能体

### 3.1 功能职责

论文评审智能体负责对生成的论文进行专业评审:

1. **质量评估**: 评估论文的新颖性、严谨性、清晰度
2. **优缺点分析**: 识别论文的优势和不足
3. **改进建议**: 提供具体的改进意见
4. **评分**: 给出综合评分和推荐意见
5. **详细反馈**: 逐章节提供评审意见

### 3.2 输入输出定义

```typescript
// types/paper-reviewer.ts
import { PaperWriterOutput, PaperType } from './paper-writer';

export interface PaperReviewerInput {
  paper: PaperWriterOutput;           // 待评审论文
  paperType: PaperType;               // 文章类型
  domain: Domain;                     // 学科领域
}

export interface ReviewCriterion {
  criterion: string;                  // 评审标准
  score: number;                      // 评分 (0-10)
  comment: string;                    // 评语
}

export interface Suggestion {
  section: string;                    // 章节名称
  issue: string;                      // 问题描述
  suggestion: string;                 // 改进建议
  priority: 'high' | 'medium' | 'low';  // 优先级
  type: 'content' | 'structure' | 'writing' | 'citation';  // 问题类型
}

export interface SectionComment {
  sectionId: string;                  // 章节ID
  sectionName: string;                // 章节名称
  comment: string;                    // 评审意见
  score: number;                      // 评分 (0-10)
}

export interface PaperReviewerOutput {
  overallScore: number;               // 总体评分 (0-100)
  recommendation: 'accept' | 'minor_revision' | 'major_revision' | 'reject';

  // 评审标准评分
  criteria: ReviewCriterion[];

  // 优势
  strengths: string[];

  // 不足
  weaknesses: string[];

  // 改进建议
  suggestions: Suggestion[];

  // 逐章节评审
  sectionComments: SectionComment[];

  // 总结性评语
  summaryComment: string;
}
```

### 3.3 Prompt模板

```typescript
// prompts/paper-review.prompt.ts
import { PaperWriterOutput, PaperType } from '@/types/paper-writer';
import { Domain } from '@/types/agent';

export function buildPaperReviewPrompt(
  paper: PaperWriterOutput,
  paperType: PaperType,
  domain: Domain
): string {
  const sectionsText = paper.sections
    .map(section => `### ${section.name}\n\n${section.content.slice(0, 500)}...`)
    .join('\n\n');

  const reviewCriteria = getReviewCriteria(paperType);

  return `# 学术论文评审任务

你是一个严格且专业的学术论文评审专家,请对以下${getPaperTypeName(paperType)}进行全面评审。

## 论文信息

**标题**: ${paper.title}

**类型**: ${getPaperTypeName(paperType)}

**学科**: ${domain}

**字数**: ${paper.metadata.totalWordCount}字

**引用数**: ${paper.metadata.citationCount}篇

**图表数**: ${paper.metadata.figureCount}个图 + ${paper.metadata.tableCount}个表

## 摘要

${paper.abstract}

## 章节内容 (摘录)

${sectionsText}

## 评审任务

请从以下几个方面对论文进行详细评审:

${reviewCriteria}

## 输出格式

请以JSON格式返回评审结果:

\`\`\`json
{
  "overallScore": 85,
  "recommendation": "minor_revision",
  "criteria": [
    {
      "criterion": "新颖性",
      "score": 8.5,
      "comment": "研究方法具有一定创新性,在现有方法基础上提出了有价值的改进..."
    }
  ],
  "strengths": [
    "研究问题定义清晰,针对性强",
    "实验设计合理,结果可信",
    "论文结构完整,逻辑清晰"
  ],
  "weaknesses": [
    "相关工作综述不够全面,遗漏了部分重要文献",
    "消融实验不够充分,未能完全验证各个模块的贡献",
    "讨论部分较为薄弱,未深入分析结果背后的原因"
  ],
  "suggestions": [
    {
      "section": "相关工作",
      "issue": "遗漏了近两年的相关研究",
      "suggestion": "补充2023-2024年在该领域发表的重要工作,特别是CVPR、ICCV等顶会论文",
      "priority": "high",
      "type": "content"
    },
    {
      "section": "实验",
      "issue": "缺少消融实验",
      "suggestion": "增加消融实验,分别验证多头注意力机制、残差连接等模块的作用",
      "priority": "high",
      "type": "content"
    },
    {
      "section": "讨论",
      "issue": "讨论深度不足",
      "suggestion": "深入分析为什么该方法在情感分类任务上表现优异,可以结合注意力权重可视化进行说明",
      "priority": "medium",
      "type": "content"
    }
  ],
  "sectionComments": [
    {
      "sectionId": "sec_1",
      "sectionName": "引言",
      "comment": "引言部分写得很好,清晰地介绍了研究背景和动机。但建议在第二段中增加一些统计数据来支撑问题的重要性。",
      "score": 8.5
    }
  ],
  "summaryComment": "这是一篇质量较好的研究论文,研究问题有价值,方法设计合理,实验充分。主要问题在于相关工作不够全面,消融实验不够充分。建议经过小幅修改后接受发表。"
}
\`\`\`

现在请开始评审。`;
}

function getReviewCriteria(paperType: PaperType): string {
  const criteriaMap: Record<PaperType, string> = {
    conference_paper: `
### 1. 新颖性 (Novelty) - 0-10分
- 研究问题是否新颖?
- 方法是否具有创新性?
- 与现有工作的区别是否明显?

### 2. 技术严谨性 (Technical Soundness) - 0-10分
- 方法论是否严谨?
- 实验设计是否合理?
- 结果是否可信?

### 3. 清晰度 (Clarity) - 0-10分
- 论文结构是否清晰?
- 写作是否流畅易懂?
- 图表是否清晰有效?

### 4. 实验充分性 (Experimental Adequacy) - 0-10分
- 实验是否充分?
- 是否有对比实验?
- 是否有消融实验?

### 5. 相关工作 (Related Work) - 0-10分
- 相关工作综述是否全面?
- 引用是否恰当?
- 与现有工作的对比是否清晰?

### 6. 贡献 (Contribution) - 0-10分
- 研究贡献是否显著?
- 是否对领域有价值?
- 是否有实际应用前景?

### 7. 可复现性 (Reproducibility) - 0-10分
- 实现细节是否充分?
- 是否易于复现?
- 数据集和代码是否可获得?

### 8. 写作质量 (Writing Quality) - 0-10分
- 语言是否准确?
- 是否有语法错误?
- 学术规范是否正确?
`,
    journal_paper: `
### 1. 新颖性与重要性 (Novelty and Significance) - 0-10分
- 研究问题的重要性
- 方法的创新性
- 贡献的显著性

### 2. 理论深度 (Theoretical Depth) - 0-10分
- 理论分析是否深入?
- 是否有理论保证?
- 复杂度分析是否充分?

### 3. 实验完整性 (Experimental Completeness) - 0-10分
- 实验设计是否完整?
- 数据集选择是否合理?
- 对比方法是否充分?
- 消融实验是否完整?

### 4. 结果分析 (Result Analysis) - 0-10分
- 结果分析是否深入?
- 讨论是否充分?
- 是否有统计显著性检验?

### 5. 相关工作 (Related Work) - 0-10分
- 文献综述是否全面?
- 引用是否权威和最新?
- 对比是否客观?

### 6. 写作与组织 (Writing and Organization) - 0-10分
- 论文结构是否完整?
- 写作是否清晰?
- 学术规范是否正确?

### 7. 可复现性 (Reproducibility) - 0-10分
- 实现细节是否充分?
- 参数设置是否明确?
- 是否易于复现?

### 8. 应用价值 (Application Value) - 0-10分
- 是否有实际应用价值?
- 是否有应用案例?
- 是否有推广潜力?
`,
    literature_review: `
### 1. 综述全面性 (Comprehensiveness) - 0-10分
- 文献覆盖是否全面?
- 是否包含最新文献?
- 是否覆盖不同流派?

### 2. 分类合理性 (Categorization) - 0-10分
- 分类是否合理?
- 分类标准是否清晰?
- 层次是否分明?

### 3. 分析深度 (Depth of Analysis) - 0-10分
- 分析是否深入?
- 对比是否充分?
- 是否有独到见解?

### 4. 客观性 (Objectivity) - 0-10分
- 评价是否客观?
- 是否有偏见?
- 引用是否平衡?

### 5. 结构清晰度 (Structure Clarity) - 0-10分
- 结构是否清晰?
- 逻辑是否连贯?
- 过渡是否自然?

### 6. 前沿性 (Frontier) - 0-10分
- 是否关注最新进展?
- 是否识别研究趋势?
- 是否指出未来方向?

### 7. 批判性 (Critical Thinking) - 0-10分
- 是否有批判性思考?
- 是否识别研究空白?
- 是否提出新的研究问题?

### 8. 写作质量 (Writing Quality) - 0-10分
- 语言是否准确?
- 是否易读?
- 学术规范是否正确?
`,
    experimental_report: `
### 1. 目的明确性 (Clarity of Purpose) - 0-10分
- 实验目的是否明确?
- 假设是否清晰?

### 2. 方法规范性 (Methodological Rigor) - 0-10分
- 实验方法是否规范?
- 步骤是否详细?
- 是否可重复?

### 3. 数据准确性 (Data Accuracy) - 0-10分
- 数据记录是否准确?
- 数据处理是否合理?
- 是否有误差分析?

### 4. 结果可靠性 (Result Reliability) - 0-10分
- 结果是否可靠?
- 是否有重复实验?
- 结果是否一致?

### 5. 分析合理性 (Analysis Rationality) - 0-10分
- 分析是否合理?
- 结论是否有依据?
- 是否有讨论?

### 6. 格式规范性 (Format Compliance) - 0-10分
- 格式是否规范?
- 图表是否清晰?
- 单位是否正确?

### 7. 完整性 (Completeness) - 0-10分
- 实验是否完整?
- 是否缺少关键部分?

### 8. 写作质量 (Writing Quality) - 0-10分
- 语言是否准确?
- 是否有错别字?
`,
    thesis: `
### 1. 研究意义 (Research Significance) - 0-10分
- 研究问题的重要性
- 理论意义和实际意义
- 创新性

### 2. 文献综述 (Literature Review) - 0-10分
- 文献综述是否全面?
- 理论基础是否扎实?
- 相关研究梳理是否清晰?

### 3. 研究方法 (Research Methods) - 0-10分
- 研究方法是否恰当?
- 技术路线是否合理?
- 实现是否规范?

### 4. 系统设计 (System Design) - 0-10分
- 系统设计是否合理?
- 架构是否清晰?
- 模块划分是否合理?

### 5. 实现质量 (Implementation Quality) - 0-10分
- 实现是否规范?
- 代码质量如何?
- 是否有创新点?

### 6. 实验验证 (Experimental Validation) - 0-10分
- 实验是否充分?
- 结果是否可信?
- 分析是否深入?

### 7. 论文规范 (Thesis Compliance) - 0-10分
- 格式是否规范?
- 结构是否完整?
- 引用是否正确?

### 8. 写作质量 (Writing Quality) - 0-10分
- 语言是否流畅?
- 逻辑是否清晰?
- 是否有错误?
`,
  };

  return criteriaMap[paperType];
}

function getPaperTypeName(paperType: PaperType): string {
  const names: Record<PaperType, string> = {
    literature_review: '文献综述',
    experimental_report: '实验报告',
    conference_paper: '会议论文',
    journal_paper: '期刊论文',
    thesis: '学位论文',
  };
  return names[paperType];
}
```

### 3.4 智能体实现

```typescript
// agents/paper-reviewer.agent.ts
import { BaseAgent, AgentType } from './base/base-agent';
import {
  PaperReviewerInput,
  PaperReviewerOutput,
  ReviewCriterion,
  Suggestion,
} from '@/types/paper-reviewer';
import { buildPaperReviewPrompt } from '@/prompts/paper-review.prompt';

export class PaperReviewerAgent extends BaseAgent<
  PaperReviewerInput,
  PaperReviewerOutput
> {
  readonly agentType = AgentType.PAPER_REVIEWER;
  readonly dependencies = [AgentType.PAPER_WRITER];

  protected async run(
    input: PaperReviewerInput,
    sessionId: string
  ): Promise<PaperReviewerOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    await this.logger.info(
      sessionId,
      this.agentType,
      '开始评审论文'
    );

    // 2. 构建Prompt
    const prompt = buildPaperReviewPrompt(
      input.paper,
      input.paperType,
      input.domain
    );

    // 3. 调用DeepSeek进行评审
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个严格且专业的学术论文评审专家,具有丰富的评审经验,能够客观公正地评价论文质量。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3, // 较低温度,保证评审的客观性
        maxTokens: 8192,
        sessionId,
      }
    );

    // 4. 解析结果
    const reviewResults = this.parseJSON<PaperReviewerOutput>(response);

    // 5. 验证评审结果
    this.validateReviewResults(reviewResults);

    // 6. 计算总体评分
    const enhancedResults = this.calculateOverallScore(reviewResults);

    // 7. 确定推荐意见
    const finalResults = this.determineRecommendation(enhancedResults);

    await this.logger.info(
      sessionId,
      this.agentType,
      `评审完成,总分: ${finalResults.overallScore}, 推荐: ${finalResults.recommendation}`
    );

    return finalResults;
  }

  private validateReviewResults(results: PaperReviewerOutput): void {
    if (!results.criteria || results.criteria.length < 5) {
      throw new Error('至少需要5个评审标准');
    }

    if (!results.strengths || results.strengths.length < 2) {
      throw new Error('至少需要2个优势');
    }

    if (!results.weaknesses || results.weaknesses.length < 2) {
      throw new Error('至少需要2个不足');
    }

    if (!results.suggestions || results.suggestions.length < 3) {
      throw new Error('至少需要3条改进建议');
    }

    if (!results.summaryComment || results.summaryComment.length < 100) {
      throw new Error('总结性评语过短');
    }
  }

  private calculateOverallScore(results: PaperReviewerOutput): PaperReviewerOutput {
    // 计算各项评分的平均值
    const criteriaScores = results.criteria.map(c => c.score);
    const averageScore = criteriaScores.reduce((sum, score) => sum + score, 0) / criteriaScores.length;

    // 转换为百分制
    const overallScore = parseFloat((averageScore * 10).toFixed(1));

    return {
      ...results,
      overallScore,
    };
  }

  private determineRecommendation(
    results: PaperReviewerOutput
  ): PaperReviewerOutput {
    let recommendation: 'accept' | 'minor_revision' | 'major_revision' | 'reject';

    // 根据总分确定推荐意见
    if (results.overallScore >= 85) {
      recommendation = 'accept';
    } else if (results.overallScore >= 70) {
      recommendation = 'minor_revision';
    } else if (results.overallScore >= 50) {
      recommendation = 'major_revision';
    } else {
      recommendation = 'reject';
    }

    // 根据高优先级建议数量调整
    const highPrioritySuggestions = results.suggestions.filter(
      s => s.priority === 'high'
    );

    if (highPrioritySuggestions.length >= 5 && recommendation === 'accept') {
      recommendation = 'minor_revision';
    }

    if (highPrioritySuggestions.length >= 10 && recommendation === 'minor_revision') {
      recommendation = 'major_revision';
    }

    return {
      ...results,
      recommendation,
    };
  }

  protected async validateInput(input: PaperReviewerInput): Promise<void> {
    if (!input.paper) {
      throw new Error('论文是必填项');
    }

    if (!input.paperType) {
      throw new Error('文章类型是必填项');
    }

    if (input.paper.metadata.totalWordCount < 500) {
      throw new Error('论文字数过少,无法评审');
    }
  }
}
```

---

## 4. 测试与验证

### 4.1 结果分析智能体测试

```typescript
// __tests__/agents/result-analyzer.test.ts
import { ResultAnalyzerAgent } from '@/agents/result-analyzer.agent';

describe('ResultAnalyzerAgent', () => {
  it('should analyze experimental results correctly', async () => {
    const agent = new ResultAnalyzerAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        executionResults: {
          stdout: 'Accuracy: 0.942\nF1-Score: 0.940\nPrecision: 0.938\nRecall: 0.942',
          stderr: '',
          exitCode: 0,
          executionTime: 180000,
          metrics: {
            accuracy: 0.942,
            f1_score: 0.940,
            precision: 0.938,
            recall: 0.942,
          },
          plots: [],
          models: [],
        },
        experimentPlan: {
          researchHypothesis: '通过引入多头注意力机制,可以提升文本分类准确率',
          methodology: '基于BERT的多头注意力分类模型',
          datasets: [{ name: 'IMDB', source: 'Stanford', size: 50000, preprocessing: [] }],
          model: {
            architecture: 'BERT + Multi-head Attention',
            hyperparameters: {},
            trainingStrategy: 'AdamW优化器',
          },
          evaluationMetrics: ['Accuracy', 'F1-Score', 'Precision', 'Recall'],
          baseline: ['BERT-base', 'TextCNN', 'BiLSTM'],
          expectedResults: '预期准确率达到94%以上',
          timeline: [],
        },
        selectedIdea: {
          ideaId: 'idea_1',
          title: '基于多头注意力机制的文本分类方法',
          description: '...',
          noveltyStrategy: 'integration',
          noveltyScore: 0.8,
          feasibilityScore: 0.75,
          supportingEvidence: [],
          experimentalApproach: '...',
          estimatedTime: 60,
          risks: [],
        },
      },
      'test-session'
    );

    expect(result.output.summary).toBeDefined();
    expect(result.output.findings.length).toBeGreaterThanOrEqual(2);
    expect(result.output.comparisons.length).toBeGreaterThanOrEqual(1);
    expect(result.output.visualizations.length).toBeGreaterThanOrEqual(1);
  });

  it('should validate experimental results', async () => {
    const agent = new ResultAnalyzerAgent(deepseek, logger, outputManager);

    await expect(
      agent.execute(
        {
          executionResults: {
            stdout: '',
            stderr: 'Error occurred',
            exitCode: 1, // 执行失败
            executionTime: 0,
            metrics: {},
            plots: [],
            models: [],
          },
          experimentPlan: mockPlan,
          selectedIdea: mockIdea,
        },
        'test-session'
      )
    ).rejects.toThrow('代码执行失败,无法分析结果');
  });
});
```

### 4.2 论文撰写智能体测试

```typescript
// __tests__/agents/paper-writer.test.ts
import { PaperWriterAgent } from '@/agents/paper-writer.agent';

describe('PaperWriterAgent', () => {
  it('should generate complete conference paper', async () => {
    const agent = new PaperWriterAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        paperType: 'conference_paper',
        domain: 'computer_science',
        requirements: mockRequirements,
        structuredPapers: mockPapers,
        selectedIdea: mockIdea,
        experimentPlan: mockPlan,
        executionResults: mockExecution,
        analysisResults: mockAnalysis,
        wordCountTarget: 6000,
      },
      'test-session'
    );

    expect(result.output.title).toBeDefined();
    expect(result.output.abstract).toBeDefined();
    expect(result.output.abstract.length).toBeGreaterThan(100);
    expect(result.output.sections.length).toBeGreaterThanOrEqual(5);
    expect(result.output.references.length).toBeGreaterThanOrEqual(5);
    expect(result.output.metadata.totalWordCount).toBeGreaterThan(1000);
    expect(result.output.latex).toBeDefined();
    expect(result.output.markdown).toBeDefined();
  });

  it('should generate different structures for different paper types', async () => {
    const agent = new PaperWriterAgent(deepseek, logger, outputManager);

    // 会议论文
    const conferencePaper = await agent.execute(
      { ...mockInput, paperType: 'conference_paper' },
      'test-session-1'
    );

    // 期刊论文
    const journalPaper = await agent.execute(
      { ...mockInput, paperType: 'journal_paper' },
      'test-session-2'
    );

    // 期刊论文应该有更多章节和更长的内容
    expect(journalPaper.output.sections.length).toBeGreaterThan(
      conferencePaper.output.sections.length
    );
    expect(journalPaper.output.metadata.totalWordCount).toBeGreaterThan(
      conferencePaper.output.metadata.totalWordCount
    );
  });

  it('should include proper citations', async () => {
    const agent = new PaperWriterAgent(deepseek, logger, outputManager);

    const result = await agent.execute(mockInput, 'test-session');

    // 检查是否有引用
    expect(result.output.references.length).toBeGreaterThan(0);

    // 检查引用格式
    result.output.references.forEach(ref => {
      expect(ref.authors).toBeDefined();
      expect(ref.title).toBeDefined();
      expect(ref.year).toBeDefined();
      expect(ref.venue).toBeDefined();
    });
  });
});
```

### 4.3 论文评审智能体测试

```typescript
// __tests__/agents/paper-reviewer.test.ts
import { PaperReviewerAgent } from '@/agents/paper-reviewer.agent';

describe('PaperReviewerAgent', () => {
  it('should review paper and provide comprehensive feedback', async () => {
    const agent = new PaperReviewerAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        paper: mockPaper,
        paperType: 'conference_paper',
        domain: 'computer_science',
      },
      'test-session'
    );

    expect(result.output.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.output.overallScore).toBeLessThanOrEqual(100);
    expect(result.output.recommendation).toMatch(/accept|minor_revision|major_revision|reject/);
    expect(result.output.criteria.length).toBeGreaterThanOrEqual(5);
    expect(result.output.strengths.length).toBeGreaterThanOrEqual(2);
    expect(result.output.weaknesses.length).toBeGreaterThanOrEqual(2);
    expect(result.output.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(result.output.summaryComment).toBeDefined();
  });

  it('should score each criterion between 0-10', async () => {
    const agent = new PaperReviewerAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        paper: mockPaper,
        paperType: 'conference_paper',
        domain: 'computer_science',
      },
      'test-session'
    );

    result.output.criteria.forEach(criterion => {
      expect(criterion.score).toBeGreaterThanOrEqual(0);
      expect(criterion.score).toBeLessThanOrEqual(10);
      expect(criterion.comment).toBeDefined();
      expect(criterion.comment.length).toBeGreaterThan(20);
    });
  });

  it('should categorize suggestions by priority', async () => {
    const agent = new PaperReviewerAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        paper: mockPaper,
        paperType: 'conference_paper',
        domain: 'computer_science',
      },
      'test-session'
    );

    const priorities = result.output.suggestions.map(s => s.priority);
    expect(priorities.some(p => p === 'high')).toBe(true);
    expect(priorities.some(p => p === 'medium' || p === 'low')).toBe(true);

    result.output.suggestions.forEach(suggestion => {
      expect(suggestion.section).toBeDefined();
      expect(suggestion.issue).toBeDefined();
      expect(suggestion.suggestion).toBeDefined();
      expect(['high', 'medium', 'low']).toContain(suggestion.priority);
      expect(['content', 'structure', 'writing', 'citation']).toContain(suggestion.type);
    });
  });

  it('should determine recommendation based on overall score', async () => {
    const agent = new PaperReviewerAgent(deepseek, logger, outputManager);

    const result = await agent.execute(
      {
        paper: mockPaper,
        paperType: 'conference_paper',
        domain: 'computer_science',
      },
      'test-session'
    );

    const { overallScore, recommendation } = result.output;

    if (overallScore >= 85) {
      expect(recommendation).toBe('accept');
    } else if (overallScore >= 70) {
      expect(['accept', 'minor_revision']).toContain(recommendation);
    } else if (overallScore >= 50) {
      expect(['minor_revision', 'major_revision']).toContain(recommendation);
    } else {
      expect(['major_revision', 'reject']).toContain(recommendation);
    }
  });
});
```

### 4.4 集成测试 - 完整流水线

```typescript
// __tests__/integration/full-pipeline.test.ts
import { AgentCoordinator } from '@/services/agent-coordinator';

describe('Full Agent Pipeline Integration', () => {
  it('should execute all 9 agents from start to finish', async () => {
    const coordinator = new AgentCoordinator();
    const sessionId = 'integration-test-full-pipeline';

    // 执行完整流水线
    const result = await coordinator.executeFullWorkflow(
      {
        researchTopic: '基于Transformer的中文文本分类方法研究',
        paperType: 'conference_paper',
        domain: 'computer_science',
        wordCountTarget: 6000,
      },
      sessionId
    );

    // 验证每个智能体的输出
    expect(result.requirements).toBeDefined();
    expect(result.papers).toBeDefined();
    expect(result.papers.length).toBeGreaterThan(0);
    expect(result.structuredPapers).toBeDefined();
    expect(result.ideas).toBeDefined();
    expect(result.selectedIdea).toBeDefined();
    expect(result.experimentPlan).toBeDefined();
    expect(result.executionResults).toBeDefined();
    expect(result.executionResults.exitCode).toBe(0);
    expect(result.analysisResults).toBeDefined();
    expect(result.paperDraft).toBeDefined();
    expect(result.paperDraft.metadata.totalWordCount).toBeGreaterThan(1000);
    expect(result.reviewResults).toBeDefined();
    expect(result.reviewResults.overallScore).toBeGreaterThan(0);

    // 验证人机交互记录
    expect(result.interactionHistory.length).toBeGreaterThanOrEqual(3);

    // 验证最终状态
    expect(result.status).toBe('completed');
  }, 3600000); // 1小时超时

  it('should handle errors gracefully and provide recovery options', async () => {
    const coordinator = new AgentCoordinator();
    const sessionId = 'integration-test-error-handling';

    // 模拟代码执行失败
    const result = await coordinator.executePartialWorkflow(
      {
        researchTopic: '不可行的研究主题',
        paperType: 'conference_paper',
      },
      sessionId,
      [
        'requirements_analyzer',
        'literature_retriever',
        'paper_reader',
        'idea_generator',
        'experiment_designer',
        'code_executor',
      ]
    );

    // 验证错误处理
    if (result.status === 'failed') {
      expect(result.error).toBeDefined();
      expect(result.suggestedFix).toBeDefined();
      expect(result.retryable).toBe(true);
    }
  }, 1800000); // 30分钟超时
});
```

---

## 总结

本文档提供了最后3个智能体的完整实现方案:

1. ✅ **结果分析智能体**: 统计分析、对比研究、可视化建议、发现总结
2. ✅ **论文撰写智能体**: 结构设计、内容生成、引用管理、LaTeX/Markdown导出
3. ✅ **论文评审智能体**: 多维度评分、优缺点分析、改进建议、推荐意见

**核心特性**:

- 📊 **深度分析**: 结果分析智能体提供统计显著性检验和可视化建议
- ✍️ **专业写作**: 论文撰写智能体支持5种文章类型,自动生成LaTeX和Markdown
- 🔍 **严格评审**: 论文评审智能体从8个维度评估论文,提供详细反馈
- 🔄 **迭代优化**: 评审结果可用于论文修改,支持多轮迭代
- 📈 **质量保障**: 完整的测试覆盖,确保每个智能体的输出质量

**智能体全览** (9个智能体全部完成):

1. ✅ Requirements Analyzer - 需求分析智能体
2. ✅ Literature Retriever - 文献检索智能体
3. ✅ Paper Reader - 深度研读智能体
4. ✅ Idea Generator - Idea生成智能体
5. ✅ Experiment Designer - 实验设计智能体
6. ✅ Code Executor - 代码执行智能体
7. ✅ **Result Analyzer - 结果分析智能体** (本文档)
8. ✅ **Paper Writer - 论文撰写智能体** (本文档)
9. ✅ **Paper Reviewer - 论文评审智能体** (本文档)

**系统能力**:

- 🎯 **端到端自动化**: 从研究主题到专业论文的全流程自动化
- 🤖 **智能协作**: 9个专业智能体无缝协作
- 👤 **人在回路**: 关键决策点支持人工确认
- 📝 **多类型支持**: 支持5种学术文章类型
- 🌍 **多学科适配**: 可适配6个学科领域
- 🔬 **科研闭环**: 从文献分析到实验执行到论文产出的完整闭环

**下一步**:
- 📖 阅读 [09-质量保障系统开发.md](./09-质量保障系统开发.md) 了解质量保障机制
- 📖 阅读 [10-安全机制开发.md](./10-安全机制开发.md) 了解安全防护措施

---

**文档版本**: v1.0.0
**最后更新**: 2025-12-27
**维护者**: AI科学家助手开发团队
