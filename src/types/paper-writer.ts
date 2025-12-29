/**
 * 论文撰写智能体 - 类型定义
 */

import { PaperType, Domain } from './session';
import { FullPaper } from './agent';
import { ResultAnalyzerOutput } from './result-analyzer';
import { ExperimentPlan } from './experiment-designer';
import { RequirementsAnalyzerOutput } from './requirements-analyzer';
import { Idea } from './idea-generator';

/**
 * 论文撰写智能体输入
 */
export interface PaperWriterInput {
  researchTopic: string;
  paperType: PaperType;
  domain: Domain;
  analysisResults: ResultAnalyzerOutput;  // 改为 analysisResults 以匹配工作流
  experimentPlan: ExperimentPlan;
  selectedIdea?: Idea;
  requirements?: RequirementsAnalyzerOutput;
  outline?: any;  // 论文大纲（可选）
  executionResults?: any;  // 代码执行结果（可选），包含图表信息
}

/**
 * 论文撰写智能体输出
 */
export interface PaperWriterOutput {
  paper: FullPaper;
  wordCount: number;
}
