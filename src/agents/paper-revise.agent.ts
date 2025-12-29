/**
 * 论文修改智能体
 * 负责根据评审意见修改论文，生成最终版本
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import { DeepSeekClient } from '@/lib/deepseek';

export interface PaperReviseInput {
  paper: any;
  reviewResults: any;
  researchTopic: string;
}

export interface PaperReviseOutput {
  revisedPaper: any;
  revisionSummary: string;
  changes: Array<{
    section: string;
    change: string;
  }>;
}

export class PaperReviseAgent extends BaseAgent<PaperReviseInput, PaperReviseOutput> {
  readonly agentType = AgentType.PAPER_REVISE;
  readonly dependencies = [
    AgentType.PAPER_WRITER,
    AgentType.PAPER_REVIEWER,
  ];

  constructor(deepseek: DeepSeekClient) {
    super(deepseek);
  }

  protected async run(
    input: PaperReviseInput,
    sessionId: string
  ): Promise<PaperReviseOutput> {
    const strengths = input.reviewResults?.strengths || [];
    const weaknesses = input.reviewResults?.weaknesses || [];
    const suggestions = input.reviewResults?.suggestions || [];

    const prompt = `# 论文修改任务

请根据评审意见修改论文，生成最终版本。

## 论文标题
${input.paper.title}

## 摘要
${input.paper.abstract}

## 评审意见

### 优点
${strengths.map((s: string) => `- ${s}`).join('\n')}

### 需要改进的地方
${weaknesses.map((w: string) => `- ${w}`).join('\n')}

### 修改建议
${suggestions.map((s: any) => `- **${s.section}**: ${s.suggestion}`).join('\n')}

## 修改要求

1. **保持原有结构和核心内容**
   - 不要改变论文的主要观点和创新点
   - 保持逻辑框架的完整性

2. **针对性改进**
   - 根据评审建议逐项修改
   - 加强论证的说服力
   - 补充必要的解释和说明

3. **提升专业性**
   - 使用更规范的学术表达
   - 完善引用和注释
   - 统一格式和术语

4. **各章节修改重点**
   - 摘要：更加精炼，突出核心贡献
   - 引言：明确研究动机和创新点
   - 方法：详细描述实验设置
   - 结果：清晰呈现数据和分析
   - 讨论：深入解读结果的意义
   - 结论：准确总结工作并展望未来

## 输出格式

请按照以下JSON格式输出修改后的论文：

\`\`\`json
{
  "revisedPaper": {
    "title": "修改后的标题",
    "abstract": "修改后的摘要",
    "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5"],
    "sections": [
      {
        "sectionId": "sec1",
        "name": "Introduction",
        "order": 1,
        "content": "修改后的引言内容...",
        "wordCount": 800
      }
    ],
    "references": [...],
    "metadata": {
      "totalWordCount": 5000,
      "citationCount": 10
    }
  },
  "revisionSummary": "本次修改主要针对以下方面...",
  "changes": [
    {
      "section": "Abstract",
      "change": "精炼了摘要内容，突出核心贡献"
    },
    {
      "section": "Introduction",
      "change": "加强了研究动机的说明"
    }
  ]
}
\`\`\`

请直接输出JSON对象，不要使用markdown代码块标记。`;

    console.log('[PAPER_REVISE] Starting paper revision...');

    const startTime = Date.now();

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术编辑，擅长根据评审意见修改和完善学术论文。请严格按照JSON格式输出。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.5,
        maxTokens: 8192,
        sessionId,
        timeout: 600000, // 10分钟超时
      }
    );

    const duration = Date.now() - startTime;
    console.log(`[PAPER_REVISE] Paper revised in ${(duration / 1000).toFixed(2)}s`);

    const result = this.parseJSON<PaperReviseOutput>(response);

    // 验证输出
    if (!result.revisedPaper) {
      throw new Error('论文修改失败：缺少revisedPaper字段');
    }

    if (!result.revisedPaper.sections || result.revisedPaper.sections.length === 0) {
      throw new Error('论文修改失败：缺少sections字段');
    }

    console.log(`[PAPER_REVISE] Revised ${result.revisedPaper.sections.length} sections`);
    console.log(`[PAPER_REVISE] Changes: ${result.changes?.length || 0}`);

    return result;
  }
}
