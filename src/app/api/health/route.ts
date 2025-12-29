/**
 * 健康检查API
 * GET /api/health - 检查系统健康状态
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { redis } from '@/lib/redis';

/**
 * GET /api/health - 健康检查
 */
export async function GET(request: NextRequest) {
  return withErrorHandler(async () => {
    const startTime = Date.now();

    // 检查Redis连接
    let redisStatus = 'unknown';
    let redisLatency = 0;

    try {
      const redisStart = Date.now();
      await redis.ping();
      redisLatency = Date.now() - redisStart;
      redisStatus = 'healthy';
    } catch (error) {
      redisStatus = 'unhealthy';
    }

    // 检查DeepSeek API (可选)
    let deepseekStatus = 'unknown';

    if (process.env.DEEPSEEK_API_KEY) {
      try {
        const response = await fetch('https://api.deepseek.com/v1/models', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
          },
          signal: AbortSignal.timeout(5000), // 5秒超时
        });

        deepseekStatus = response.ok ? 'healthy' : 'unhealthy';
      } catch (error) {
        deepseekStatus = 'unhealthy';
      }
    } else {
      deepseekStatus = 'not_configured';
    }

    // 检查环境变量
    const envCheck = {
      DEEPSEEK_API_KEY: !!process.env.DEEPSEEK_API_KEY,
      REDIS_HOST: !!process.env.REDIS_HOST,
      REDIS_PORT: !!process.env.REDIS_PORT,
      NODE_ENV: process.env.NODE_ENV,
    };

    // 系统信息
    const systemInfo = {
      uptime: process.uptime(),
      memory: {
        total: process.memoryUsage().heapTotal,
        used: process.memoryUsage().heapUsed,
        external: process.memoryUsage().external,
      },
      node: process.version,
      platform: process.platform,
      pid: process.pid,
    };

    // 总响应时间
    const responseTime = Date.now() - startTime;

    // 判断整体健康状态
    const overallStatus =
      redisStatus === 'healthy' && deepseekStatus !== 'unhealthy'
        ? 'healthy'
        : 'degraded';

    return NextResponse.json({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      responseTime: `${responseTime}ms`,
      services: {
        redis: {
          status: redisStatus,
          latency: `${redisLatency}ms`,
        },
        deepseek: {
          status: deepseekStatus,
        },
      },
      environment: envCheck,
      system: systemInfo,
    });
  });
}
