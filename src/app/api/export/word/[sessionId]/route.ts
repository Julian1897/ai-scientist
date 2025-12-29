/**
 * Word导出API
 * GET /api/export/word/[sessionId] - 导出论文为Word文档
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError } from '@/lib/errors/api-error';
import { WorkflowRunner } from '@/lib/langgraph/runner';
import { wordExporter } from '@/lib/export/word-exporter';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

/**
 * GET /api/export/word/:sessionId - 导出Word文档
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  const { sessionId } = params;

  return withLogging(
    () =>
      withErrorHandler(async () => {
        console.log(`[WordExport] Exporting Word for session: ${sessionId}`);

        // 获取工作流状态
        const runner = new WorkflowRunner();
        const state = await runner.getWorkflowState(sessionId);

        if (!state) {
          throw new NotFoundError('Session');
        }

        // 检查是否有最终论文
        const finalPaper = state.finalPaper || state.paperDraft;

        if (!finalPaper) {
          return NextResponse.json(
            {
              success: false,
              error: 'Paper not found. Please complete the workflow first.',
            },
            { status: 400 }
          );
        }

        // 导出为Buffer
        const buffer = await wordExporter.exportToBuffer({
          title: finalPaper.title || '未命名论文',
          abstract: finalPaper.abstract || '',
          keywords: finalPaper.keywords || [],
          sections: finalPaper.sections || [],
          figures: finalPaper.figures || [],
          references: finalPaper.references || [],
          metadata: finalPaper.metadata,
        });

        // 生成文件名
        const filename = `${finalPaper.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')}_论文.docx`;

        // 返回Word文件
        return new NextResponse(buffer as unknown as BodyInit, {
          status: 200,
          headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
          },
        });
      }),
    {
      endpoint: `/api/export/word/${sessionId}`,
      method: 'GET',
    }
  );
}
