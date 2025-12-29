/**
 * 系统健康检查API
 * GET /api/debug/health - 检查 Redis 和 DeepSeek 连接状态
 */

import { NextResponse } from 'next/server';
import { redis } from '@/lib/redis';
import { deepseek } from '@/lib/deepseek';

export async function GET() {
  const health = {
    redis: { status: 'unknown', message: '' },
    deepseek: { status: 'unknown', message: '' },
  };

  // 检查 Redis 连接
  try {
    const pong = await redis.ping();
    health.redis = {
      status: 'ok',
      message: `Redis is responding: ${pong}`,
    };
  } catch (error) {
    health.redis = {
      status: 'error',
      message: (error as Error).message,
    };
  }

  // 检查 DeepSeek API
  try {
    const testResponse = await fetch('https://api.deepseek.com/v1/models', {
      headers: {
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
    });

    if (testResponse.ok) {
      health.deepseek = {
        status: 'ok',
        message: 'DeepSeek API is accessible',
      };
    } else {
      const errorText = await testResponse.text();
      health.deepseek = {
        status: 'error',
        message: `HTTP ${testResponse.status}: ${errorText}`,
      };
    }
  } catch (error) {
    health.deepseek = {
      status: 'error',
      message: (error as Error).message,
    };
  }

  // 如果有任何错误，返回 503
  const hasErrors = health.redis.status === 'error' || health.deepseek.status === 'error';

  return NextResponse.json(
    {
      status: hasErrors ? 'unhealthy' : 'healthy',
      checks: health,
    },
    { status: hasErrors ? 503 : 200 }
  );
}
