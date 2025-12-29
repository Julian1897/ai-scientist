/**
 * Idea生成智能体API
 * POST /api/agent/idea-generator - 执行研究Idea生成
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
import { interactionManager } from '@/lib/redis/interaction-manager';
import { Domain, AgentType } from '@/types/session';
import { InteractionType } from '@/types/requirements-analyzer';

/**
 * 请求体验证Schema
 */
const IdeaGenerationSchema = z.object({
  sessionId: z.string().uuid(),
  researchTopic: z.string(),
  domain: z.nativeEnum(Domain),
  literatureSummary: z.string().optional(),
  researchGaps: z.array(z.string()).optional(),
  ideaCount: z.number().min(3).max(20).default(10),
});

type IdeaGenerationInput = z.infer<typeof IdeaGenerationSchema>;

/**
 * POST /api/agent/idea-generator - 执行研究Idea生成
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: IdeaGenerationInput = IdeaGenerationSchema.parse(body);

        // 检查前置条件: 论文研读是否完成
        const paperReaderOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.PAPER_READER
        );

        if (!paperReaderOutput) {
          throw new PrerequisiteNotMetError(
            'Paper reading must be completed first',
            'paper_reader'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'generating_ideas',
          AgentType.IDEA_GENERATOR
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.IDEA_GENERATOR);

        // 执行智能体
        const { output, metadata } = await agent.execute({
          literatureSummary: input.literatureSummary || paperReaderOutput.literatureSummary,
          researchGaps: input.researchGaps || paperReaderOutput.researchGaps,
          structuredPapers: paperReaderOutput.structuredPapers,
          domain: input.domain,
          researchTopic: input.researchTopic,
          ideaCount: input.ideaCount,
        }, input.sessionId);

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.IDEA_GENERATOR,
          output,
          metadata
        );

        // 创建人机交互记录 (需要用户选择Idea)
        await interactionManager.addInteraction(input.sessionId, {
          type: InteractionType.SELECT_IDEA,
          data: {
            ideas: output.ideas,
          },
        });

        // 更新会话状态为等待交互
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'waiting_idea_selection',
          AgentType.IDEA_GENERATOR
        );

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.IDEA_GENERATOR,
            ideaCount: output.ideas.length,
            executionTime: metadata.executionTime,
            requiresInteraction: true,
            timestamp: Date.now(),
          },
          message: 'Idea generation completed successfully - user interaction required',
        });
      }),
    {
      endpoint: '/api/agent/idea-generator',
      method: 'POST',
    }
  );
}
