import { AgentType } from './session';

// 智能体执行状态
export type AgentExecutionStatus = 'pending' | 'running' | 'completed' | 'failed' | 'awaiting_interaction';

// Token使用统计
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

// 智能体输出元数据
export interface AgentOutputMetadata {
  timestamp: number;
  status: AgentExecutionStatus;
  executionTime: number;  // 执行时间(毫秒)
  tokenUsage: TokenUsage;
  cost: number;           // 成本(美元)
  retryCount: number;
  error?: string;         // 错误信息(如果失败)
}

// 智能体输出接口(泛型)
export interface AgentOutput<T = any> {
  output: T;
  metadata: AgentOutputMetadata;
}

// 需求分析输出
export interface RequirementsOutput {
  domain: string;
  keywords: string[];
  researchPlan: {
    steps: string[];
    estimatedTime: number;
    requiredAgents: AgentType[];
  };
  interactionPoints: string[];
}

// 文献检索输出
export interface LiteratureOutput {
  papers: Paper[];
  totalCount: number;
  searchQuery: string;
}

// 论文数据
export interface Paper {
  paperId: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  abstract: string;
  citationCount: number;
  url?: string;
  doi?: string;
}

// Idea生成输出
export interface IdeaOutput {
  ideas: Idea[];
}

export interface Idea {
  ideaId: string;
  title: string;
  description: string;
  noveltyScore: number;    // 0-1
  feasibilityScore: number; // 0-1
  strategy: 'novel' | 'extension' | 'integration' | 'optimization';
  supportingPapers: string[];
  experimentPlan: string;
  estimatedTime: number;
  risks: string[];
}

// 实验设计输出
export interface ExperimentOutput {
  researchHypothesis: string;
  methodology: string;
  dataRequirements: string[];
  codeOutline: string;
  expectedResults: string;
}

// 代码执行输出
export interface CodeExecutionOutput {
  code: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTime: number;
  results: any;
}

// 结果分析输出
export interface ResultAnalysisOutput {
  summary: string;
  findings: string[];
  figures: any[];
  tables: any[];
  interpretation: string;
}

// 论文撰写输出
export interface PaperWritingOutput {
  paper: FullPaper;
  wordCount: number;
}

export interface FullPaper {
  id: string;
  title: string;
  abstract: string;
  keywords: string[];
  sections: PaperSection[];
  references: Reference[];
  figures: Figure[];
  tables: Table[];
  metadata: PaperMetadata;
}

export interface PaperSection {
  id: string;
  name: string;
  order: number;
  content: string;
  wordCount: number;
  subsections?: PaperSection[];
}

export interface Reference {
  id: string;
  authors: string[];
  title: string;
  venue: string;
  year: number;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
}

export interface Figure {
  id: string;
  caption: string;
  data: any;
}

export interface Table {
  id: string;
  caption: string;
  headers: string[];
  rows: any[][];
}

export interface PaperMetadata {
  totalWordCount: number;
  citationCount: number;
  figureCount: number;
  tableCount: number;
  domain: string;
  qualityScore?: number;
}

// 论文评审输出
export interface PaperReviewOutput {
  overallScore: number;    // 0-10
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  hallucinationFlags: HallucinationFlag[];
  passed: boolean;
}

export interface HallucinationFlag {
  type: 'non_existent_citation' | 'numerical_mismatch' | 'unsupported_claim';
  severity: 'critical' | 'warning' | 'info';
  location: string;
  message: string;
  suggestion: string;
}
