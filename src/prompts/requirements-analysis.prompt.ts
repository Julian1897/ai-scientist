/**
 * 需求分析智能体 - Prompt模板
 */

import { PaperType, Domain } from '@/types/session';

/**
 * 构建需求分析Prompt
 */
export function buildRequirementsAnalysisPrompt(
  researchTopic: string,
  paperType: PaperType,
  domain?: Domain
): string {
  const domainHint = domain
    ? `\n用户已指定学科领域: ${domain}`
    : '';

  const paperTypeDescriptions: Record<PaperType, string> = {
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
    },
    {
      "phase": "深度文献研读",
      "description": "深入分析关键文献,提取方法论和研究空白",
      "agent": "paper_reader",
      "estimatedTime": 60
    },
    {
      "phase": "研究方向生成",
      "description": "基于文献分析结果,生成创新性研究方向",
      "agent": "idea_generator",
      "estimatedTime": 30
    },
    {
      "phase": "实验方案设计",
      "description": "设计详细的实验方案和评估指标",
      "agent": "experiment_designer",
      "estimatedTime": 45
    },
    {
      "phase": "代码实现与执行",
      "description": "编写实验代码并执行,收集实验结果",
      "agent": "code_executor",
      "estimatedTime": 120
    },
    {
      "phase": "结果分析与可视化",
      "description": "深度分析实验结果,生成图表和统计分析",
      "agent": "result_analyzer",
      "estimatedTime": 45
    },
    {
      "phase": "论文撰写",
      "description": "撰写完整的学术论文",
      "agent": "paper_writer",
      "estimatedTime": 90
    },
    {
      "phase": "论文评审与修改",
      "description": "评审论文质量,检测幻觉并修改",
      "agent": "paper_reviewer",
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
      "step": "需求确认",
      "type": "confirm_requirements",
      "description": "确认研究主题、领域和文章类型是否正确"
    },
    {
      "step": "Idea选择",
      "type": "select_idea",
      "description": "从生成的多个研究Idea中选择最合适的一个"
    },
    {
      "step": "实验方案审核",
      "type": "review_experiment",
      "description": "审核实验设计方案的可行性和完整性"
    },
    {
      "step": "论文大纲批准",
      "type": "approve_outline",
      "description": "批准论文大纲和章节结构"
    },
    {
      "step": "最终论文评审",
      "type": "review_paper",
      "description": "审核最终论文并决定是否接受"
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
