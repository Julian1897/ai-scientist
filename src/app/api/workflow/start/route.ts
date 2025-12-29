/**
 * 启动工作流API
 * POST /api/workflow/start - 启动新的研究工作流
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { redis } from '@/lib/redis';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { PaperType, Domain } from '@/types/session';

/**
 * 请求体验证Schema
 */
const StartWorkflowSchema = z.object({
  userId: z.string().uuid(),
  researchTopic: z.string().min(10).max(500),
  paperType: z.nativeEnum(PaperType),
  domain: z.nativeEnum(Domain).optional(),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
});

/**
 * POST /api/workflow/start - 启动工作流
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // 暂时禁用限流进行调试
        // await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        // 验证请求体
        const body = await request.json();
        const input = StartWorkflowSchema.parse(body);

        // 生成会话ID
        const sessionId = uuidv4();

        // 创建运行器并启动工作流
        const runner = new WorkflowRunner();

        // 异步启动工作流 (不等待完成) 但添加详细日志
        runner.runWorkflow(sessionId, input)
          .then(() => {
            console.log(`[Workflow] Completed successfully: ${sessionId}`);
          })
          .catch((error) => {
            console.error(`[Workflow] Execution failed: ${sessionId}`, error);
            // 记录详细错误信息到 Redis
            redis.set(
              `langgraph:error:${sessionId}`,
              JSON.stringify({
                error: error.message,
                stack: error.stack,
                timestamp: Date.now(),
              }),
              'EX',
              3600
            );
          });

        // 立即返回会话ID
        return NextResponse.json(
          {
            success: true,
            message: 'Workflow started successfully',
            data: {
              sessionId,
              status: 'pending',
              researchTopic: input.researchTopic,
              paperType: input.paperType,
            },
          },
          { status: 201 }
        );
      }),
    {
      endpoint: '/api/workflow/start',
      method: 'POST',
    }
  );
}
