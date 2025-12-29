/**
 * 代码执行智能体 - 类型定义
 */

import { ExperimentPlan } from './experiment-designer';

/**
 * 代码执行智能体输入
 */
export interface CodeExecutorInput {
  experimentPlan: ExperimentPlan;
  researchTopic: string;
}

/**
 * 执行结果
 */
export interface ExecutionResult {
  code: string;                // 生成的代码
  stdout: string;              // 标准输出
  stderr: string;              // 标准错误
  exitCode: number;            // 退出码
  executionTime: number;       // 执行时间(ms)
  results: any;                // 结构化结果
  success: boolean;            // 是否成功
}

/**
 * 代码执行智能体输出
 */
export interface CodeExecutorOutput {
  executionResult: ExecutionResult;
}
