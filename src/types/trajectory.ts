/**
 * 轨迹相关类型定义
 */

import { PaperType, Domain } from './session';

/**
 * 成功的研究轨迹
 */
export interface SuccessfulTrajectory {
  sessionId: string;
  domain: Domain;
  paperType: PaperType;
  researchTopic: string;
  qualityScore: number;
  timestamp: number;

  // 完整轨迹数据
  trajectory: TrajectoryData;

  // 元数据
  totalTokens: number;
  totalCost: number;
  executionTime: number; // 总耗时 (ms)
}

/**
 * 轨迹数据结构
 */
export interface TrajectoryData {
  requirements?: any;
  ideas?: any[];
  selectedIdea?: any;
  experimentPlan?: any;
  code?: string;
  results?: any;
  paper?: any;
}

/**
 * 轨迹检索结果
 */
export interface TrajectorySearchResult {
  sessionId: string;
  researchTopic: string;
  qualityScore: number;
  similarity: number;
  trajectory: TrajectoryData;
}
