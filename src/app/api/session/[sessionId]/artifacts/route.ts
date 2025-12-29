/**
 * 会话产物查询API
 * GET /api/session/:id/artifacts - 获取会话的所有智能体输出和论文版本
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { sessionManager } from '@/lib/redis/session-manager';
import { agentOutputManager } from '@/lib/redis/agent-output-manager';
import { paperVersionManager } from '@/lib/redis/paper-version-manager';
import { AgentType } from '@/types/session';
import { z } from 'zod';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

/**
 * 验证UUID格式
 */
function validateUUID(uuid: string): void {
  try {
    z.string().uuid().parse(uuid);
  } catch {
    throw new ValidationError('Invalid session ID format');
  }
}

/**
 * GET /api/session/:id/artifacts - 获取会话产物
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.session);

        const { sessionId } = params;
        validateUUID(sessionId);

        // 获取会话
        const session = await sessionManager.getSession(sessionId);

        if (!session) {
          throw new NotFoundError('Session');
        }

        // 获取所有智能体输出
        const requirements = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.REQUIREMENTS_ANALYZER
        );

        const literature = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.LITERATURE_RETRIEVER
        );

        const paperSummaries = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.PAPER_READER
        );

        const ideas = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.IDEA_GENERATOR
        );

        const experimentPlan = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.EXPERIMENT_DESIGNER
        );

        const executionResults = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.CODE_EXECUTOR
        );

        const analysisResults = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.RESULT_ANALYZER
        );

        const paperDraft = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.PAPER_WRITER
        );

        const reviewResults = await agentOutputManager.getAgentOutput(
          sessionId,
          AgentType.PAPER_REVIEWER
        );

        // 获取论文历史版本
        const paperVersions = await paperVersionManager.getPaperHistory(
          sessionId
        );

        // 统计信息
        const statistics = {
          totalPapersRetrieved: literature?.papers?.length || 0,
          papersAnalyzed: paperSummaries?.structuredPapers?.length || 0,
          ideasGenerated: ideas?.ideas?.length || 0,
          selectedIdea: ideas?.selectedIdea ? 1 : 0,
          experimentDefined: experimentPlan ? 1 : 0,
          codeExecuted: executionResults?.executionResult ? 1 : 0,
          findingsExtracted: analysisResults?.keyFindings?.length || 0,
          paperDrafts: paperVersions?.length || 0,
          reviewScore: reviewResults?.overallScore || null,
          reviewPassed: reviewResults?.passed || false,
        };

        return NextResponse.json({
          success: true,
          data: {
            sessionId,
            sessionInfo: {
              researchTopic: session.researchTopic,
              paperType: session.paperType,
              domain: session.domain,
              status: session.status,
            },
            artifacts: {
              requirements,
              literature,
              paperSummaries,
              ideas,
              experimentPlan,
              executionResults,
              analysisResults,
              paperDraft,
              reviewResults,
            },
            paperVersions: paperVersions?.map((version: any) => ({
              version: version.version,
              timestamp: version.timestamp,
              wordCount: version.wordCount,
              comment: version.comment,
            })),
            statistics,
          },
        });
      }),
    {
      endpoint: `/api/session/${params.sessionId}/artifacts`,
      method: 'GET',
    }
  );
}
