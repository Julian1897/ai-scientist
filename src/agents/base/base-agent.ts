/**
 * BaseAgent - 智能体基类
 * 所有智能体都继承自此类,提供统一的接口和通用功能
 */

import { DeepSeekClient } from '@/lib/deepseek';
import { redisLogger } from '@/lib/redis/logger';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { AgentType } from '@/types/session';
import { TokenUsage } from '@/types/agent';

/**
 * 智能体执行元数据
 */
export interface AgentExecutionMetadata {
  startTime: number;
  endTime: number;
  executionTime: number;
  tokenUsage?: TokenUsage;
  cost?: number;
  retryCount: number;
}

/**
 * BaseAgent抽象类
 *
 * @template TInput 输入类型
 * @template TOutput 输出类型
 */
export abstract class BaseAgent<TInput = any, TOutput = any> {
  protected deepseek: DeepSeekClient;

  // 子类必须定义
  abstract readonly agentType: AgentType;
  abstract readonly dependencies: AgentType[];

  constructor(deepseek: DeepSeekClient) {
    this.deepseek = deepseek;
  }

  /**
   * 执行智能体
   * @param input 输入参数
   * @param sessionId 会话ID
   * @returns 智能体输出和元数据
   */
  async execute(
    input: TInput,
    sessionId: string
  ): Promise<{ output: TOutput; metadata: AgentExecutionMetadata }> {
    const startTime = Date.now();
    let retryCount = 0;

    // 记录开始执行（非阻塞，失败不影响主流程）
    redisLogger.info(
      sessionId,
      this.agentType,
      `开始执行智能体: ${this.agentType}`,
      { input }
    ).catch((err) => {
      console.warn(`[RedisLogger] Failed to log start:`, err);
    });

    try {
      // 检查前置依赖
      await this.checkDependencies(sessionId);

      // 验证输入
      await this.validateInput(input);

      // 执行核心逻辑
      const output = await this.run(input, sessionId);

      // 计算执行时间
      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // 构建元数据
      const metadata: AgentExecutionMetadata = {
        startTime,
        endTime,
        executionTime,
        retryCount,
      };

      // 保存输出到Redis（非阻塞，失败不影响主流程）
      agentOutputManager.saveAgentOutput(
        sessionId,
        this.agentType,
        output,
        {
          executionTime,
          tokenUsage: metadata.tokenUsage || {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
          },
          cost: metadata.cost || 0,
          retryCount,
        }
      ).catch((err) => {
        console.warn(`[AgentOutputManager] Failed to save output:`, err);
      });

      // 记录完成（非阻塞）
      redisLogger.info(
        sessionId,
        this.agentType,
        `智能体执行完成,耗时: ${executionTime}ms`
      ).catch((err) => {
        console.warn(`[RedisLogger] Failed to log complete:`, err);
      });

      return { output, metadata };
    } catch (error) {
      const err = error as Error;

      // 计算执行时间
      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // 保存失败信息（非阻塞）
      agentOutputManager.saveAgentFailure(
        sessionId,
        this.agentType,
        err.message,
        {
          executionTime,
          retryCount,
        }
      ).catch((saveErr) => {
        console.warn(`[AgentOutputManager] Failed to save failure:`, saveErr);
      });

      // 记录错误（非阻塞）
      redisLogger.error(
        sessionId,
        this.agentType,
        `智能体执行失败: ${err.message}`,
        { error: err.stack }
      ).catch((logErr) => {
        console.warn(`[RedisLogger] Failed to log error:`, logErr);
      });

      throw err;
    }
  }

  /**
   * 核心执行逻辑 (子类必须实现)
   */
  protected abstract run(input: TInput, sessionId: string): Promise<TOutput>;

  /**
   * 验证输入 (子类可选重写)
   */
  protected async validateInput(input: TInput): Promise<void> {
    if (!input) {
      throw new Error('Input is required');
    }
  }

  /**
   * 检查前置依赖 (检查依赖的智能体是否已执行)
   */
  protected async checkDependencies(sessionId: string): Promise<void> {
    for (const dependency of this.dependencies) {
      const output = await agentOutputManager.getAgentOutput(
        sessionId,
        dependency
      );

      if (!output) {
        throw new Error(
          `Dependency not satisfied: ${dependency} must be executed first`
        );
      }
    }
  }

  /**
   * 调用DeepSeek (带重试)
   */
  protected async callDeepSeek(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    options?: {
      temperature?: number;
      maxTokens?: number;
      sessionId?: string;
      timeout?: number; // 添加超时选项
    }
  ): Promise<string> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.deepseek.chat(messages, {
          temperature: options?.temperature,
          maxTokens: options?.maxTokens,
          timeout: options?.timeout,
        });
      } catch (error) {
        lastError = error as Error;

        if (options?.sessionId) {
          // 非阻塞日志记录
          redisLogger.warn(
            options.sessionId,
            this.agentType,
            `DeepSeek调用失败 (尝试 ${attempt}/${maxRetries}): ${lastError.message}`
          ).catch((err) => {
            console.warn(`[RedisLogger] Failed to log retry warning:`, err);
          });
        }

        if (attempt < maxRetries) {
          // 指数退避
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(
      `DeepSeek调用失败,已重试${maxRetries}次: ${lastError?.message}`
    );
  }

  /**
   * 解析JSON输出 (带错误处理)
   */
  protected parseJSON<T>(jsonString: string): T {
    try {
      let cleaned = jsonString;

      // 1. 去除markdown代码块标记
      cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

      // 2. 尝试提取JSON对象（处理前后有额外文本的情况）
      // 找到第一个 { 和最后一个 } 之间的内容
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');

      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleaned = cleaned.substring(firstBrace, lastBrace + 1);
      }

      // 3. 尝试提取JSON数组（如果第一个字符是 [）
      const firstBracket = cleaned.indexOf('[');
      const lastBracket = cleaned.lastIndexOf(']');

      if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
        // 如果是数组且数组在对象之前，提取数组
        if (firstBracket < firstBrace || firstBrace === -1) {
          cleaned = cleaned.substring(firstBracket, lastBracket + 1);
        }
      }

      return JSON.parse(cleaned);
    } catch (error) {
      const err = error as Error;
      throw new Error(
        `JSON解析失败: ${err.message}\n原始内容: ${jsonString.substring(0, 500)}...`
      );
    }
  }

  /**
   * 获取依赖智能体的输出
   */
  protected async getDependencyOutput<T = any>(
    sessionId: string,
    agentType: AgentType
  ): Promise<T> {
    const output = await agentOutputManager.getAgentOutput<T>(
      sessionId,
      agentType
    );

    if (!output) {
      throw new Error(`无法获取${agentType}的输出`);
    }

    return output;
  }
}
