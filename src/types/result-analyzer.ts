/**
 * 结果分析智能体 - 类型定义
 */

import { ExecutionResult } from './code-executor';
import { ExperimentPlan } from './experiment-designer';

/**
 * 结果分析智能体输入
 */
export interface ResultAnalyzerInput {
  executionResults: ExecutionResult;  // 改为 executionResults 以匹配工作流
  experimentPlan: ExperimentPlan;
  researchTopic?: string;  // 可选的研究主题
}

/**
 * 发现
 */
export interface Finding {
  title: string;
  description: string;
  evidence: string[];
  significance: 'high' | 'medium' | 'low';
}

/**
 * 结果分析智能体输出
 */
export interface ResultAnalyzerOutput {
  summary: string;              // 结果总结
  findings: Finding[];          // 关键发现
  interpretation: string;       // 结果解释
  comparison: string;           // 与基线对比
  limitations: string[];        // 局限性
}
