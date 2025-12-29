/**
 * 深度研读智能体API
 * POST /api/agent/paper-reader - 执行深度文献研读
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
import { AgentType } from '@/types/session';

/**
 * 请求体验证Schema
 */
const PaperReadingSchema = z.object({
  sessionId: z.string().uuid(),
  researchTopic: z.string(),
  maxPapers: z.number().min(10).max(50).default(30),
});

type PaperReadingInput = z.infer<typeof PaperReadingSchema>;

/**
 * POST /api/agent/paper-reader - 执行深度文献研读
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: PaperReadingInput = PaperReadingSchema.parse(body);

        // 检查前置条件
        const requirementsOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.REQUIREMENTS_ANALYZER
        );
        const literatureOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.LITERATURE_RETRIEVER
        );

        if (!requirementsOutput || !literatureOutput) {
          throw new PrerequisiteNotMetError(
            'Requirements analysis and literature retrieval must be completed first',
            'requirements_analyzer, literature_retriever'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'reading_papers',
          AgentType.PAPER_READER
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.PAPER_READER);

        // 执行智能体
        const { output, metadata } = await agent.execute({
          papers: literatureOutput.papers,
          researchTopic: input.researchTopic,
          maxPapers: input.maxPapers,
        }, input.sessionId);

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.PAPER_READER,
          output,
          metadata
        );

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.PAPER_READER,
            papersAnalyzed: output.structuredPapers.length,
            executionTime: metadata.executionTime,
            timestamp: Date.now(),
          },
          message: 'Paper reading completed successfully',
        });
      }),
    {
      endpoint: '/api/agent/paper-reader',
      method: 'POST',
    }
  );
}
