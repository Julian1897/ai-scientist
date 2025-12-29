/**
 * 人机交互API
 * POST /api/interaction/submit - 提交用户交互响应
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError } from '@/lib/errors/api-error';
import { sessionManager } from '@/lib/redis/session-manager';
import { interactionManager } from '@/lib/redis/interaction-manager';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { AgentType } from '@/types/session';
import { InteractionType } from '@/types/requirements-analyzer';

/**
 * 请求体验证Schema
 */
const SubmitInteractionSchema = z.object({
  sessionId: z.string().uuid(),
  interactionId: z.string(),
  response: z.any(), // 响应数据 (结构取决于交互类型)
});

type SubmitInteractionInput = z.infer<typeof SubmitInteractionSchema>;

/**
 * POST /api/interaction/submit - 提交用户交互响应
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.interaction);

        const body = await request.json();
        const input: SubmitInteractionInput = SubmitInteractionSchema.parse(body);

        // 获取交互记录
        const interactions = await interactionManager.getInteractions(input.sessionId);
        const interaction = interactions.find(i => i.interactionId === input.interactionId);

        if (!interaction) {
          throw new NotFoundError('Interaction');
        }

        if (interaction.status === 'completed') {
          return NextResponse.json(
            {
              error: 'Interaction already completed',
              code: 'INTERACTION_ALREADY_COMPLETED',
            },
            { status: 400 }
          );
        }

        // 更新交互响应
        await interactionManager.updateInteractionResponse(
          input.sessionId,
          input.interactionId,
          input.response
        );

        // 根据交互类型更新会话状态和智能体输出
        switch (interaction.type) {
          case InteractionType.CONFIRM_REQUIREMENTS:
            // 需求确认后继续文献检索
            await sessionManager.updateSessionStatus(
              input.sessionId,
              'retrieving_literature',
              AgentType.LITERATURE_RETRIEVER
            );
            break;

          case InteractionType.SELECT_IDEA:
            // 保存选中的Idea
            const ideaOutput = await agentOutputManager.getAgentOutput(
              input.sessionId,
              AgentType.IDEA_GENERATOR
            );

            const selectedIdea = ideaOutput.ideas.find(
              (idea: any) => idea.ideaId === input.response.selectedIdeaId
            );

            if (selectedIdea) {
              await agentOutputManager.saveAgentOutput(
                input.sessionId,
                AgentType.IDEA_GENERATOR,
                {
                  ...ideaOutput,
                  selectedIdea,
                }
              );
            }

            // 继续实验设计
            await sessionManager.updateSessionStatus(
              input.sessionId,
              'designing_experiment',
              AgentType.EXPERIMENT_DESIGNER
            );
            break;

          case InteractionType.REVIEW_EXPERIMENT:
            if (input.response.approved) {
              // 实验方案批准,继续代码执行
              await sessionManager.updateSessionStatus(
                input.sessionId,
                'executing_code',
                AgentType.CODE_EXECUTOR
              );
            } else {
              // 重新生成实验设计
              await sessionManager.updateSessionStatus(
                input.sessionId,
                'designing_experiment',
                AgentType.EXPERIMENT_DESIGNER
              );
            }
            break;

          case InteractionType.APPROVE_OUTLINE:
            // 大纲批准,开始撰写论文
            await sessionManager.updateSessionStatus(
              input.sessionId,
              'writing_paper',
              AgentType.PAPER_WRITER
            );
            break;

          case InteractionType.REVIEW_PAPER:
            if (input.response.approved) {
              // 论文批准,标记完成
              await sessionManager.completeSession(input.sessionId);
            } else {
              // 修改论文
              await sessionManager.updateSessionStatus(
                input.sessionId,
                'writing_paper',
                AgentType.PAPER_WRITER
              );
            }
            break;

          default:
            // 未知交互类型,只更新状态
            break;
        }

        return NextResponse.json({
          success: true,
          message: 'Interaction response submitted successfully',
          data: {
            interactionId: input.interactionId,
            status: 'completed',
            nextStep: 'proceeding_to_next_agent',
          },
        });
      }),
    {
      endpoint: '/api/interaction/submit',
      method: 'POST',
    }
  );
}
