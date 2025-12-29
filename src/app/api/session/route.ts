/**
 * 会话管理API
 * POST /api/session - 创建新会话
 * GET /api/session - 获取用户的所有会话
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { sessionManager } from '@/lib/redis/session-manager';
import { PaperType, Domain } from '@/types/session';

/**
 * 创建会话请求Schema
 */
const CreateSessionSchema = z.object({
  userId: z.string().uuid(),
  researchTopic: z.string().min(10, '研究主题至少需要10个字符').max(500, '研究主题不能超过500个字符'),
  paperType: z.nativeEnum(PaperType),
  domain: z.nativeEnum(Domain).optional(),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
  deadline: z.string().datetime().optional(),
});

type CreateSessionInput = z.infer<typeof CreateSessionSchema>;

/**
 * POST /api/session - 创建新会话
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // 速率限制检查
        await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        // 解析请求体
        const body = await request.json();

        // 验证输入
        const input: CreateSessionInput = CreateSessionSchema.parse(body);

        // 生成会话ID
        const sessionId = uuidv4();

        // 创建会话
        await sessionManager.createSession(sessionId, {
          userId: input.userId,
          researchTopic: input.researchTopic,
          paperType: input.paperType,
          domain: input.domain || Domain.COMPUTER_SCIENCE,
          status: 'pending',
          wordCountTarget: input.wordCountTarget,
          deadline: input.deadline,
        });

        return NextResponse.json(
          {
            success: true,
            data: {
              sessionId,
              status: 'pending',
              createdAt: Date.now(),
            },
            message: 'Session created successfully',
          },
          { status: 201 }
        );
      }),
    {
      endpoint: '/api/session',
      method: 'POST',
    }
  );
}

/**
 * GET /api/session - 获取用户的所有会话
 */
export async function GET(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // 速率限制检查
        await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        // 获取查询参数
        const searchParams = request.nextUrl.searchParams;
        const userId = searchParams.get('userId');

        if (!userId) {
          return NextResponse.json(
            {
              error: 'userId is required',
              code: 'MISSING_PARAMETER',
            },
            { status: 400 }
          );
        }

        // 验证UUID格式
        try {
          z.string().uuid().parse(userId);
        } catch {
          return NextResponse.json(
            {
              error: 'Invalid userId format',
              code: 'INVALID_PARAMETER',
            },
            { status: 400 }
          );
        }

        // 获取用户的所有会话
        const sessions = await sessionManager.getUserSessions(userId);

        return NextResponse.json({
          success: true,
          data: sessions,
          count: sessions.length,
        });
      }),
    {
      endpoint: '/api/session',
      method: 'GET',
    }
  );
}
