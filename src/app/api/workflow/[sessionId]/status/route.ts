/**
 * 查询工作流状态API
 * GET /api/workflow/[sessionId]/status - 获取工作流执行状态
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { redis } from '@/lib/redis';
import { z } from 'zod';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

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
 * GET /api/workflow/:sessionId/status - 查询工作流状态
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // 暂时禁用限流进行调试
        // await withRateLimit(request, RATE_LIMIT_CONFIGS.status);

        const { sessionId } = params;
        validateUUID(sessionId);

        // 获取工作流状态
        const runner = new WorkflowRunner();
        const state = await runner.getWorkflowState(sessionId);

        // 检查是否有错误记录
        const errorKey = `langgraph:error:${sessionId}`;
        const errorData = await redis.get(errorKey);

        if (!state && !errorData) {
          throw new NotFoundError('Session');
        }

        // 如果有错误但没有状态，说明工作流启动失败
        if (!state && errorData) {
          return NextResponse.json({
            success: false,
            error: 'Workflow execution failed',
            data: {
              sessionId,
              error: JSON.parse(errorData).error,
              status: 'failed',
            },
          });
        }

        // 计算进度百分比
        const totalSteps = 9; // 9个智能体
        const completedSteps = state.completedSteps.length;
        const progressPercentage = Math.round((completedSteps / totalSteps) * 100);

        // 计算执行时间
        const duration = state.completedAt
          ? state.completedAt - state.startTime
          : Date.now() - state.startTime;

        return NextResponse.json({
          success: true,
          data: {
            // 返回完整的状态对象，确保前端能访问所有字段
            ...state,
            // 额外的计算字段用于前端展示
            progress: {
              completed: completedSteps,
              total: totalSteps,
              percentage: progressPercentage,
            },
            metrics: {
              duration: `${Math.round(duration / 1000)}s`,
              totalTokens: state.totalTokens,
              totalCost: state.totalCost,
            },
          },
        });
      }),
    {
      endpoint: `/api/workflow/${params.sessionId}/status`,
      method: 'GET',
    }
  );
}
