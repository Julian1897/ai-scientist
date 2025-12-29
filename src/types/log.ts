// 日志级别
export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

// 日志条目
export interface LogEntry {
  timestamp: number;
  level: LogLevel;
  agent: string;      // 日志来源(智能体名称或system)
  message: string;
  metadata?: any;     // 额外的元数据
}
