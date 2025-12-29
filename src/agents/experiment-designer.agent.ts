/**
 * 实验设计智能体
 * 负责设计详细的实验方案
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  ExperimentDesignerInput,
  ExperimentDesignerOutput,
} from '@/types/experiment-designer';
import { DeepSeekClient } from '@/lib/deepseek';

export class ExperimentDesignerAgent extends BaseAgent<
  ExperimentDesignerInput,
  ExperimentDesignerOutput
> {
  readonly agentType = AgentType.EXPERIMENT_DESIGNER;
  readonly dependencies = [
    AgentType.REQUIREMENTS_ANALYZER,
    AgentType.LITERATURE_RETRIEVER,
    AgentType.PAPER_READER,
    AgentType.IDEA_GENERATOR,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: ExperimentDesignerInput,
    sessionId: string
  ): Promise<ExperimentDesignerOutput> {
    // 验证输入
    if (!input.selectedIdea) {
      throw new Error('selectedIdea is required for experiment design');
    }
    if (!input.selectedIdea.title) {
      throw new Error('selectedIdea.title is required');
    }
    if (!input.domain) {
      throw new Error('domain is required');
    }

    console.log(`[EXPERIMENT_DESIGNER] Designing experiment for idea: ${input.selectedIdea.title}`);

    const prompt = `# 实验方案设计任务

为以下研究Idea设计详细的实验方案。

## 研究Idea
**标题**: ${input.selectedIdea.title}
**描述**: ${input.selectedIdea.description || '暂无描述'}
**领域**: ${input.domain}

## 任务要求

设计包含以下内容的实验方案:
- researchHypothesis: 研究假设
- methodology: 详细方法论
- datasets: 所需数据集
- baselineMethods: 基线方法
- evaluationMetrics: 评估指标
- codeOutline: 代码实现大纲
- expectedResults: 预期结果
- potentialChallenges: 潜在挑战

## 输出格式

**重要**: 请只返回JSON格式的结果，不要添加任何解释性文字、markdown代码块标记或其他内容。

直接返回JSON对象，格式如下：
{
  "researchHypothesis": "...",
  "methodology": "...",
  ...
}

现在请直接输出JSON（不要用\`\`\`json包裹）：`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的实验设计专家,擅长设计科学严谨的实验方案。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.4,
        maxTokens: 3072,
        sessionId,
      }
    );

    console.log('[EXPERIMENT_DESIGNER] DeepSeek response received, length:', response.length);

    // 解析实验计划（DeepSeek返回直接的实验计划字段）
    let experimentPlan: ExperimentDesignerOutput['experimentPlan'];
    try {
      experimentPlan = this.parseJSON<ExperimentDesignerOutput['experimentPlan']>(response);
      console.log('[EXPERIMENT_DESIGNER] JSON parsed successfully:', {
        hasHypothesis: !!experimentPlan.researchHypothesis,
        hasMethodology: !!experimentPlan.methodology,
        hasDatasets: !!experimentPlan.datasets,
      });
    } catch (parseError) {
      console.error('[EXPERIMENT_DESIGNER] JSON parsing failed:', parseError);
      console.error('[EXPERIMENT_DESIGNER] Response preview:', response.substring(0, 500));
      throw new Error(
        `Failed to parse experiment plan from DeepSeek response: ${(parseError as Error).message}`
      );
    }

    // 验证必需字段
    if (!experimentPlan.researchHypothesis) {
      throw new Error('Invalid experiment plan: missing researchHypothesis');
    }
    if (!experimentPlan.methodology) {
      throw new Error('Invalid experiment plan: missing methodology');
    }

    // 包装在正确的结构中
    const result: ExperimentDesignerOutput = {
      experimentPlan,
    };
    return result;
  }
}
