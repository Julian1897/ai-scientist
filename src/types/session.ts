// 人机交互类型
export enum InteractionType {
  SELECT_IDEA = 'select_idea',
  REVIEW_EXPERIMENT = 'review_experiment',
  REVIEW_PAPER = 'review_paper',
  APPROVE_OUTLINE = 'approve_outline',
  ACCEPT_REVIEW = 'accept_review',
}

// 会话状态类型
export type SessionStatus =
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

// 智能体类型枚举
export enum AgentType {
  REQUIREMENTS_ANALYZER = 'requirements_analyzer',
  LITERATURE_RETRIEVER = 'literature_retriever',
  PAPER_READER = 'paper_reader',
  IDEA_GENERATOR = 'idea_generator',
  EXPERIMENT_DESIGNER = 'experiment_designer',
  CODE_EXECUTOR = 'code_executor',
  RESULT_ANALYZER = 'result_analyzer',
  OUTLINE_GENERATOR = 'outline_generator',
  PAPER_WRITER = 'paper_writer',
  PAPER_REVIEWER = 'paper_reviewer',
  PAPER_REVISE = 'paper_revise',
}

// 文章类型
export enum PaperType {
  LITERATURE_REVIEW = 'literature_review',
  EXPERIMENTAL_REPORT = 'experimental_report',
  CONFERENCE_PAPER = 'conference_paper',
  JOURNAL_PAPER = 'journal_paper',
  THESIS = 'thesis',
}

// 学科领域
export enum Domain {
  COMPUTER_SCIENCE = 'computer_science',
  GEO_SCIENCE = 'geo_science',
  BIOMEDICAL = 'biomedical',
  PHYSICS = 'physics',
  CHEMISTRY = 'chemistry',
  MATERIALS_SCIENCE = 'materials_science',
}

// 会话数据接口
export interface SessionData {
  sessionId: string;
  userId: string;
  researchTopic: string;
  paperType: PaperType;
  domain: Domain | string;

  // 状态信息
  status: SessionStatus;
  currentAgent: AgentType | string;
  waitingForHuman: boolean;

  // 时间戳
  startTime: number;
  lastUpdate: number;
  completedAt?: number;

  // 进度跟踪
  completedAgents: AgentType[];
  retryCount: number;

  // 元数据
  totalTokens: number;
  totalCost: number;
  qualityScore: number;
}

// 会话创建数据
export interface CreateSessionData {
  userId: string;
  researchTopic: string;
  paperType: PaperType;
}
