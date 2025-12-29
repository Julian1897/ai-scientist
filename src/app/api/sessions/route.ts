/**
 * 用户会话列表API
 * GET /api/sessions - 获取当前用户的所有会话
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withLogging } from '@/lib/api/logger';

/**
 * 获取用户的所有会话
 */
export async function GET(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // 获取用户ID（从cookie或query参数）
        // 这里我们使用固定的默认用户ID
        const userId = request.cookies.get('userId')?.value || '00000000-0000-0000-0000-000000000001';

        console.log('[Sessions] Fetching sessions for user:', userId);

        // 获取所有会话ID
        const { WorkflowRunner } = await import('@/lib/langgraph/runner');
        const runner = new WorkflowRunner();
        const sessionIds = await runner.getUserSessions(userId);

        console.log('[Sessions] Found session IDs:', sessionIds.length);

        // 获取每个会话的详细信息
        const { redis } = await import('@/lib/redis');
        const sessions = [];

        for (const sessionId of sessionIds) {
          try {
            const stateData = await redis.get(`langgraph:state:${sessionId}`);
            if (stateData) {
              const state = JSON.parse(stateData);
              sessions.push({
                sessionId: state.sessionId,
                userId: state.userId,
                researchTopic: state.researchTopic,
                paperType: state.paperType,
                domain: state.domain,
                currentStep: state.currentStep,
                completedSteps: state.completedSteps,
                startTime: state.startTime,
                lastUpdate: state.lastUpdate,
                completedAt: state.completedAt,
                error: state.error,
                waitingForHuman: state.waitingForHuman,
              });
            }
          } catch (error) {
            console.error(`[Sessions] Error loading session ${sessionId}:`, error);
          }
        }

        // 按最后更新时间排序（最新的在前）
        sessions.sort((a, b) => b.lastUpdate - a.lastUpdate);

        return NextResponse.json({
          success: true,
          data: {
            sessions,
            total: sessions.length,
          },
        });
      }),
    {
      endpoint: '/api/sessions',
      method: 'GET',
    }
  );
}

/**
 * 删除会话
 */
export async function DELETE(
  request: NextRequest
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        const body = await request.json();
        const { sessionId } = body;

        if (!sessionId) {
          return NextResponse.json(
            { success: false, error: 'sessionId is required' },
            { status: 400 }
          );
        }

        const userId = request.cookies.get('userId')?.value || '00000000-0000-0000-0000-000000000001';

        console.log('[Sessions] Deleting session:', sessionId, 'for user:', userId);

        const { WorkflowRunner } = await import('@/lib/langgraph/runner');
        const runner = new WorkflowRunner();

        await runner.deleteSession(sessionId, userId);

        return NextResponse.json({
          success: true,
          message: 'Session deleted successfully',
          data: { sessionId },
        });
      }),
    {
      endpoint: '/api/sessions',
      method: 'DELETE',
    }
  );
}
