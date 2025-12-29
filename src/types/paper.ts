import { FullPaper } from './agent';

// 论文版本
export interface PaperVersion {
  version: number;
  timestamp: number;
  content: FullPaper;
  wordCount: number;
  changesSummary: string;
  qualityScore: number;
}
