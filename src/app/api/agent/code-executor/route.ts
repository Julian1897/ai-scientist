/**
 * 代码执行智能体API
 * POST /api/agent/code-executor - 执行代码生成与执行
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging, StructuredLogger } from '@/lib/api/logger';
import { PrerequisiteNotMetError } from '@/lib/errors/api-error';
import { getAgentFactory } from '@/agents/agent-factory';
import { DeepSeekClient } from '@/lib/deepseek';
import { sessionManager } from '@/lib/redis/session-manager';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { AgentType } from '@/types/session';

/**
 * 请求体验证Schema
 */
const CodeExecutionSchema = z.object({
  sessionId: z.string().uuid(),
  maxRetries: z.number().min(0).max(5).default(3),
  timeout: z.number().min(30000).max(1800000).default(300000), // 30秒到30分钟
});

type CodeExecutionInput = z.infer<typeof CodeExecutionSchema>;

/**
 * POST /api/agent/code-executor - 执行代码生成与执行
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: CodeExecutionInput = CodeExecutionSchema.parse(body);

        // 检查前置条件: 实验设计是否完成
        const experimentOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.EXPERIMENT_DESIGNER
        );

        if (!experimentOutput) {
          throw new PrerequisiteNotMetError(
            'Experiment design must be completed first',
            'experiment_designer'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'executing_code',
          AgentType.CODE_EXECUTOR
        );

        const logger = new StructuredLogger({
          sessionId: input.sessionId,
          agentType: AgentType.CODE_EXECUTOR,
        });

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.CODE_EXECUTOR);

        // 执行智能体 (支持重试)
        let lastError: Error | null = null;
        let output: any = null;
        let metadata: any = null;

        for (let attempt = 1; attempt <= input.maxRetries + 1; attempt++) {
          try {
            logger.info(`Code execution attempt ${attempt}/${input.maxRetries + 1}`);

            const result = await agent.execute({
              experimentPlan: experimentOutput.experimentPlan,
              code: experimentOutput.code,
              timeout: input.timeout,
            }, input.sessionId);

            output = result.output;
            metadata = result.metadata;

            logger.info('Code execution succeeded', {
              executionTime: metadata.executionTime,
              attempt,
            });

            break;
          } catch (error) {
            lastError = error as Error;

            logger.error(`Execution attempt ${attempt} failed`, lastError);

            if (attempt >= input.maxRetries + 1) {
              // 达到最大重试次数
              throw lastError;
            }

            // 等待后重试 (指数退避)
            const delay = Math.pow(2, attempt - 1) * 1000;
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.CODE_EXECUTOR,
          output,
          metadata
        );

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.CODE_EXECUTOR,
            executionTime: metadata.executionTime,
            retries: metadata.retryCount || 0,
            timestamp: Date.now(),
          },
          message: 'Code execution completed successfully',
        });
      }),
    {
      endpoint: '/api/agent/code-executor',
      method: 'POST',
    }
  );
}
