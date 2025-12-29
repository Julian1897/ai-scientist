/**
 * 论文评审智能体
 * 负责评审论文质量并检测幻觉
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  PaperReviewerInput,
  PaperReviewerOutput,
} from '@/types/paper-reviewer';
import { DeepSeekClient } from '@/lib/deepseek';

export class PaperReviewerAgent extends BaseAgent<
  PaperReviewerInput,
  PaperReviewerOutput
> {
  readonly agentType = AgentType.PAPER_REVIEWER;
  readonly dependencies = [
    AgentType.REQUIREMENTS_ANALYZER,
    AgentType.LITERATURE_RETRIEVER,
    AgentType.PAPER_READER,
    AgentType.IDEA_GENERATOR,
    AgentType.EXPERIMENT_DESIGNER,
    AgentType.CODE_EXECUTOR,
    AgentType.RESULT_ANALYZER,
    AgentType.PAPER_WRITER,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: PaperReviewerInput,
    sessionId: string
  ): Promise<PaperReviewerOutput> {
    const paperText = this.extractPaperText(input.paper);

    const prompt = `# 学术论文评审任务

对以下论文进行全面评审。

## 论文信息
**标题**: ${input.paper.title}
**摘要**: ${input.paper.abstract}

## 论文内容
${paperText}

## 评审要求

1. 评估论文质量 (0-10分)
2. 列出优点 (strengths,数组)
3. 列出缺点 (weaknesses,数组)
4. 提供改进建议 (suggestions,数组)
5. 检测潜在幻觉:
   - 不存在的引用
   - 数值不匹配
   - 未支持的声明
6. 判断是否通过评审 (passed, boolean)
7. 详细评审意见 (detailedReview, string)

输出JSON格式,包含:
- overallScore (0-10)
- strengths (数组)
- weaknesses (数组)
- suggestions (数组)
- hallucinationFlags (数组,每个包含type, severity, location, message, suggestion)
- passed (boolean,分数>=7.0才通过)
- detailedReview (string)`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content:
            '你是一个严格的学术论文评审专家,擅长发现论文中的问题并提供建设性反馈。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3,
        maxTokens: 3072,
        sessionId,
      }
    );

    const result = this.parseJSON<PaperReviewerOutput>(response);

    // 确保passed字段的逻辑正确
    if (result.overallScore >= 7.0 && result.hallucinationFlags.length === 0) {
      result.passed = true;
    } else {
      result.passed = false;
    }

    return result;
  }

  private extractPaperText(paper: any): string {
    const sections = paper.sections || [];
    return sections
      .map((s: any) => `## ${s.name}\n${s.content}`)
      .join('\n\n');
  }
}
