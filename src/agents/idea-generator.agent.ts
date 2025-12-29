/**
 * Idea生成智能体
 * 负责基于文献分析生成创新性研究方向
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  IdeaGeneratorInput,
  IdeaGeneratorOutput,
} from '@/types/idea-generator';
import { DeepSeekClient } from '@/lib/deepseek';

/**
 * Idea生成智能体类
 */
export class IdeaGeneratorAgent extends BaseAgent<
  IdeaGeneratorInput,
  IdeaGeneratorOutput
> {
  readonly agentType = AgentType.IDEA_GENERATOR;
  readonly dependencies = [
    AgentType.REQUIREMENTS_ANALYZER,
    AgentType.LITERATURE_RETRIEVER,
    AgentType.PAPER_READER,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: IdeaGeneratorInput,
    sessionId: string
  ): Promise<IdeaGeneratorOutput> {
    // 验证输入
    if (!input.researchTopic) {
      throw new Error('researchTopic is required');
    }
    if (!input.domain) {
      throw new Error('domain is required');
    }
    if (!input.researchGaps || input.researchGaps.length === 0) {
      throw new Error('researchGaps is required and must not be empty');
    }
    if (!input.literatureSummary) {
      throw new Error('literatureSummary is required');
    }

    const ideaCount = input.ideaCount || 10;

    const prompt = this.buildPrompt(input, ideaCount);

    // 调试信息
    console.log(`[IDEA_GENERATOR] literatureSummary length:`, input.literatureSummary?.length || 0);
    console.log(`[IDEA_GENERATOR] researchGaps count:`, input.researchGaps?.length || 0);
    console.log(`[IDEA_GENERATOR] structuredPapers count:`, input.structuredPapers?.length || 0);
    console.log(`[IDEA_GENERATOR] Requesting ${ideaCount} ideas...`);

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content:
            '你是一个富有创造力的科研Idea生成专家,擅长从文献分析中识别研究机会并生成创新性研究方向。请严格按照JSON格式返回结果。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.8, // 较高温度,鼓励创新
        maxTokens: 4096,
        sessionId,
      }
    );

    console.log(`[IDEA_GENERATOR] DeepSeek response received, length:`, response.length);
    console.log(`[IDEA_GENERATOR] Response preview:`, response.substring(0, 500));

    const result = this.parseJSON<IdeaGeneratorOutput>(response);

    console.log(`[IDEA_GENERATOR] Parsed ${result.ideas?.length || 0} ideas`);

    // 详细日志：检查每个Idea的字段
    if (result.ideas) {
      for (let i = 0; i < result.ideas.length; i++) {
        const idea = result.ideas[i];
        console.log(`[IDEA_GENERATOR] Idea ${i + 1}:`, {
          ideaId: idea.ideaId,
          title: idea.title?.substring(0, 50),
          supportingEvidenceCount: idea.supportingEvidence?.length || 0,
          risksCount: idea.risks?.length || 0,
        });
      }
    }

    this.validateOutput(result);

    return result;
  }

  private buildPrompt(input: IdeaGeneratorInput, ideaCount: number): string {
    const gaps = (input.researchGaps || []).map((gap, idx) => `${idx + 1}. ${gap}`).join('\n');

    return `# 研究Idea生成任务

基于以下文献分析,生成${ideaCount}个创新性研究方向。

## 研究主题
${input.researchTopic}

## 学科领域
${input.domain}

## 文献综述
${input.literatureSummary}

## 研究空白
${gaps}

## 任务要求

请生成${ideaCount}个创新性研究Idea,每个Idea必须包含以下**所有字段**:
- ideaId: 唯一ID (格式: idea_1, idea_2, ...)
- title: 简洁的Idea标题
- description: 详细描述(2-3句话)
- noveltyStrategy: 创新策略,必须是以下之一: novel, extension, integration, optimization
- noveltyScore: 新颖性评分 (0-1之间的数字,如: 0.75)
- feasibilityScore: 可行性评分 (0-1之间的数字,如: 0.80)
- supportingEvidence: 支持证据数组(至少包含2个相关论文标题或方法名,如: ["论文1", "方法2"])
- experimentalApproach: 实验方案概述(2-3句话)
- estimatedTime: 预计时间(天数,如: 30)
- risks: 潜在风险数组(至少包含1个风险,如: ["风险1", "风险2"])

**特别注意**:
- supportingEvidence必须是包含至少2个字符串的数组,不能为空数组
- risks必须是包含至少1个字符串的数组,不能为空数组
- 评分必须是0到1之间的小数

## 输出格式

请严格按照以下JSON格式返回结果:

\`\`\`json
{
  "ideas": [
    {
      "ideaId": "idea_1",
      "title": "基于注意力机制的视频理解方法",
      "description": "结合Transformer架构和时空注意力机制,提升视频动作识别的准确性。",
      "noveltyStrategy": "extension",
      "noveltyScore": 0.75,
      "feasibilityScore": 0.85,
      "supportingEvidence": ["Video Transformer Network", "TimeSformer"],
      "experimentalApproach": "在UCF-101和Kinetics-400数据集上评估,使用ResNet作为基线。",
      "estimatedTime": 30,
      "risks": ["计算资源需求高", "需要大量标注数据"]
    },
    {
      "ideaId": "idea_2",
      "title": "自监督学习在视频表示中的应用",
      "description": "利用自监督学习从大规模未标注视频中学习通用表示。",
      "noveltyStrategy": "novel",
      "noveltyScore": 0.85,
      "feasibilityScore": 0.7,
      "supportingEvidence": ["SimCLR", "MoCo", "BERT"],
      "experimentalApproach": "使用对比学习框架,在下游任务上进行迁移学习评估。",
      "estimatedTime": 45,
      "risks": ["预训练成本高", "超参数调优困难"]
    }
  ]
}
\`\`\`

**重要**:
1. 必须生成${ideaCount}个Idea(或至少5个)
2. 所有字段都必须存在,不能遗漏
3. noveltyStrategy必须是: novel, extension, integration, optimization 之一
4. 评分必须是0-1之间的小数(如: 0.75)
5. supportingEvidence数组必须包含至少2个元素,如: ["相关论文1", "相关方法2"]
6. risks数组必须包含至少1个元素,如: ["潜在风险1", "潜在风险2"]
7. 只返回JSON对象,不要包含markdown标记或其他文字
8. 确保JSON格式完全正确,可以被JSON.parse()直接解析

现在请开始生成并返回JSON结果。`;
  }

  private validateOutput(output: IdeaGeneratorOutput): void {
    console.log(`[IDEA_GENERATOR] Validating output...`);

    if (!output.ideas) {
      throw new Error('输出缺少ideas字段');
    }

    if (output.ideas.length < 5) {
      throw new Error(`至少需要5个Idea,但只生成了${output.ideas.length}个`);
    }

    // 验证并自动修复每个Idea
    for (let i = 0; i < output.ideas.length; i++) {
      const idea = output.ideas[i];

      // 检查 idea 是否为 null 或 undefined
      if (!idea) {
        throw new Error(`Idea ${i + 1} 为 null 或 undefined`);
      }

      const missingFields = [];

      if (!idea.ideaId) missingFields.push('ideaId');
      if (!idea.title) missingFields.push('title');
      if (!idea.description) missingFields.push('description');
      if (!idea.noveltyStrategy) missingFields.push('noveltyStrategy');
      if (typeof idea.noveltyScore !== 'number') missingFields.push('noveltyScore');
      if (typeof idea.feasibilityScore !== 'number') missingFields.push('feasibilityScore');
      if (!idea.experimentalApproach) missingFields.push('experimentalApproach');

      // 检查并修复 supportingEvidence
      if (!idea.supportingEvidence || idea.supportingEvidence.length === 0) {
        console.warn(`[IDEA_GENERATOR] Idea ${i + 1} (${idea.title || '未知'}) 的 supportingEvidence 为空，自动填充默认值`);
        idea.supportingEvidence = ['相关文献支持该研究方向', '现有理论基础充足'];
      }

      // 检查并修复 risks
      if (!idea.risks || idea.risks.length === 0) {
        console.warn(`[IDEA_GENERATOR] Idea ${i + 1} (${idea.title || '未知'}) 的 risks 为空，自动填充默认值`);
        idea.risks = ['需要充分的实验验证', '可能需要调整研究方案'];
      }

      // 修复评分范围（如果超出0-1）
      if (idea.noveltyScore < 0 || idea.noveltyScore > 1) {
        console.warn(`[IDEA_GENERATOR] Idea ${i + 1} 的 noveltyScore 超出范围，自动调整`);
        idea.noveltyScore = Math.max(0, Math.min(1, idea.noveltyScore));
      }

      if (idea.feasibilityScore < 0 || idea.feasibilityScore > 1) {
        console.warn(`[IDEA_GENERATOR] Idea ${i + 1} 的 feasibilityScore 超出范围，自动调整`);
        idea.feasibilityScore = Math.max(0, Math.min(1, idea.feasibilityScore));
      }

      if (missingFields.length > 0) {
        console.error(`[IDEA_GENERATOR] Idea ${i + 1} 缺少必填字段:`, missingFields);
        console.error(`[IDEA_GENERATOR] Idea ${i + 1} 内容:`, JSON.stringify(idea, null, 2));
        throw new Error(`Idea ${i + 1}缺少必填字段: ${missingFields.join(', ')}`);
      }
    }

    console.log(`[IDEA_GENERATOR] Validation passed for ${output.ideas.length} ideas`);
  }
}
