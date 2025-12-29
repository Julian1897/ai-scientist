/**
 * 需求分析智能体 - 类型定义
 */

import { PaperType, Domain, AgentType } from './session';

/**
 * 人机交互类型枚举
 */
export enum InteractionType {
  CONFIRM_REQUIREMENTS = 'confirm_requirements',
  SELECT_IDEA = 'select_idea',
  REVIEW_EXPERIMENT = 'review_experiment',
  APPROVE_OUTLINE = 'approve_outline',
  REVIEW_PAPER = 'review_paper',
}

/**
 * 需求分析智能体输入
 */
export interface RequirementsAnalyzerInput {
  researchTopic: string;       // 研究主题
  paperType: PaperType;         // 文章类型
  domain?: Domain;              // 可选:预设领域
  wordCountTarget?: number;     // 可选:目标字数
  deadline?: string;            // 可选:截止日期
}

/**
 * 研究计划阶段
 */
export interface ResearchPhase {
  phase: string;              // 阶段名称
  description: string;        // 阶段描述
  agent: string;              // 负责的智能体
  estimatedTime: number;      // 预计耗时(分钟)
}

/**
 * 人机交互节点
 */
export interface InteractionPoint {
  step: string;               // 步骤名称
  type: InteractionType;      // 交互类型
  description: string;        // 交互描述
}

/**
 * 需求分析智能体输出
 */
export interface RequirementsAnalyzerOutput {
  // 识别的学科领域
  domain: Domain;

  // 提取的关键词
  keywords: string[];

  // 研究计划
  researchPlan: ResearchPhase[];

  // 智能体执行序列
  agentSequence: AgentType[];

  // 人机交互节点
  interactionPoints: InteractionPoint[];
}
