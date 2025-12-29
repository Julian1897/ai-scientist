/**
 * 论文评审智能体 - 类型定义
 */

import { FullPaper, HallucinationFlag } from './agent';
import { PaperType } from './session';

/**
 * 论文评审智能体输入
 */
export interface PaperReviewerInput {
  paper: FullPaper;
  researchTopic?: string;
  paperType?: PaperType;
}

/**
 * 论文评审智能体输出
 */
export interface PaperReviewerOutput {
  overallScore: number;           // 总体评分 (0-10)
  strengths: string[];            // 优点
  weaknesses: string[];           // 缺点
  suggestions: string[];          // 改进建议
  hallucinationFlags: HallucinationFlag[];  // 幻觉标记
  passed: boolean;                // 是否通过
  detailedReview: string;         // 详细评审意见
}
