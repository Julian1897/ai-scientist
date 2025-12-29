/**
 * 结果分析智能体API
 * POST /api/agent/result-analyzer - 执行结果分析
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
const ResultAnalysisSchema = z.object({
  sessionId: z.string().uuid(),
  analysisDepth: z.enum(['basic', 'standard', 'deep']).default('standard'),
});

type ResultAnalysisInput = z.infer<typeof ResultAnalysisSchema>;

/**
 * POST /api/agent/result-analyzer - 执行结果分析
 */
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.agent);

        const body = await request.json();
        const input: ResultAnalysisInput = ResultAnalysisSchema.parse(body);

        // 检查前置条件: 代码执行是否完成
        const executionOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          AgentType.CODE_EXECUTOR
        );

        if (!executionOutput) {
          throw new PrerequisiteNotMetError(
            'Code execution must be completed first',
            'code_executor'
          );
        }

        // 更新会话状态
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'analyzing_results',
          AgentType.RESULT_ANALYZER
        );

        // 获取智能体
        const deepseek = new DeepSeekClient({
          apiKey: process.env.DEEPSEEK_API_KEY!,
        });

        const factory = getAgentFactory(deepseek);
        const agent = factory.getAgent(AgentType.RESULT_ANALYZER);

        // 执行智能体
        const { output, metadata } = await agent.execute({
          executionResult: executionOutput.executionResult,
          experimentPlan: executionOutput.experimentPlan,
          analysisDepth: input.analysisDepth,
        }, input.sessionId);

        // 保存输出
        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          AgentType.RESULT_ANALYZER,
          output,
          metadata
        );

        return NextResponse.json({
          success: true,
          data: output,
          metadata: {
            sessionId: input.sessionId,
            agentType: AgentType.RESULT_ANALYZER,
            executionTime: metadata.executionTime,
            findingsCount: output.keyFindings?.length || 0,
            timestamp: Date.now(),
          },
          message: 'Result analysis completed successfully',
        });
      }),
    {
      endpoint: '/api/agent/result-analyzer',
      method: 'POST',
    }
  );
}
