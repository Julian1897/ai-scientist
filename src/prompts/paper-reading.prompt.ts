/**
 * 深度研读智能体 - Prompt模板
 */

import { Paper } from '@/types/agent';

export function buildPaperReadingPrompt(
  papers: Paper[],
  researchTopic: string
): string {
  const paperList = papers.map((paper, idx) => `
${idx + 1}. **${paper.title}**
   - 作者: ${paper.authors.slice(0, 3).join(', ')}${paper.authors.length > 3 ? ' 等' : ''}
   - 年份: ${paper.year}
   - 摘要: ${paper.abstract.substring(0, 500)}
`).join('\n');

  return `# 深度文献研读任务

你是一个专业的学术文献分析专家,请深度分析以下${papers.length}篇论文。

## 研究主题
${researchTopic}

## 论文列表
${paperList}

## 任务要求

对每篇论文进行**简洁但准确**的分析,提取以下信息:

1. **summary**: 核心内容总结(100字以内,简洁)
2. **methodology**: 研究方法(1-2句话)
3. **contributions**: 主要贡献(2-3个要点)
4. **limitations**: 局限性(1-2个要点)
5. **futureWork**: 未来方向(1-2个要点)
6. **relevanceScore**: 相关性评分(0-1)

然后生成:
- **literatureSummary**: 整体文献综述(300字以内)
- **researchGaps**: 研究空白(3-5个,每个30字以内)

## 输出格式

请严格按照以下JSON格式返回(确保完整,不要截断):

\`\`\`json
{
  "structuredPapers": [
    {
      "paperId": "paper_1",
      "title": "论文标题",
      "summary": "简洁总结",
      "methodology": "研究方法",
      "contributions": ["贡献1", "贡献2"],
      "limitations": ["局限1"],
      "futureWork": ["方向1"],
      "relevanceScore": 0.9
    }
  ],
  "literatureSummary": "整体文献综述...",
  "researchGaps": ["空白1", "空白2", "空白3"]
}
\`\`\`

**重要提醒**:
1. 保持描述简洁,避免冗长
2. 确保JSON格式完整且正确
3. 必须包含所有论文的分析
4. 不要添加任何JSON之外的文字

请开始分析并返回完整的JSON结果。`;
}
