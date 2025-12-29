/**
 * 需求分析智能体API
 * POST /api/agent/requirements - 执行需求分析
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { getAgentFactory } from '@/agents/agent-factory';
import { DeepSeekClient } from '@/lib/deepseek';
import { sessionManager } from '@/lib/redis/session-manager';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { PaperType, Domain, AgentType } from '@/types/session';

/**
 * 请求体验证Schema
 */
const RequirementsAnalysisSchema = z.object({
  sessionId: z.string().uuid(),
  researchTopic: z.string().min(10).max(500),
  paperType: z.nativeEnum(PaperType),
  domain: z.nativeEnum(Domain).optional(),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
  deadline: z.string().datetime().optional(),
});

type RequirementsAnalysisInput = z.infer<typeof RequirementsAnalysisSchema>;

/**
 * POST /api/agent/requirements - 执行需求分析
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // 速率限制检查
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        // 解析请求体
        const body = await request.json();

        // 验证输入
        const input: RequirementsAnalysisInput = RequirementsAnalysisSchema.parse(body);

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'analyzing_requirements',
          AgentType.REQUIREMENTS_ANALYZER
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
          model: 'deepseek-chat',
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.REQUIREMENTS_ANALYZER);

        // 执行智能体
        const { output, metadata } = await agent.execute({
          researchTopic: input.researchTopic,
          paperType: input.paperType,
          domain: input.domain,
          wordCountTarget: input.wordCountTarget,
          deadline: input.deadline,
        }, input.sessionId);

        // 保存输出到Redis
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.REQUIREMENTS_ANALYZER,
          output,
          metadata
        );

        // 返回结果
        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.REQUIREMENTS_ANALYZER,
            executionTime: metadata.executionTime,
            timestamp: Date.now(),
          },
          message: 'Requirements analysis completed successfully',
        });
      }),
    {
      endpoint: '/api/agent/requirements',
      method: 'POST',
    }
  );
}
