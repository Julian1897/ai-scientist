/**
 * LangGraph工作流状态定义
 * 用于ResearchWorkflow的状态管理
 */

import { AgentType, PaperType, Domain, InteractionType } from './session';

/**
 * 工作流执行状态
 */
export type WorkflowStatus =
  | 'pending'
  | 'analyzing_requirements'
  | 'retrieving_literature'
  | 'reading_papers'
  | 'generating_ideas'
  | 'waiting_idea_selection'
  | 'designing_experiment'
  | 'waiting_experiment_approval'
  | 'executing_code'
  | 'analyzing_results'
  | 'writing_paper'
  | 'reviewing_paper'
  | 'waiting_paper_review'
  | 'completed'
  | 'failed';

/**
 * LangGraph工作流完整状态结构
 */
export interface ResearchWorkflowState {
  // ========== 会话基础信息 ==========
  sessionId: string;
  userId: string;
  researchTopic: string;
  paperType: PaperType;
  domain: Domain;
  wordCountTarget?: number;
  deadline?: string;

  // ========== 智能体输出 ==========
  /** 需求分析智能体输出 */
  requirements?: {
    domain: Domain;
    keywords: string[];
    researchPlan: {
      phase: string;
      description: string;
      agent: string;
      estimatedTime: number;
    }[];
    agentSequence: AgentType[];
    interactionPoints: {
      step: string;
      type: InteractionType;
      description: string;
    }[];
  };

  /** 文献检索智能体输出 */
  papers?: {
    paperId: string;
    title: string;
    authors: string[];
    abstract: string;
    year: number;
    venue: string;
    citationCount: number;
    url: string;
    pdfUrl?: string;
  }[];

  /** 深度研读智能体输出 */
  structuredPapers?: {
    paperId: string;
    title: string;
    summary: string;
    methodology: string;
    contributions: string[];
    limitations: string[];
    futureWork: string[];
    relevanceScore: number;
  }[];

  /** 文献综述 (由深度研读智能体生成) */
  literatureSummary?: string;

  /** 研究空白 (由深度研读智能体识别) */
  researchGaps?: string[];

  /** Idea生成智能体输出 */
  ideas?: {
    ideaId: string;
    title: string;
    description: string;
    noveltyStrategy: 'novel' | 'extension' | 'integration' | 'optimization';
    noveltyScore: number;
    feasibilityScore: number;
    supportingEvidence: string[];
    experimentalApproach: string;
    estimatedTime: number;
    risks: string[];
  }[];

  /** 用户选择的Idea */
  selectedIdea?: any;

  /** 实验设计智能体输出 */
  experimentPlan?: {
    researchHypothesis: string;
    methodology: string;
    datasets: {
      name: string;
      source: string;
      size: number;
      preprocessing: string[];
    }[];
    model: {
      architecture: string;
      hyperparameters: Record<string, any>;
      trainingStrategy: string;
    };
    evaluationMetrics: string[];
    baseline: string[];
    expectedResults: string;
    potentialChallenges: string[];
    codeOutline: string;
    timeline: {
      phase: string;
      duration: number;
    }[];
  };

  /** 代码执行智能体输出 */
  executionResults?: {
    stdout: string;
    stderr: string;
    exitCode: number;
    executionTime: number;
    metrics: Record<string, number>;
    plots: {
      name: string;
      path: string;
      description: string;
    }[];
    models: {
      name: string;
      path: string;
      metrics: Record<string, number>;
    }[];
  };

  /** 结果分析智能体输出 */
  analysisResults?: {
    summary: string;
    findings: {
      title: string;
      description: string;
      evidence: string[];
      significance: 'high' | 'medium' | 'low';
    }[];
    comparisons: {
      baseline: string;
      ourMethod: string;
      improvement: number;
      statisticalSignificance: boolean;
    }[];
    limitations: string[];
    futureDirections: string[];
  };

  /** 大纲生成智能体输出 */
  outline?: {
    title: string;
    abstract: string;
    keywords: string[];
    sections: {
      sectionId: string;
      name: string;
      order: number;
      description: string;
      estimatedWords: number;
      subsections?: Array<{
        name: string;
        description: string;
      }>;
    }[];
  };

  /** 论文撰写智能体输出 */
  paperDraft?: {
    paperId: string;
    type: PaperType;
    title: string;
    abstract: string;
    keywords: string[];
    sections: {
      sectionId: string;
      name: string;
      order: number;
      content: string;
      wordCount: number;
      subsections?: any[];
    }[];
    references: {
      refId: string;
      authors: string[];
      title: string;
      venue: string;
      year: number;
      doi?: string;
      url?: string;
    }[];
    figures: {
      figureId: string;
      caption: string;
      path: string;
      order: number;
    }[];
    tables: {
      tableId: string;
      caption: string;
      data: any;
      order: number;
    }[];
    metadata: {
      totalWordCount: number;
      citationCount: number;
      figureCount: number;
      tableCount: number;
    };
  };

  /** 论文评审智能体输出 */
  reviewResults?: {
    overallScore: number;
    passed: boolean;
    recommendation: 'accept' | 'minor_revision' | 'major_revision' | 'reject';
    strengths: string[];
    weaknesses: string[];
    suggestions: {
      section: string;
      issue: string;
      suggestion: string;
      priority: 'high' | 'medium' | 'low';
    }[];
    detailedComments: {
      section: string;
      comment: string;
    }[];
    hallucinationFlags?: {
      location: string;
      claim: string;
      reason: string;
    }[];
  };

  /** 论文修改智能体输出 */
  revisedPaper?: {
    paperId: string;
    type: PaperType;
    title: string;
    abstract: string;
    keywords: string[];
    sections: {
      sectionId: string;
      name: string;
      order: number;
      content: string;
      wordCount: number;
      subsections?: any[];
    }[];
    references: {
      refId: string;
      authors: string[];
      title: string;
      venue: string;
      year: number;
      doi?: string;
      url?: string;
    }[];
    figures: any[];
    tables: any[];
    metadata: {
      totalWordCount: number;
      citationCount: number;
      figureCount: number;
      tableCount: number;
    };
  };

  /** 最终论文（修改后或原版） */
  finalPaper?: {
    paperId: string;
    type: PaperType;
    title: string;
    abstract: string;
    keywords: string[];
    sections: {
      sectionId: string;
      name: string;
      order: number;
      content: string;
      wordCount: number;
      subsections?: any[];
    }[];
    references: {
      refId: string;
      authors: string[];
      title: string;
      venue: string;
      year: number;
      doi?: string;
      url?: string;
    }[];
    figures: any[];
    tables: any[];
    metadata: {
      totalWordCount: number;
      citationCount: number;
      figureCount: number;
      tableCount: number;
    };
  };

  // ========== 执行状态 ==========
  currentStep: string;
  completedSteps: string[];
  retryCount: number;
  error: string | null;

  // ========== 人机交互 ==========
  waitingForHuman: boolean;
  interactionType: InteractionType | null;
  humanResponse: any;

  // ========== 元数据 ==========
  startTime: number;
  lastUpdate: number;
  completedAt?: number;
  totalTokens: number;
  totalCost: number;
  executionMetrics: {
    step: string;
    startTime: number;
    endTime: number;
    tokens: number;
    cost: number;
  }[];
}

/**
 * 工作流事件类型
 */
export interface WorkflowEvent {
  sessionId: string;
  type: 'node_start' | 'node_complete' | 'interrupt' | 'completed' | 'error';
  data: any;
  timestamp: number;
}

/**
 * 节点执行结果
 */
export interface NodeExecutionResult {
  updates: Partial<ResearchWorkflowState>;
  tokens?: number;
  cost?: number;
}

/**
 * 人机交互数据
 */
export interface InteractionData {
  type: InteractionType;
  data: any;
  timestamp: number;
}
