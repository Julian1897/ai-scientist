/**
 * 人机交互API
 * POST /api/workflow/[sessionId]/interact - 提交人类响应并继续工作流
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { z } from 'zod';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

/**
 * 请求体验证Schema
 */
const InteractSchema = z.object({
  response: z.any(), // 人类响应,可以是任意结构
});

/**
 * 验证UUID格式
 */
function validateUUID(uuid: string): void {
  try {
    z.string().uuid().parse(uuid);
  } catch {
    throw new ValidationError('Invalid session ID format');
  }
}

/**
 * POST /api/workflow/:sessionId/interact - 提交人机交互响应
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.interaction);

        const { sessionId } = params;
        validateUUID(sessionId);

        console.log(`[interact] Starting interaction for session: ${sessionId}`);

        // 验证请求体
        const body = await request.json();
        const { response } = InteractSchema.parse(body);

        console.log(`[interact] Parsed response:`, JSON.stringify(response));

        // 获取当前状态
        const runner = new WorkflowRunner();
        const currentState = await runner.getWorkflowState(sessionId);

        if (!currentState) {
          console.error(`[interact] Session not found: ${sessionId}`);
          throw new NotFoundError('Session');
        }

        console.log(`[interact] Current state:`, {
          currentStep: currentState.currentStep,
          waitingForHuman: currentState.waitingForHuman,
          interactionType: currentState.interactionType,
          hasSelectedIdea: !!currentState.selectedIdea,
        });

        if (!currentState.waitingForHuman) {
          console.error(`[interact] Session is not waiting for human input`);
          throw new ValidationError('Session is not waiting for human input');
        }

        console.log(`[interact] Resuming workflow with response:`, response);

        try {
          // 恢复工作流执行并等待完成
          const result = await runner.resumeWorkflow(sessionId, response);

          console.log(`[interact] Workflow resumed successfully`, {
            newStep: result.currentStep,
            waitingForHuman: result.waitingForHuman,
            hasError: !!result.error,
          });

          // 返回成功响应和新状态
          return NextResponse.json({
            success: true,
            message: 'Human response submitted, workflow resumed',
            data: {
              sessionId,
              interactionType: currentState.interactionType,
              response,
              currentStep: result.currentStep,
              waitingForHuman: result.waitingForHuman,
              error: result.error,
            },
          });
        } catch (workflowError) {
          console.error(`[interact] Workflow execution failed:`, workflowError);

          // 返回详细的错误信息
          return NextResponse.json(
            {
              success: false,
              error: (workflowError as Error).message,
              code: 'WORKFLOW_EXECUTION_ERROR',
              details: process.env.NODE_ENV === 'development' ? (workflowError as Error).stack : undefined,
            },
            { status: 500 }
          );
        }
      }),
    {
      endpoint: `/api/workflow/${params.sessionId}/interact`,
      method: 'POST',
    }
  );
}
