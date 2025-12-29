/**
 * 导出API
 * GET /api/export/:id - 导出论文 (支持PDF/LaTeX/Markdown格式)
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit, RATE_LIMIT_CONFIGS } from '@/lib/api/rate-limit';
import { withLogging } from '@/lib/api/logger';
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';
import { paperVersionManager } from '@/lib/redis/paper-version-manager';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

/**
 * 导出为Markdown格式
 */
function exportToMarkdown(paper: any): string {
  let markdown = `# ${paper.title}\n\n`;

  // 作者信息 (如果有)
  if (paper.authors && paper.authors.length > 0) {
    markdown += `**Authors**: ${paper.authors.join(', ')}\n\n`;
  }

  // 摘要
  markdown += `## Abstract\n\n${paper.abstract}\n\n`;

  // 关键词
  if (paper.keywords && paper.keywords.length > 0) {
    markdown += `**Keywords**: ${paper.keywords.join(', ')}\n\n`;
  }

  // 各章节
  paper.sections.forEach((section: any) => {
    markdown += `## ${section.name}\n\n${section.content}\n\n`;

    // 子章节
    if (section.subsections && section.subsections.length > 0) {
      section.subsections.forEach((subsection: any) => {
        markdown += `### ${subsection.name}\n\n${subsection.content}\n\n`;
      });
    }
  });

  // 参考文献
  if (paper.references && paper.references.length > 0) {
    markdown += `## References\n\n`;
    paper.references.forEach((ref: any, index: number) => {
      const authors = ref.authors.join(', ');
      markdown += `[${index + 1}] ${authors}. "${ref.title}". ${ref.venue}, ${ref.year}.\n`;
      if (ref.doi) {
        markdown += `   DOI: ${ref.doi}\n`;
      }
      markdown += '\n';
    });
  }

  return markdown;
}

/**
 * 导出为LaTeX格式
 */
function exportToLaTeX(paper: any): string {
  let latex = `\\documentclass[conference]{IEEEtran}
\\usepackage{cite}
\\usepackage{amsmath,amssymb,amsfonts}
\\usepackage{algorithmic}
\\usepackage{graphicx}
\\usepackage{textcomp}

\\begin{document}

\\title{${paper.title}}

`;

  // 作者信息
  if (paper.authors && paper.authors.length > 0) {
    latex += `\\author{${paper.authors.join(', ')}}\n`;
  }

  latex += `\\maketitle

\\begin{abstract}
${paper.abstract}
\\end{abstract}

\\begin{IEEEkeywords}
${paper.keywords ? paper.keywords.join(', ') : ''}
\\end{IEEEkeywords}

`;

  // 各章节
  paper.sections.forEach((section: any) => {
    latex += `\\section{${section.name}}\n${section.content}\n\n`;

    // 子章节
    if (section.subsections && section.subsections.length > 0) {
      section.subsections.forEach((subsection: any) => {
        latex += `\\subsection{${subsection.name}}\n${subsection.content}\n\n`;
      });
    }
  });

  // 参考文献
  if (paper.references && paper.references.length > 0) {
    latex += `\\begin{thebibliography}{${paper.references.length}}\n`;
    paper.references.forEach((ref: any, index: number) => {
      const authors = ref.authors.join(', ');
      latex += `\\bibitem{ref${index + 1}} ${authors}, "${ref.title}", \\textit{${ref.venue}}, ${ref.year}.\n`;
    });
    latex += `\\end{thebibliography}\n`;
  }

  latex += `\\end{document}`;

  return latex;
}

/**
 * 导出为简单的PDF (实际应该使用puppeteer或LaTeX编译)
 * 这里返回HTML,可以在前端转换为PDF
 */
function exportToPDFHTML(paper: any): string {
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${paper.title}</title>
  <style>
    body {
      font-family: 'Times New Roman', serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
      line-height: 1.6;
    }
    h1 {
      text-align: center;
      margin-bottom: 30px;
    }
    h2 {
      margin-top: 30px;
      border-bottom: 1px solid #ccc;
      padding-bottom: 5px;
    }
    .abstract {
      font-style: italic;
      margin: 20px 0;
      padding: 15px;
      background: #f5f5f5;
    }
    .keywords {
      margin: 15px 0;
    }
    .reference {
      margin: 5px 0;
      padding-left: 20px;
      text-indent: -20px;
    }
  </style>
</head>
<body>
  <h1>${paper.title}</h1>

  ${paper.authors && paper.authors.length > 0 ? `<p style="text-align: center;"><strong>${paper.authors.join(', ')}</strong></p>` : ''}

  <div class="abstract">
    <h2>Abstract</h2>
    <p>${paper.abstract}</p>
  </div>

  ${paper.keywords && paper.keywords.length > 0 ? `<div class="keywords"><strong>Keywords:</strong> ${paper.keywords.join(', ')}</div>` : ''}

  ${paper.sections.map((section: any) => `
    <h2>${section.name}</h2>
    <div>${section.content.split('\n').map((p: string) => `<p>${p}</p>`).join('')}</div>
    ${section.subsections && section.subsections.length > 0 ? section.subsections.map((sub: any) => `
      <h3>${sub.name}</h3>
      <div>${sub.content.split('\n').map((p: string) => `<p>${p}</p>`).join('')}</div>
    `).join('') : ''}
  `).join('')}

  ${paper.references && paper.references.length > 0 ? `
    <h2>References</h2>
    ${paper.references.map((ref: any, index: number) => `
      <div class="reference">
        [${index + 1}] ${ref.authors.join(', ')}. "${ref.title}". <em>${ref.venue}</em>, ${ref.year}.
        ${ref.doi ? `DOI: ${ref.doi}` : ''}
      </div>
    `).join('')}
  ` : ''}
</body>
</html>`;

  return html;
}

/**
 * GET /api/export/:id - 导出论文
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        await withRateLimit(request, RATE_LIMIT_CONFIGS.export);

        const { sessionId } = params;

        // 获取查询参数
        const searchParams = request.nextUrl.searchParams;
        const format = searchParams.get('format') || 'markdown'; // pdf | latex | markdown
        const version = searchParams.get('version'); // 可选: 指定版本号

        // 获取论文
        const paper = version
          ? await paperVersionManager.getPaperVersion(sessionId, parseInt(version))
          : await paperVersionManager.getLatestPaper(sessionId);

        if (!paper) {
          throw new NotFoundError('Paper');
        }

        // 根据格式导出
        let content: string | Buffer;
        let contentType: string;
        let filename: string;

        switch (format.toLowerCase()) {
          case 'pdf':
            // 返回HTML (前端使用html2pdf或浏览器打印)
            content = exportToPDFHTML(paper);
            contentType = 'text/html';
            filename = `paper-${sessionId}.html`;
            break;

          case 'latex':
            content = exportToLaTeX(paper);
            contentType = 'application/x-latex';
            filename = `paper-${sessionId}.tex`;
            break;

          case 'markdown':
            content = exportToMarkdown(paper);
            contentType = 'text/markdown';
            filename = `paper-${sessionId}.md`;
            break;

          default:
            throw new ValidationError(`Invalid format: ${format}. Use pdf, latex, or markdown`);
        }

        // 返回文件
        return new NextResponse(content, {
          headers: {
            'Content-Type': contentType,
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Content-Length': Buffer.byteLength(content).toString(),
          },
        });
      }),
    {
      endpoint: `/api/export/${params.sessionId}`,
      method: 'GET',
    }
  );
}
