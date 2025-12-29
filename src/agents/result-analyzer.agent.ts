/**
 * 结果分析智能体
 * 负责深度分析实验结果
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  ResultAnalyzerInput,
  ResultAnalyzerOutput,
} from '@/types/result-analyzer';
import { DeepSeekClient } from '@/lib/deepseek';

export class ResultAnalyzerAgent extends BaseAgent<
  ResultAnalyzerInput,
  ResultAnalyzerOutput
> {
  readonly agentType = AgentType.RESULT_ANALYZER;
  readonly dependencies = [
    AgentType.REQUIREMENTS_ANALYZER,
    AgentType.LITERATURE_RETRIEVER,
    AgentType.PAPER_READER,
    AgentType.IDEA_GENERATOR,
    AgentType.EXPERIMENT_DESIGNER,
    AgentType.CODE_EXECUTOR,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: ResultAnalyzerInput,
    sessionId: string
  ): Promise<ResultAnalyzerOutput> {
    // 处理evaluationMetrics可能是字符串或数组的情况
    const evaluationMetrics = Array.isArray(input.experimentPlan.evaluationMetrics)
      ? input.experimentPlan.evaluationMetrics.join(', ')
      : input.experimentPlan.evaluationMetrics;

    // 安全地获取 results
    const results = (input.executionResults as any).results || {};

    const prompt = `# 实验结果分析任务

深度分析以下实验结果。

## 实验方案
- 假设: ${input.experimentPlan.researchHypothesis}
- 评估指标: ${evaluationMetrics}
- 研究主题: ${input.researchTopic || '未指定'}

## 执行结果
${JSON.stringify(results, null, 2)}

## 任务要求

提供:
- summary: 结果总结 (100-200字)
- findings: 关键发现 (数组,3-5个,每个包含title, description, evidence, significance)
- interpretation: 结果解释 (200-300字)
- comparison: 与基线对比 (100-200字)
- limitations: 局限性 (3-5条)

输出JSON格式，严格遵循上述结构。`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的结果分析专家,擅长从实验数据中提炼有价值的发现。请严格按照JSON格式输出。',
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

    return this.parseJSON<ResultAnalyzerOutput>(response);
  }
}
