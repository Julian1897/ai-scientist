/**
 * 实验设计智能体 - 类型定义
 */

import { Idea } from './idea-generator';
import { Domain } from './session';

/**
 * 实验设计智能体输入
 */
export interface ExperimentDesignerInput {
  selectedIdea: Idea;
  domain: Domain;
  researchTopic: string;
}

/**
 * 实验计划
 */
export interface ExperimentPlan {
  researchHypothesis: string;      // 研究假设
  methodology: string;              // 方法论
  datasets: string[];               // 所需数据集
  baselineMethods: string[];        // 基线方法
  evaluationMetrics: string[];      // 评估指标
  codeOutline: string;              // 代码大纲
  expectedResults: string;          // 预期结果
  potentialChallenges: string[];    // 潜在挑战
}

/**
 * 实验设计智能体输出
 */
export interface ExperimentDesignerOutput {
  experimentPlan: ExperimentPlan;
}
