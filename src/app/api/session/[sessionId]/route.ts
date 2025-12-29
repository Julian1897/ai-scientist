/**
 * 会话详情API
 * GET /api/session/:id - 获取会话详情
 * PUT /api/session/:id - 更新会话
 * DELETE /api/session/:id - 删除会话
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { sessionManager } from '@/lib/redis/session-manager';
import { SessionStatus, AgentType } from '@/types/session';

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
 * GET /api/session/:id - 获取会话详情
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

        const session = await sessionManager.getSession(sessionId);

        if (!session) {
          throw new NotFoundError('Session');
        }

        return NextResponse.json({
          success: true,
          data: session,
        });
      }),
    {
      endpoint: `/api/session/${params.sessionId}`,
      method: 'GET',
    }
  );
}

/**
 * 更新会话请求Schema
 */
const UpdateSessionSchema = z.object({
  status: z.nativeEnum(SessionStatus).optional(),
  currentAgent: z.nativeEnum(AgentType).optional(),
  domain: z.string().optional(),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
});

/**
 * PUT /api/session/:id - 更新会话
 */
export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        const { sessionId } = params;
        validateUUID(sessionId);

        // 检查会话是否存在
        const session = await sessionManager.getSession(sessionId);
        if (!session) {
          throw new NotFoundError('Session');
        }

        // 解析并验证请求体
        const body = await request.json();
        const updates = UpdateSessionSchema.parse(body);

        // 更新会话
        await sessionManager.updateSession(sessionId, updates);

        // 获取更新后的会话
        const updatedSession = await sessionManager.getSession(sessionId);

        return NextResponse.json({
          success: true,
          data: updatedSession,
          message: 'Session updated successfully',
        });
      }),
    {
      endpoint: `/api/session/${params.sessionId}`,
      method: 'PUT',
    }
  );
}

/**
 * DELETE /api/session/:id - 删除会话
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        const { sessionId } = params;
        validateUUID(sessionId);

        // 检查会话是否存在
        const session = await sessionManager.getSession(sessionId);
        if (!session) {
          throw new NotFoundError('Session');
        }

        // 删除会话
        await sessionManager.deleteSession(sessionId);

        return NextResponse.json({
          success: true,
          message: 'Session deleted successfully',
        });
      }),
    {
      endpoint: `/api/session/${params.sessionId}`,
      method: 'DELETE',
    }
  );
}
