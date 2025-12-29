/**
 * 重新执行工作流步骤API
 * POST /api/workflow/[sessionId]/rerun - 从指定步骤重新执行工作流
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { getStepsToRerun, STEP_CONFIGS } from '@/lib/langgraph/step-dependencies';
import { AgentType } from '@/types/session';
import { z } from 'zod';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

/**
 * 请求体验证Schema
 */
const RerunSchema = z.object({
  fromStep: z.nativeEnum(AgentType),
  reason: z.string().optional(),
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
 * POST /api/workflow/:sessionId/rerun - 重新执行工作流步骤
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.workflow);

        const { sessionId } = params;
        validateUUID(sessionId);

        // 验证请求体
        const body = await request.json();
        const { fromStep, reason } = RerunSchema.parse(body);

        console.log(`[Rerun] Rerunning workflow from step: ${fromStep}`);
        console.log(`[Rerun] Reason: ${reason || 'No reason provided'}`);

        // 获取当前状态
        const runner = new WorkflowRunner();
        const currentState = await runner.getWorkflowState(sessionId);

        if (!currentState) {
          throw new NotFoundError('Session');
        }

        // 获取需要重新执行的步骤
        const stepsToRerun = getStepsToRerun(fromStep);

        console.log(`[Rerun] Steps to rerun:`, stepsToRerun);

        // 清除需要重新执行的步骤的输出
        const updatedState = { ...currentState };

        for (const stepId of stepsToRerun) {
          const outputKey = STEP_CONFIGS[stepId].outputKey;

          // 清除输出数据
          if (outputKey && outputKey in updatedState) {
            delete (updatedState as any)[outputKey];
            console.log(`[Rerun] Cleared output for ${stepId}: ${outputKey}`);
          }

          // 从已完成步骤列表中移除
          updatedState.completedSteps = updatedState.completedSteps.filter(
            (s: AgentType) => s !== stepId
          );
        }

        // 重置工作流状态
        updatedState.currentStep = fromStep;
        updatedState.error = null;
        updatedState.lastUpdate = Date.now();

        // 保存更新后的状态
        await runner['persistence'].saveState(sessionId, updatedState);

        console.log(`[Rerun] State updated, starting workflow from ${fromStep}...`);

        // 从指定步骤重新执行工作流
        const result = await runner.rerunFromStep(sessionId, fromStep, updatedState);

        return NextResponse.json({
          success: true,
          message: 'Workflow rerun completed successfully',
          data: {
            sessionId,
            fromStep,
            rerunSteps: stepsToRerun,
            currentStep: result.currentStep,
            completedSteps: result.completedSteps,
            executionMetrics: result.executionMetrics,
          },
        });
      }),
    {
      endpoint: `/api/workflow/${sessionId}/rerun`,
      method: 'POST',
    }
  );
}
