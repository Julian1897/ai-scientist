// 任务类型
export type TaskType = 'research' | 'code_execution';

// 任务状态
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed';

// 队列任务
export interface QueueTask {
  taskId: string;
  type: TaskType;
  sessionId: string;
  payload: any;
  priority: number;      // 优先级(数字越大越优先)
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  status?: TaskStatus;
}
