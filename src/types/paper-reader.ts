/**
 * 深度研读智能体 - 类型定义
 */

import { Paper } from './agent';

/**
 * 结构化论文
 */
export interface StructuredPaper {
  paperId: string;
  title: string;
  summary: string;              // 论文摘要总结
  methodology: string;          // 方法论
  contributions: string[];      // 主要贡献
  limitations: string[];        // 局限性
  futureWork: string[];         // 未来工作方向
  relevanceScore: number;       // 相关性评分 (0-1)
}

/**
 * 深度研读智能体输入
 */
export interface PaperReaderInput {
  papers: Paper[];              // 待研读的论文列表
  researchTopic: string;        // 研究主题
  maxPapers?: number;           // 最多研读数量 (默认30)
}

/**
 * 深度研读智能体输出
 */
export interface PaperReaderOutput {
  structuredPapers: StructuredPaper[];  // 结构化论文列表
  literatureSummary: string;            // 整体文献综述
  researchGaps: string[];               // 识别的研究空白
}
