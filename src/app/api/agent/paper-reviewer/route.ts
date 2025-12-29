/**
 * 论文评审智能体API
 * POST /api/agent/paper-reviewer - 执行论文评审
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
const PaperReviewSchema = z.object({
  sessionId: z.string().uuid(),
  reviewCriteria: z.array(z.string()).optional(),
  hallucinationCheckEnabled: z.boolean().default(true),
});

type PaperReviewInput = z.infer<typeof PaperReviewSchema>;

/**
 * POST /api/agent/paper-reviewer - 执行论文评审
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: PaperReviewInput = PaperReviewSchema.parse(body);

        // 检查前置条件: 论文撰写是否完成
        const paperWriterOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.PAPER_WRITER
        );

        if (!paperWriterOutput) {
          throw new PrerequisiteNotMetError(
            'Paper writing must be completed first',
            'paper_writer'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'reviewing_paper',
          AgentType.PAPER_REVIEWER
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.PAPER_REVIEWER);

        // 获取原始文献和实验结果用于幻觉检测
        const literatureOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.LITERATURE_RETRIEVER
        );
        const executionOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.CODE_EXECUTOR
        );

        // 执行智能体
        const { output, metadata } = await agent.execute({
          paper: paperWriterOutput.paper,
          originalPapers: literatureOutput?.papers || [],
          experimentResults: executionOutput?.executionResult || {},
          reviewCriteria: input.reviewCriteria,
          hallucinationCheckEnabled: input.hallucinationCheckEnabled,
        }, input.sessionId);

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.PAPER_REVIEWER,
          output,
          metadata
        );

        // 如果评审通过,标记会话完成
        if (output.passed) {
          await sessionManager.completeSession(input.sessionId, output.overallScore);
        }

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.PAPER_REVIEWER,
            overallScore: output.overallScore,
            passed: output.passed,
            hallucinationCount: output.hallucinationFlags?.length || 0,
            executionTime: metadata.executionTime,
            timestamp: Date.now(),
          },
          message: output.passed
            ? 'Paper review passed successfully'
            : 'Paper review completed - revisions recommended',
        });
      }),
    {
      endpoint: '/api/agent/paper-reviewer',
      method: 'POST',
    }
  );
}
