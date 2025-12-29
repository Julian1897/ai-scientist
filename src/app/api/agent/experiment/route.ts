/**
 * 实验设计智能体API
 * POST /api/agent/experiment - 执行实验设计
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
const ExperimentDesignSchema = z.object({
  sessionId: z.string().uuid(),
  selectedIdeaId: z.string(),
  researchTopic: z.string(),
  domain: z.nativeEnum(Domain),
});

type ExperimentDesignInput = z.infer<typeof ExperimentDesignSchema>;

/**
 * POST /api/agent/experiment - 执行实验设计
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: ExperimentDesignInput = ExperimentDesignSchema.parse(body);

        // 检查前置条件
        const ideaOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.IDEA_GENERATOR
        );

        if (!ideaOutput) {
          throw new PrerequisiteNotMetError(
            'Idea generation must be completed first',
            'idea_generator'
          );
        }

        // 找到选中的Idea
        const selectedIdea = ideaOutput.ideas.find(
          (idea: any) => idea.ideaId === input.selectedIdeaId
        );

        if (!selectedIdea) {
          throw new PrerequisiteNotMetError(
            `Selected idea ${input.selectedIdeaId} not found`,
            'idea_generator'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'designing_experiment',
          AgentType.EXPERIMENT_DESIGNER
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.EXPERIMENT_DESIGNER);

        // 执行智能体
        const { output, metadata } = await agent.execute({
          selectedIdea,
          researchTopic: input.researchTopic,
          domain: input.domain,
        }, input.sessionId);

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.EXPERIMENT_DESIGNER,
          output,
          metadata
        );

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.EXPERIMENT_DESIGNER,
            executionTime: metadata.executionTime,
            timestamp: Date.now(),
          },
          message: 'Experiment design completed successfully',
        });
      }),
    {
      endpoint: '/api/agent/experiment',
      method: 'POST',
    }
  );
}
