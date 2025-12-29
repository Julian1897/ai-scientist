/**
 * Idea生成智能体 - 类型定义
 */

import { Domain } from './session';
import { StructuredPaper } from './paper-reader';

/**
 * Idea
 */
export interface Idea {
  ideaId: string;
  title: string;
  description: string;
  noveltyStrategy: 'novel' | 'extension' | 'integration' | 'optimization';
  noveltyScore: number;           // 0-1
  feasibilityScore: number;       // 0-1
  supportingEvidence: string[];   // 支持证据
  experimentalApproach: string;   // 实验方案概述
  estimatedTime: number;          // 预计时间(天)
  risks: string[];                // 潜在风险
}

/**
 * Idea生成智能体输入
 */
export interface IdeaGeneratorInput {
  literatureSummary: string;
  researchGaps: string[];
  structuredPapers: StructuredPaper[];
  domain: Domain;
  researchTopic: string;
  ideaCount?: number;             // Idea数量(默认10)
}

/**
 * Idea生成智能体输出
 */
export interface IdeaGeneratorOutput {
  ideas: Idea[];
}
