/**
 * 论文大纲生成智能体
 * 负责基于研究结果生成论文大纲供用户审核
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import { DeepSeekClient } from '@/lib/deepseek';

export interface OutlineGeneratorInput {
  researchTopic: string;
  paperType: string;
  domain: string;
  selectedIdea: any;
  analysisResults?: any;
}

export interface OutlineGeneratorOutput {
  outline: {
    title: string;
    abstract: string;
    keywords: string[];
    sections: Array<{
      sectionId: string;
      name: string;
      order: number;
      description: string;
      estimatedWords: number;
      subsections?: Array<{
        name: string;
        description: string;
      }>;
    }>;
  };
}

export class OutlineGeneratorAgent extends BaseAgent<
  OutlineGeneratorInput,
  OutlineGeneratorOutput
> {
  readonly agentType = AgentType.OUTLINE_GENERATOR;
  readonly dependencies = [
    AgentType.REQUIREMENTS_ANALYZER,
    AgentType.LITERATURE_RETRIEVER,
    AgentType.PAPER_READER,
    AgentType.IDEA_GENERATOR,
    AgentType.EXPERIMENT_DESIGNER,
    AgentType.CODE_EXECUTOR,
    AgentType.RESULT_ANALYZER,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: OutlineGeneratorInput,
    sessionId: string
  ): Promise<OutlineGeneratorOutput> {
    const ideaTitle = input.selectedIdea?.title || input.researchTopic;
    const ideaDescription = input.selectedIdea?.description || '';

    const prompt = `# 论文大纲生成任务

请基于以下研究信息，生成一份详细的论文大纲。

## 研究主题
${input.researchTopic}

## 文章类型
${input.paperType}

## 学科领域
${input.domain}

## 研究Idea
**标题**: ${ideaTitle}
**描述**: ${ideaDescription}

## 实验结果分析
${input.analysisResults?.summary || '暂无分析结果'}

## 任务要求

请生成一份结构完整、逻辑清晰的论文大纲，包含以下部分：

1. **标题** - 简洁明确，体现研究核心
2. **摘要** - 200-250字，概述研究背景、方法、主要发现和结论
3. **关键词** - 5-7个关键词
4. **引言 (Introduction)**
   - 研究背景和动机
   - 问题陈述
   - 研究目标
   - 论文结构
5. **相关工作 (Related Work)**
   - 领域现状综述
   - 现有方法的优缺点
   - 本文的创新点
6. **方法论 (Methodology)**
   - 总体框架
   - 关键技术和算法
   - 实验设置
7. **实验 (Experiments)**
   - 数据集
   - 基线方法
   - 评估指标
   - 实验结果
8. **结果与分析 (Results and Analysis)**
   - 定量分析
   - 定性分析
   - 对比讨论
9. **讨论 (Discussion)**
   - 结果解释
   - 局限性分析
   - 启示
10. **结论 (Conclusion)**
    - 工作总结
    - 未来研究方向
11. **参考文献 (References)** - 预计引用数量

## 输出格式

请严格按照以下JSON格式输出：

\`\`\`json
{
  "outline": {
    "title": "论文标题",
    "abstract": "摘要内容",
    "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5"],
    "sections": [
      {
        "sectionId": "sec1",
        "name": "Introduction",
        "order": 1,
        "description": "引言部分的主要内容说明",
        "estimatedWords": 800,
        "subsections": [
          {
            "name": "研究背景",
            "description": "介绍研究背景和动机"
          }
        ]
      }
    ]
  }
}
\`\`\`

请直接输出JSON对象，不要使用markdown代码块标记。`;

    console.log('[OUTLINE_GENERATOR] Generating outline for:', input.researchTopic);

    const startTime = Date.now();

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术写作顾问，擅长设计高质量的论文大纲。请严格按照JSON格式输出。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.6,
        maxTokens: 4096,
        sessionId,
        timeout: 180000, // 3分钟超时
      }
    );

    const duration = Date.now() - startTime;
    console.log(`[OUTLINE_GENERATOR] Outline generated in ${(duration / 1000).toFixed(2)}s`);

    const result = this.parseJSON<OutlineGeneratorOutput>(response);

    // 验证输出
    if (!result.outline) {
      throw new Error('大纲生成失败：缺少outline字段');
    }

    if (!result.outline.sections || result.outline.sections.length === 0) {
      throw new Error('大纲生成失败：缺少sections字段');
    }

    console.log(`[OUTLINE_GENERATOR] Generated ${result.outline.sections.length} sections`);

    return result;
  }
}
