/**
 * 需求分析智能体
 * 负责识别学科领域、提取关键词和规划研究流程
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  RequirementsAnalyzerInput,
  RequirementsAnalyzerOutput,
} from '@/types/requirements-analyzer';
import { buildRequirementsAnalysisPrompt } from '@/prompts/requirements-analysis.prompt';
import { DeepSeekClient } from '@/lib/deepseek';

/**
 * 需求分析智能体类
 */
export class RequirementsAnalyzerAgent extends BaseAgent<
  RequirementsAnalyzerInput,
  RequirementsAnalyzerOutput
> {
  readonly agentType = AgentType.REQUIREMENTS_ANALYZER;
  readonly dependencies: AgentType[] = []; // 无依赖,是第一个智能体

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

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
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content:
            '你是一个专业的科研需求分析专家,擅长识别研究领域、提取关键词和规划研究流程。请严格按照JSON格式返回结果。',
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

    return result;
  }

  /**
   * 验证输入
   */
  protected async validateInput(input: RequirementsAnalyzerInput): Promise<void> {
    if (!input.researchTopic || input.researchTopic.trim().length < 10) {
      throw new Error('研究主题至少需要10个字符');
    }

    if (!input.paperType) {
      throw new Error('文章类型是必填项');
    }
  }

  /**
   * 验证输出
   */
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
