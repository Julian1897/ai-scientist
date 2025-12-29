/**
 * 会话状态查询API
 * GET /api/session/:id/status - 获取会话的详细执行状态
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { sessionManager } from '@/lib/redis/session-manager';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { AgentType } from '@/types/session';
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
 * GET /api/session/:id/status - 获取会话执行状态
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        const { sessionId } = params;
        validateUUID(sessionId);

        // 获取会话
        const session = await sessionManager.getSession(sessionId);

        if (!session) {
          throw new NotFoundError('Session');
        }

        // 获取所有智能体的执行状态
        const agentTypes = [
          AgentType.REQUIREMENTS_ANALYZER,
          AgentType.LITERATURE_RETRIEVER,
          AgentType.PAPER_READER,
          AgentType.IDEA_GENERATOR,
          AgentType.EXPERIMENT_DESIGNER,
          AgentType.CODE_EXECUTOR,
          AgentType.RESULT_ANALYZER,
          AgentType.PAPER_WRITER,
          AgentType.PAPER_REVIEWER,
        ];

        const agentStatuses = await Promise.all(
          agentTypes.map(async (agentType) => {
            const metadata = await agentOutputManager.getAgentMetadata(
              sessionId,
              agentType
            );

            return {
              agentType,
              status: metadata ? 'completed' : 'pending',
              timestamp: metadata?.timestamp,
              executionTime: metadata?.executionTime,
              retryCount: metadata?.retryCount || 0,
            };
          })
        );

        // 计算总进度
        const completedCount = agentStatuses.filter(
          (a) => a.status === 'completed'
        ).length;
        const totalCount = agentStatuses.length;
        const progressPercentage = Math.round(
          (completedCount / totalCount) * 100
        );

        return NextResponse.json({
          success: true,
          data: {
            sessionId,
            overallStatus: session.status,
            currentAgent: session.currentAgent,
            progress: {
              completed: completedCount,
              total: totalCount,
              percentage: progressPercentage,
            },
            completedAgents: session.completedAgents,
            agentStatuses,
            timeline: {
              startTime: session.startTime,
              lastUpdate: session.lastUpdate,
              completedAt: session.completedAt,
              duration: session.completedAt
                ? session.completedAt - session.startTime
                : Date.now() - session.startTime,
            },
          },
        });
      }),
    {
      endpoint: `/api/session/${params.sessionId}/status`,
      method: 'GET',
    }
  );
}
