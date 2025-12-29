// 交互类型
export enum InteractionType {
  CONFIRM_REQUIREMENTS = 'confirm_requirements',
  SELECT_IDEA = 'select_idea',
  REVIEW_EXPERIMENT = 'review_experiment',
  APPROVE_OUTLINE = 'approve_outline',
  REVIEW_PAPER = 'review_paper',
}

// 交互状态
export type InteractionStatus = 'pending' | 'completed' | 'expired';

// 交互记录
export interface InteractionRecord {
  interactionId: string;
  type: InteractionType;
  timestamp: number;
  data: any;              // 交互数据(如idea列表)
  response: any;          // 用户响应(如选择的idea_id)
  status: InteractionStatus;
}

// 具体交互数据类型
export interface IdeaSelectionInteraction {
  type: InteractionType.SELECT_IDEA;
  data: {
    ideas: any[];
  };
  response: {
    selectedIdeaId: string;
    feedback?: string;
  } | null;
}

export interface ExperimentReviewInteraction {
  type: InteractionType.REVIEW_EXPERIMENT;
  data: {
    experimentPlan: any;
  };
  response: {
    approved: boolean;
    modifications?: string;
  } | null;
}

export interface PaperReviewInteraction {
  type: InteractionType.REVIEW_PAPER;
  data: {
    paper: any;
    reviewResults: any;
  };
  response: {
    approved: boolean;
    requestedChanges?: string[];
  } | null;
}
