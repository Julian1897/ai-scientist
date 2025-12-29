/**
 * 文献检索智能体API
 * POST /api/agent/literature - 执行文献检索
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { PrerequisiteNotMetError } from '@/lib/errors/api-error';
import { getAgentFactory } from '@/agents/agent-factory';
import { DeepSeekClient } from '@/lib/deepseek';
import { sessionManager } from '@/lib/redis/session-manager';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { Domain, AgentType } from '@/types/session';

/**
 * 请求体验证Schema
 */
const LiteratureRetrievalSchema = z.object({
  sessionId: z.string().uuid(),
  researchTopic: z.string(),
  keywords: z.array(z.string()).optional(),
  domain: z.nativeEnum(Domain),
  maxPapers: z.number().min(10).max(100).default(50),
  startYear: z.number().min(1900).max(2025).optional(),
});

type LiteratureRetrievalInput = z.infer<typeof LiteratureRetrievalSchema>;

/**
 * POST /api/agent/literature - 执行文献检索
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: LiteratureRetrievalInput = LiteratureRetrievalSchema.parse(body);

        // 检查前置条件: 需求分析是否完成
        const requirementsOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.REQUIREMENTS_ANALYZER
        );

        if (!requirementsOutput) {
          throw new PrerequisiteNotMetError(
            'Requirements analysis must be completed first',
            'requirements_analyzer'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'retrieving_literature',
          AgentType.LITERATURE_RETRIEVER
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.LITERATURE_RETRIEVER);

        // 执行智能体
        const { output, metadata } = await agent.execute({
          researchTopic: input.researchTopic,
          keywords: input.keywords || requirementsOutput.keywords,
          domain: input.domain,
          maxPapers: input.maxPapers,
          startYear: input.startYear,
        }, input.sessionId);

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.LITERATURE_RETRIEVER,
          output,
          metadata
        );

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.LITERATURE_RETRIEVER,
            paperCount: output.papers.length,
            executionTime: metadata.executionTime,
            timestamp: Date.now(),
          },
          message: 'Literature retrieval completed successfully',
        });
      }),
    {
      endpoint: '/api/agent/literature',
      method: 'POST',
    }
  );
}
