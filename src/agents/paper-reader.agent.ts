/**
 * 深度研读智能体
 * 负责深度分析文献,提取方法、贡献和研究空白
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  PaperReaderInput,
  PaperReaderOutput,
} from '@/types/paper-reader';
import { buildPaperReadingPrompt } from '@/prompts/paper-reading.prompt';
import { DeepSeekClient } from '@/lib/deepseek';

/**
 * 深度研读智能体类
 */
export class PaperReaderAgent extends BaseAgent<
  PaperReaderInput,
  PaperReaderOutput
> {
  readonly agentType = AgentType.PAPER_READER;
  readonly dependencies = [
    AgentType.REQUIREMENTS_ANALYZER,
    AgentType.LITERATURE_RETRIEVER,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: PaperReaderInput,
    sessionId: string
  ): Promise<PaperReaderOutput> {
    // 1. 验证输入
    await this.validateInput(input);

    // 2. 限制论文数量 - 最多处理5篇，避免响应过长
    const maxPapers = Math.min(input.maxPapers || 5, 5);
    const papersToRead = input.papers.slice(0, maxPapers);

    console.log(`[PAPER_READER] Processing ${papersToRead.length} papers out of ${input.papers.length} total`);

    // 3. 构建Prompt
    const prompt = buildPaperReadingPrompt(papersToRead, input.researchTopic);

    // 4. 调用DeepSeek - 增加maxTokens以支持更长的响应
    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content:
            '你是一个专业的学术文献分析专家,擅长提取论文的核心贡献、方法论和研究空白。请严格按照JSON格式返回结果,确保JSON完整且格式正确。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.3,
        maxTokens: 8192, // 增加到8K以支持更多论文
        sessionId,
      }
    );

    console.log(`[PAPER_READER] DeepSeek response length:`, response.length);

    // 5. 解析JSON结果
    const result = this.parseJSON<PaperReaderOutput>(response);

    console.log(`[PAPER_READER] Parsed ${result.structuredPapers?.length || 0} structured papers`);

    // 6. 验证输出
    this.validateOutput(result);

    return result;
  }

  /**
   * 验证输入
   */
  protected async validateInput(input: PaperReaderInput): Promise<void> {
    if (!input.papers || input.papers.length === 0) {
      throw new Error('至少需要1篇论文');
    }

    if (!input.researchTopic) {
      throw new Error('研究主题是必填项');
    }
  }

  /**
   * 验证输出
   */
  private validateOutput(output: PaperReaderOutput): void {
    if (!output.structuredPapers || output.structuredPapers.length === 0) {
      throw new Error('至少需要1篇结构化论文');
    }

    if (!output.literatureSummary) {
      throw new Error('缺少文献综述');
    }

    if (!output.researchGaps || output.researchGaps.length === 0) {
      throw new Error('至少需要1个研究空白');
    }
  }
}
