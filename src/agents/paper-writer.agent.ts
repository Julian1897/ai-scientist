/**
 * 论文撰写智能体
 * 负责撰写完整的学术论文
 */

import { BaseAgent } from './base/base-agent';
import { AgentType } from '@/types/session';
import {
  PaperWriterInput,
  PaperWriterOutput,
} from '@/types/paper-writer';
import { DeepSeekClient } from '@/lib/deepseek';

export class PaperWriterAgent extends BaseAgent<
  PaperWriterInput,
  PaperWriterOutput
> {
  readonly agentType = AgentType.PAPER_WRITER;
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
    input: PaperWriterInput,
    sessionId: string
  ): Promise<PaperWriterOutput> {
    // 如果有大纲，使用大纲作为结构
    if (input.outline) {
      return this.writePaperFromOutline(input, sessionId);
    }

    // 兼容旧版本：如果没有大纲，使用默认结构
    return this.writePaperDefault(input, sessionId);
  }

  /**
   * 根据大纲撰写完整论文
   */
  private async writePaperFromOutline(
    input: PaperWriterInput,
    sessionId: string
  ): Promise<PaperWriterOutput> {
    const outline = input.outline!;

    // 构建发现列表
    const findingsList = input.analysisResults?.findings
      ?.map(f => `- ${f.title}: ${f.description}`)
      .join('\n') || '无';

    // 构建实验结果摘要
    const experimentSummary = input.analysisResults?.summary || '暂无分析结果';

    console.log('[PAPER_WRITER] Writing paper from outline...');

    // 步骤1: 生成论文的基本信息和摘要
    console.log('[PAPER_WRITER] Step 1: Generating basic info...');
    const basicInfo = await this.generateBasicInfo(input, outline, experimentSummary, findingsList, sessionId);

    // 步骤2: 逐个生成章节内容
    console.log('[PAPER_WRITER] Step 2: Generating sections...');
    const sections = [];
    for (let i = 0; i < outline.sections.length; i++) {
      const sectionOutline = outline.sections[i];
      console.log(`[PAPER_WRITER] Generating section ${i + 1}/${outline.sections.length}: ${sectionOutline.name}`);

      const sectionContent = await this.generateSection(
        input,
        sectionOutline,
        basicInfo,
        experimentSummary,
        findingsList,
        sessionId
      );

      sections.push(sectionContent);
    }

    // 步骤3: 生成参考文献
    console.log('[PAPER_WRITER] Step 3: Generating references...');
    const references = await this.generateReferences(input, outline, sessionId);

    // 步骤4: 组装完整论文
    const paperId = `paper_${Date.now()}`;

    // 将executionResults中的plots转换为figures
    const figures = input.executionResults?.plots?.map((plot: any, index: number) => ({
      figureId: `fig${index + 1}`,
      caption: plot.name || `图表 ${index + 1}`,
      path: plot.path || '',
      order: index + 1,
      description: plot.description || '',
    })) || [];

    const paper = {
      id: paperId,
      paperId: paperId,
      type: input.paperType,
      title: basicInfo.title,
      abstract: basicInfo.abstract,
      keywords: basicInfo.keywords,
      sections: sections,
      references: references,
      figures: figures,
      tables: [],
      metadata: {
        totalWordCount: 0,
        citationCount: references.length,
        figureCount: figures.length,
        tableCount: 0,
        domain: input.domain,
      },
    };

    // 计算总字数
    const wordCount = this.calculateWordCount(paper);
    paper.metadata.totalWordCount = wordCount;

    console.log(`[PAPER_WRITER] Generated paper with ${wordCount} words, ${sections.length} sections`);

    return {
      paper,
      wordCount,
    };
  }

  /**
   * 生成论文基本信息（标题、摘要、关键词）
   */
  private async generateBasicInfo(
    input: PaperWriterInput,
    outline: any,
    experimentSummary: string,
    findingsList: string,
    sessionId: string
  ): Promise<{ title: string; abstract: string; keywords: string[] }> {
    const prompt = `# 论文基本信息生成

请基于以下大纲，生成论文的标题、摘要和关键词。

## 研究主题
${input.researchTopic}

## 大纲标题
${outline.title}

## 大纲摘要
${outline.abstract}

## 大纲关键词
${outline.keywords.join('、')}

## 输出格式
严格按照以下JSON格式输出:

\`\`\`json
{
  "title": "论文标题（与大纲保持一致或稍作优化）",
  "abstract": "200-250字的详细摘要，包含研究背景、方法、主要发现和结论",
  "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5"]
}
\`\`\`

直接输出JSON对象，不要用markdown代码块标记:`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术论文撰写专家。请严格按照JSON格式输出。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.6,
        maxTokens: 1024,
        sessionId,
        timeout: 180000,
      }
    );

    const result = this.parseJSON<any>(response);
    return {
      title: result.title || outline.title,
      abstract: result.abstract || outline.abstract,
      keywords: result.keywords || outline.keywords,
    };
  }

  /**
   * 生成单个章节内容
   */
  private async generateSection(
    input: PaperWriterInput,
    sectionOutline: any,
    basicInfo: any,
    experimentSummary: string,
    findingsList: string,
    sessionId: string
  ): Promise<any> {
    const subsectionsText = sectionOutline.subsections && sectionOutline.subsections.length > 0
      ? `\n子章节:\n${sectionOutline.subsections.map((s: any) => `  - ${s.name}: ${s.description}`).join('\n')}`
      : '';

    // 特殊处理：参考文献章节不需要AI生成，直接使用已有的references
    const isReferencesSection = sectionOutline.name.includes('参考文献') ||
                             sectionOutline.name.includes('References') ||
                             sectionOutline.name.includes('reference');

    if (isReferencesSection) {
      console.log(`[PAPER_WRITER] Generating references section (using pre-generated references)`);
      // 参考文献章节内容简单，直接组装
      const content = '本论文引用了以下相关文献，为研究提供了理论基础和方法支持。\n\n';
      // 注意：这里不需要实际内容，因为参考文献列表会在最后单独显示
      return {
        sectionId: `sec${sectionOutline.order}`,
        name: sectionOutline.name,
        order: sectionOutline.order,
        content: '本论文引用了相关领域的学术文献，为研究提供了理论支撑和背景介绍。具体参考文献列表见论文末尾。',
        wordCount: 50,
      };
    }

    // 构建图表信息（如果有）
    const plotsInfo = input.executionResults?.plots && input.executionResults.plots.length > 0
      ? `\n\n## 可用图表\n${input.executionResults.plots.map((p: any, i: number) =>
          `图表${i + 1}: ${p.name}\n描述: ${p.description}`
        ).join('\n\n')}\n\n提示：在适当位置引用这些图表，使用 "如图表X所示" 或 "见图表X" 的方式。`
      : '';

    const prompt = `# 论文章节撰写

请撰写以下章节的完整内容。

## 章节信息
章节序号: ${sectionOutline.order}
章节名称: ${sectionOutline.name}
目标字数: ${sectionOutline.estimatedWords}字
描述: ${sectionOutline.description}
${subsectionsText}

## 论文基本信息
标题: ${basicInfo.title}
摘要: ${basicInfo.abstract}

## 实验结果
${experimentSummary}

主要发现:
${findingsList}
${plotsInfo}

## 撰写要求
1. 内容充实详细，达到目标字数
2. 使用学术化、专业化的语言
3. 逻辑清晰，层次分明
4. 符合学术规范
5. 如果是"实验"或"结果"相关章节，务必在适当位置引用图表
6. 图表引用格式："如图表1所示"或"见图表1，模型性能..."

## 输出格式
严格按照以下JSON格式输出:

\`\`\`json
{
  "sectionId": "sec${sectionOutline.order}",
  "name": "${sectionOutline.name}",
  "order": ${sectionOutline.order},
  "content": "完整的章节内容，详细充实。不要使用markdown标记符号（如*、#、-等），直接用纯文本描述。",
  "wordCount": 实际字数
}
\`\`\`

直接输出JSON对象，不要用markdown代码块标记:`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术论文撰写专家。请严格按照JSON格式输出，确保内容充实详细。不要在内容中使用markdown标记符号（如*、#、-等），使用纯文本表达。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.7,
        maxTokens: 4096, // 每个章节最多4096 tokens
        sessionId,
        timeout: 300000,
      }
    );

    const result = this.parseJSON<any>(response);
    return result;
  }

  /**
   * 生成参考文献
   */
  private async generateReferences(
    input: PaperWriterInput,
    outline: any,
    sessionId: string
  ): Promise<any[]> {
    const prompt = `# 参考文献生成

请为以下论文主题生成5-8个相关的参考文献。

## 研究主题
${input.researchTopic}

## 学科领域
${input.domain}

## 参考文献要求
1. 生成真实的、相关的学术文献
2. 包含经典的和最新的研究
3. 涵盖理论、方法和应用
4. 格式规范

## 输出格式
严格按照以下JSON格式输出:

\`\`\`json
{
  "references": [
    {
      "refId": "ref1",
      "authors": ["作者1", "作者2"],
      "title": "论文标题",
      "venue": "会议/期刊名称",
      "year": 2023,
      "doi": "DOI号（可选）"
    }
  ]
}
\`\`\`

直接输出JSON对象，不要用markdown代码块标记:`;

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术文献专家。请严格按照JSON格式输出。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.5,
        maxTokens: 2048,
        sessionId,
        timeout: 180000,
      }
    );

    const result = this.parseJSON<any>(response);
    return result.references || [];
  }

  /**
   * 默认论文撰写（没有大纲的情况）
   */
  private async writePaperDefault(
    input: PaperWriterInput,
    sessionId: string
  ): Promise<PaperWriterOutput> {
    // 构建发现列表
    const findingsList = input.analysisResults?.findings
      ?.map(f => `- ${f.title}: ${f.description}`)
      .join('\n') || '无';

    // 构建研究Idea描述
    const ideaDescription = input.selectedIdea
      ? `## 研究Idea\n标题: ${input.selectedIdea.title}\n描述: ${input.selectedIdea.description}\n`
      : '';

    const prompt = `# 学术论文撰写任务

撰写一篇简洁的学术论文。

## 研究主题
${input.researchTopic}

## 文章类型
${input.paperType}

## 学科领域
${input.domain}

${ideaDescription}
## 结果分析
${input.analysisResults?.summary || '暂无分析结果'}

主要发现:
${findingsList}

## 任务要求

撰写一篇精简的学术论文,包含以下部分:

1. **Title** - 简洁明确的标题
2. **Abstract** - 摘要(150-200字,包含研究背景、方法、主要结论)
3. **Introduction** - 引言(简要介绍研究背景和问题)
4. **Related Work** - 相关工作(简要综述)
5. **Methodology** - 方法论(清晰描述实验方法)
6. **Experiments** - 实验(描述实验设置和数据集)
7. **Results** - 结果(呈现实验结果和分析)
8. **Discussion** - 讨论(解释结果的意义)
9. **Conclusion** - 结论(总结工作和未来方向)
10. **References** - 参考文献(3-5个关键文献)

## 重要要求

- 每个章节内容简洁精炼,控制在200-400字
- 总字数控制在3000-5000字
- 使用学术化、专业化的语言
- 逻辑清晰、结构完整
- 符合学术规范

## 输出格式

严格按照以下JSON格式输出(不要添加任何其他文字):

\`\`\`json
{
  "paper": {
    "paperId": "paper_${Date.now()}",
    "type": "${input.paperType}",
    "title": "论文标题",
    "abstract": "摘要内容",
    "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5"],
    "sections": [
      {
        "sectionId": "sec1",
        "name": "Introduction",
        "order": 1,
        "content": "引言内容...",
        "wordCount": 300
      },
      {
        "sectionId": "sec2",
        "name": "Related Work",
        "order": 2,
        "content": "相关工作内容...",
        "wordCount": 350
      }
    ],
    "references": [
      {
        "refId": "ref1",
        "authors": ["作者1", "作者2"],
        "title": "论文标题",
        "venue": "会议/期刊名称",
        "year": 2024
      }
    ],
    "figures": [],
    "tables": [],
    "metadata": {
      "totalWordCount": 4000,
      "citationCount": 5,
      "figureCount": 0,
      "tableCount": 0
    }
  }
}
\`\`\`

现在请直接输出JSON(不要用\`\`\`json包裹):`;

    console.log('[PAPER_WRITER] Starting paper generation...');

    const startTime = Date.now();

    const response = await this.callDeepSeek(
      [
        {
          role: 'system',
          content: '你是一个专业的学术论文撰写专家。请严格按照JSON格式输出，不要添加markdown代码块标记。直接输出JSON对象。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        temperature: 0.5,
        maxTokens: 8000, // 增加maxTokens以支持更长输出
        sessionId,
        timeout: 600000, // 10分钟超时
      }
    );

    const duration = Date.now() - startTime;
    console.log(`[PAPER_WRITER] Paper generation completed in ${(duration / 1000).toFixed(2)}s`);

    const result = this.parseJSON<any>(response);

    // 确保 paper 对象有正确的结构
    const paper = result.paper || result;

    // 如果缺少必需字段，提供默认值
    if (!paper.sections || !Array.isArray(paper.sections)) {
      paper.sections = [];
    }
    if (!paper.title) {
      paper.title = input.researchTopic || 'Untitled';
    }
    if (!paper.abstract) {
      paper.abstract = '暂无摘要';
    }
    if (!paper.keywords || !Array.isArray(paper.keywords)) {
      paper.keywords = [];
    }
    if (!paper.references || !Array.isArray(paper.references)) {
      paper.references = [];
    }

    // 将executionResults中的plots转换为figures
    if (!paper.figures || !Array.isArray(paper.figures) || paper.figures.length === 0) {
      paper.figures = input.executionResults?.plots?.map((plot: any, index: number) => ({
        figureId: `fig${index + 1}`,
        caption: plot.name || `图表 ${index + 1}`,
        path: plot.path || '',
        order: index + 1,
        description: plot.description || '',
      })) || [];
    }

    if (!paper.tables) {
      paper.tables = [];
    }
    if (!paper.metadata) {
      paper.metadata = {
        totalWordCount: 0,
        citationCount: paper.references.length,
        figureCount: paper.figures.length,
        tableCount: 0,
      };
    } else {
      paper.metadata.figureCount = paper.figures.length;
    }

    // 计算总字数
    const wordCount = this.calculateWordCount(paper);
    paper.metadata.totalWordCount = wordCount;

    return {
      paper,
      wordCount,
    };
  }

  private calculateWordCount(paper: any): number {
    if (!paper) {
      return 0;
    }

    let total = 0;

    // 计算摘要字数
    if (paper.abstract) {
      total += paper.abstract.split(/\s+/).length;
    }

    // 计算各章节字数
    if (paper.sections && Array.isArray(paper.sections)) {
      paper.sections.forEach((s: any) => {
        if (s && s.content) {
          total += s.content.split(/\s+/).length;
        }
      });
    }

    return total;
  }
}
