# AI科学家多智能体助手 - 后端API开发文档

> **文档版本**: v1.0.0
> **创建日期**: 2025-12-27
> **适用范围**: MVP v0.1 - v2.0
> **技术栈**: Next.js 14 API Routes + TypeScript + Zod + Redis
> **文档目标**: 提供完整的后端API设计、实现和测试指南

---

## 📚 目录

1. [Next.js 14 API Routes基础](#1-nextjs-14-api-routes基础)
2. [智能体API端点设计](#2-智能体api端点设计)
3. [会话管理API](#3-会话管理api)
4. [人机交互API](#4-人机交互api)
5. [导出功能API](#5-导出功能api)
6. [中间件设计](#6-中间件设计)
7. [错误处理](#7-错误处理)
8. [API安全](#8-api安全)
9. [数据验证](#9-数据验证)
10. [API测试](#10-api测试)
11. [API文档生成](#11-api文档生成)
12. [性能优化](#12-性能优化)

---

## 1. Next.js 14 API Routes基础

### 1.1 App Router API结构

Next.js 14使用基于文件系统的API路由,所有API端点位于 `app/api/` 目录下。

```
app/
├── api/
│   ├── agent/                      # 智能体API
│   │   ├── requirements/
│   │   │   └── route.ts            # /api/agent/requirements
│   │   ├── literature/
│   │   │   └── route.ts            # /api/agent/literature
│   │   ├── paper-reader/
│   │   │   └── route.ts            # /api/agent/paper-reader
│   │   ├── idea-generator/
│   │   │   └── route.ts            # /api/agent/idea-generator
│   │   ├── experiment/
│   │   │   └── route.ts            # /api/agent/experiment
│   │   ├── code-executor/
│   │   │   └── route.ts            # /api/agent/code-executor
│   │   ├── result-analyzer/
│   │   │   └── route.ts            # /api/agent/result-analyzer
│   │   ├── paper-writer/
│   │   │   └── route.ts            # /api/agent/paper-writer
│   │   └── paper-reviewer/
│   │       └── route.ts            # /api/agent/paper-reviewer
│   ├── session/
│   │   ├── route.ts                # /api/session (创建会话)
│   │   └── [sessionId]/
│   │       ├── route.ts            # /api/session/:id (获取/更新会话)
│   │       ├── status/
│   │       │   └── route.ts        # /api/session/:id/status
│   │       └── artifacts/
│   │           └── route.ts        # /api/session/:id/artifacts
│   ├── interaction/
│   │   └── submit/
│   │       └── route.ts            # /api/interaction/submit
│   ├── export/
│   │   └── [sessionId]/
│   │       └── route.ts            # /api/export/:id?format=pdf
│   └── health/
│       └── route.ts                # /api/health (健康检查)
```

### 1.2 Route Handler基础模板

```typescript
// app/api/hello/route.ts
import { NextRequest, NextResponse } from 'next/server';

// GET /api/hello
export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: 'Hello from Next.js API',
    timestamp: Date.now(),
  });
}

// POST /api/hello
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 业务逻辑...

    return NextResponse.json({
      success: true,
      data: body,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    );
  }
}

// PUT /api/hello
export async function PUT(request: NextRequest) {
  // 更新资源逻辑...
  return NextResponse.json({ success: true });
}

// DELETE /api/hello
export async function DELETE(request: NextRequest) {
  // 删除资源逻辑...
  return NextResponse.json({ success: true });
}
```

### 1.3 动态路由参数

```typescript
// app/api/session/[sessionId]/route.ts
import { NextRequest, NextResponse } from 'next/server';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  const { sessionId } = params;

  // 使用sessionId获取数据...

  return NextResponse.json({
    sessionId,
    data: {},
  });
}
```

### 1.4 查询参数和请求头

```typescript
// app/api/export/[sessionId]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  // 获取查询参数
  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get('format') || 'pdf'; // ?format=pdf

  // 获取请求头
  const authorization = request.headers.get('authorization');

  return NextResponse.json({
    sessionId: params.sessionId,
    format,
    hasAuth: !!authorization,
  });
}
```

---

## 2. 智能体API端点设计

### 2.1 需求分析智能体API

```typescript
// app/api/agent/requirements/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requirementsAnalyzerAgent } from '@/agents/requirements-analyzer.agent';
import { createSession, updateSessionStatus } from '@/lib/redis/session-manager';
import { saveAgentOutput } from '@/lib/redis/agent-output-manager';
import { withErrorHandler } from '@/lib/api/error-handler';
import { withRateLimit } from '@/lib/api/rate-limit';

// 请求体验证schema
const RequirementsAnalysisSchema = z.object({
  sessionId: z.string().uuid(),
  researchTopic: z.string().min(10).max(500),
  paperType: z.enum([
    'literature_review',
    'experimental_report',
    'conference_paper',
    'journal_paper',
    'thesis',
  ]),
  domain: z.enum([
    'computer_science',
    'geo_science',
    'biomedical',
    'physics',
    'chemistry',
    'materials_science',
  ]).optional(),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
});

type RequirementsAnalysisInput = z.infer<typeof RequirementsAnalysisSchema>;

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    // 1. 解析请求体
    const body = await request.json();

    // 2. 验证输入
    const input: RequirementsAnalysisInput = RequirementsAnalysisSchema.parse(body);

    // 3. 速率限制检查
    await withRateLimit(request);

    // 4. 更新会话状态
    await updateSessionStatus(
      input.sessionId,
      'analyzing_requirements',
      'requirements_analyzer'
    );

    // 5. 执行智能体
    const output = await requirementsAnalyzerAgent.execute({
      researchTopic: input.researchTopic,
      paperType: input.paperType,
      domain: input.domain,
      wordCountTarget: input.wordCountTarget,
    });

    // 6. 保存输出到Redis
    await saveAgentOutput(
      input.sessionId,
      'requirements_analyzer',
      output
    );

    // 7. 返回结果
    return NextResponse.json({
      success: true,
      data: output,
      metadata: {
        sessionId: input.sessionId,
        agentType: 'requirements_analyzer',
        timestamp: Date.now(),
      },
    });
  });
}
```

### 2.2 文献检索智能体API

```typescript
// app/api/agent/literature/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { literatureRetrieverAgent } from '@/agents/literature-retriever.agent';
import { getAgentOutput, saveAgentOutput } from '@/lib/redis/agent-output-manager';
import { updateSessionStatus } from '@/lib/redis/session-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const LiteratureRetrievalSchema = z.object({
  sessionId: z.string().uuid(),
  researchTopic: z.string(),
  keywords: z.array(z.string()).optional(),
  domain: z.enum([
    'computer_science',
    'geo_science',
    'biomedical',
    'physics',
    'chemistry',
    'materials_science',
  ]),
  maxPapers: z.number().min(10).max(100).default(50),
  startYear: z.number().min(1900).max(2025).optional(),
  sources: z.array(z.enum(['semantic_scholar', 'pubmed', 'arxiv'])).optional(),
});

type LiteratureRetrievalInput = z.infer<typeof LiteratureRetrievalSchema>;

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();
    const input: LiteratureRetrievalInput = LiteratureRetrievalSchema.parse(body);

    // 检查前置条件: 需求分析是否完成
    const requirementsOutput = await getAgentOutput(
      input.sessionId,
      'requirements_analyzer'
    );

    if (!requirementsOutput) {
      return NextResponse.json(
        {
          error: 'Requirements analysis must be completed first',
          code: 'PREREQUISITE_NOT_MET',
        },
        { status: 400 }
      );
    }

    // 更新会话状态
    await updateSessionStatus(
      input.sessionId,
      'retrieving_literature',
      'literature_retriever'
    );

    // 执行智能体
    const output = await literatureRetrieverAgent.execute({
      researchTopic: input.researchTopic,
      keywords: input.keywords || requirementsOutput.keywords,
      domain: input.domain,
      maxPapers: input.maxPapers,
      startYear: input.startYear,
      sources: input.sources || ['semantic_scholar', 'pubmed', 'arxiv'],
    });

    // 保存输出
    await saveAgentOutput(
      input.sessionId,
      'literature_retriever',
      output
    );

    return NextResponse.json({
      success: true,
      data: output,
      metadata: {
        sessionId: input.sessionId,
        agentType: 'literature_retriever',
        paperCount: output.papers.length,
        timestamp: Date.now(),
      },
    });
  });
}
```

### 2.3 Idea生成智能体API

```typescript
// app/api/agent/idea-generator/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ideaGeneratorAgent } from '@/agents/idea-generator.agent';
import { getAgentOutput, saveAgentOutput } from '@/lib/redis/agent-output-manager';
import { updateSessionStatus } from '@/lib/redis/session-manager';
import { saveInteraction } from '@/lib/redis/interaction-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const IdeaGenerationSchema = z.object({
  sessionId: z.string().uuid(),
  literatureSummary: z.string().optional(),
  researchGaps: z.array(z.string()).optional(),
  ideaCount: z.number().min(3).max(20).default(10),
});

type IdeaGenerationInput = z.infer<typeof IdeaGenerationSchema>;

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();
    const input: IdeaGenerationInput = IdeaGenerationSchema.parse(body);

    // 检查前置条件: 论文研读是否完成
    const paperReaderOutput = await getAgentOutput(
      input.sessionId,
      'paper_reader'
    );

    if (!paperReaderOutput) {
      return NextResponse.json(
        {
          error: 'Paper reading must be completed first',
          code: 'PREREQUISITE_NOT_MET',
        },
        { status: 400 }
      );
    }

    // 更新会话状态
    await updateSessionStatus(
      input.sessionId,
      'generating_ideas',
      'idea_generator'
    );

    // 执行智能体
    const output = await ideaGeneratorAgent.execute({
      literatureSummary: input.literatureSummary || paperReaderOutput.literatureSummary,
      researchGaps: input.researchGaps || paperReaderOutput.researchGaps,
      structuredPapers: paperReaderOutput.structuredPapers,
      ideaCount: input.ideaCount,
    });

    // 保存输出
    await saveAgentOutput(
      input.sessionId,
      'idea_generator',
      output
    );

    // 创建人机交互记录 (需要用户选择Idea)
    await saveInteraction(input.sessionId, {
      type: 'select_idea',
      data: {
        ideas: output.ideas,
      },
      response: null,
      status: 'pending',
    });

    // 更新会话状态为等待交互
    await updateSessionStatus(
      input.sessionId,
      'waiting_idea_selection',
      'idea_generator'
    );

    return NextResponse.json({
      success: true,
      data: output,
      metadata: {
        sessionId: input.sessionId,
        agentType: 'idea_generator',
        ideaCount: output.ideas.length,
        requiresInteraction: true,
        timestamp: Date.now(),
      },
    });
  });
}
```

### 2.4 代码执行智能体API

```typescript
// app/api/agent/code-executor/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { codeExecutorAgent } from '@/agents/code-executor.agent';
import { getAgentOutput, saveAgentOutput } from '@/lib/redis/agent-output-manager';
import { updateSessionStatus } from '@/lib/redis/session-manager';
import { withErrorHandler } from '@/lib/api/error-handler';
import { RedisLogger } from '@/lib/redis/logger';

const CodeExecutionSchema = z.object({
  sessionId: z.string().uuid(),
  maxRetries: z.number().min(0).max(5).default(3),
  timeout: z.number().min(30).max(1800).default(300), // 30秒到30分钟
});

type CodeExecutionInput = z.infer<typeof CodeExecutionSchema>;

const logger = new RedisLogger();

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();
    const input: CodeExecutionInput = CodeExecutionSchema.parse(body);

    // 检查前置条件: 实验设计是否完成
    const experimentOutput = await getAgentOutput(
      input.sessionId,
      'experiment_designer'
    );

    if (!experimentOutput) {
      return NextResponse.json(
        {
          error: 'Experiment design must be completed first',
          code: 'PREREQUISITE_NOT_MET',
        },
        { status: 400 }
      );
    }

    // 更新会话状态
    await updateSessionStatus(
      input.sessionId,
      'executing_code',
      'code_executor'
    );

    // 记录开始执行
    await logger.info(
      input.sessionId,
      'code_executor',
      'Starting code execution'
    );

    // 执行智能体 (支持重试)
    let lastError: Error | null = null;
    let output: any = null;

    for (let attempt = 1; attempt <= input.maxRetries + 1; attempt++) {
      try {
        await logger.info(
          input.sessionId,
          'code_executor',
          `Execution attempt ${attempt}/${input.maxRetries + 1}`
        );

        output = await codeExecutorAgent.execute({
          experimentPlan: experimentOutput.experimentPlan,
          code: experimentOutput.code,
          timeout: input.timeout,
        });

        // 执行成功,跳出重试循环
        await logger.info(
          input.sessionId,
          'code_executor',
          'Code execution succeeded'
        );
        break;
      } catch (error) {
        lastError = error as Error;

        await logger.error(
          input.sessionId,
          'code_executor',
          `Execution attempt ${attempt} failed: ${lastError.message}`
        );

        if (attempt >= input.maxRetries + 1) {
          // 达到最大重试次数
          throw lastError;
        }

        // 等待后重试 (指数退避)
        const delay = Math.pow(2, attempt - 1) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    // 保存输出
    await saveAgentOutput(
      input.sessionId,
      'code_executor',
      output
    );

    return NextResponse.json({
      success: true,
      data: output,
      metadata: {
        sessionId: input.sessionId,
        agentType: 'code_executor',
        executionTime: output.executionTime,
        retries: output.retryCount || 0,
        timestamp: Date.now(),
      },
    });
  });
}
```

### 2.5 论文撰写智能体API

```typescript
// app/api/agent/paper-writer/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { paperWriterAgent } from '@/agents/paper-writer.agent';
import { getAgentOutput, saveAgentOutput } from '@/lib/redis/agent-output-manager';
import { updateSessionStatus } from '@/lib/redis/session-manager';
import { savePaperVersion } from '@/lib/redis/paper-version-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const PaperWritingSchema = z.object({
  sessionId: z.string().uuid(),
  sections: z.array(z.string()).optional(),
  citationStyle: z.enum(['apa', 'mla', 'chicago', 'ieee', 'acm']).default('ieee'),
  languageStyle: z.enum(['formal', 'academic', 'technical']).default('academic'),
});

type PaperWritingInput = z.infer<typeof PaperWritingSchema>;

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();
    const input: PaperWritingInput = PaperWritingSchema.parse(body);

    // 获取所有前置智能体的输出
    const requirementsOutput = await getAgentOutput(input.sessionId, 'requirements_analyzer');
    const literatureOutput = await getAgentOutput(input.sessionId, 'literature_retriever');
    const paperReaderOutput = await getAgentOutput(input.sessionId, 'paper_reader');
    const ideaOutput = await getAgentOutput(input.sessionId, 'idea_generator');
    const experimentOutput = await getAgentOutput(input.sessionId, 'experiment_designer');
    const executionOutput = await getAgentOutput(input.sessionId, 'code_executor');
    const resultsOutput = await getAgentOutput(input.sessionId, 'result_analyzer');

    // 检查必要的前置条件
    if (!resultsOutput) {
      return NextResponse.json(
        {
          error: 'Result analysis must be completed first',
          code: 'PREREQUISITE_NOT_MET',
        },
        { status: 400 }
      );
    }

    // 更新会话状态
    await updateSessionStatus(
      input.sessionId,
      'writing_paper',
      'paper_writer'
    );

    // 执行智能体
    const output = await paperWriterAgent.execute({
      sessionId: input.sessionId,
      requirements: requirementsOutput,
      literature: literatureOutput,
      paperSummaries: paperReaderOutput,
      selectedIdea: ideaOutput.selectedIdea,
      experimentPlan: experimentOutput.experimentPlan,
      executionResults: executionOutput,
      analysisResults: resultsOutput,
      sections: input.sections,
      citationStyle: input.citationStyle,
      languageStyle: input.languageStyle,
    });

    // 保存输出
    await saveAgentOutput(
      input.sessionId,
      'paper_writer',
      output
    );

    // 保存论文版本
    await savePaperVersion(
      input.sessionId,
      output.paper,
      'Initial draft'
    );

    return NextResponse.json({
      success: true,
      data: output,
      metadata: {
        sessionId: input.sessionId,
        agentType: 'paper_writer',
        wordCount: output.paper.metadata.totalWordCount,
        sectionCount: output.paper.sections.length,
        citationCount: output.paper.references.length,
        timestamp: Date.now(),
      },
    });
  });
}
```

---

## 3. 会话管理API

### 3.1 创建会话

```typescript
// app/api/session/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { SessionManager } from '@/lib/redis/session-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const CreateSessionSchema = z.object({
  userId: z.string().uuid(),
  researchTopic: z.string().min(10).max(500),
  paperType: z.enum([
    'literature_review',
    'experimental_report',
    'conference_paper',
    'journal_paper',
    'thesis',
  ]),
  domain: z.enum([
    'computer_science',
    'geo_science',
    'biomedical',
    'physics',
    'chemistry',
    'materials_science',
  ]).optional(),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
  deadline: z.string().datetime().optional(),
});

type CreateSessionInput = z.infer<typeof CreateSessionSchema>;

const sessionManager = new SessionManager();

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();
    const input: CreateSessionInput = CreateSessionSchema.parse(body);

    // 生成会话ID
    const sessionId = uuidv4();

    // 创建会话
    await sessionManager.createSession(sessionId, {
      userId: input.userId,
      researchTopic: input.researchTopic,
      paperType: input.paperType,
      domain: input.domain,
      wordCountTarget: input.wordCountTarget,
      deadline: input.deadline,
    });

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        status: 'pending',
        createdAt: Date.now(),
      },
    }, { status: 201 });
  });
}

export async function GET(request: NextRequest) {
  return withErrorHandler(async () => {
    // 获取查询参数
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // 获取用户的所有会话 (实现略)
    const sessions = await sessionManager.getUserSessions(userId);

    return NextResponse.json({
      success: true,
      data: sessions,
      count: sessions.length,
    });
  });
}
```

### 3.2 获取和更新会话

```typescript
// app/api/session/[sessionId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SessionManager } from '@/lib/redis/session-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const sessionManager = new SessionManager();

interface RouteParams {
  params: {
    sessionId: string;
  };
}

// GET /api/session/:id
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    const session = await sessionManager.getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: session,
    });
  });
}

// PUT /api/session/:id
const UpdateSessionSchema = z.object({
  status: z.enum([
    'pending',
    'analyzing_requirements',
    'retrieving_literature',
    'reading_papers',
    'generating_ideas',
    'designing_experiment',
    'executing_code',
    'analyzing_results',
    'writing_paper',
    'reviewing_paper',
    'completed',
    'failed',
  ]).optional(),
  currentAgent: z.string().optional(),
  domain: z.string().optional(),
  wordCountTarget: z.number().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;
    const body = await request.json();
    const updates = UpdateSessionSchema.parse(body);

    const session = await sessionManager.getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // 更新会话
    await sessionManager.updateSession(sessionId, updates);

    // 获取更新后的会话
    const updatedSession = await sessionManager.getSession(sessionId);

    return NextResponse.json({
      success: true,
      data: updatedSession,
    });
  });
}

// DELETE /api/session/:id
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    const session = await sessionManager.getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    await sessionManager.deleteSession(sessionId);

    return NextResponse.json({
      success: true,
      message: 'Session deleted successfully',
    });
  });
}
```

### 3.3 会话状态查询

```typescript
// app/api/session/[sessionId]/status/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/redis/session-manager';
import { AgentOutputManager } from '@/lib/redis/agent-output-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const sessionManager = new SessionManager();
const agentOutputManager = new AgentOutputManager();

interface RouteParams {
  params: {
    sessionId: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    const session = await sessionManager.getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // 获取所有智能体的执行状态
    const agentTypes = [
      'requirements_analyzer',
      'literature_retriever',
      'paper_reader',
      'idea_generator',
      'experiment_designer',
      'code_executor',
      'result_analyzer',
      'paper_writer',
      'paper_reviewer',
    ];

    const agentStatuses = await Promise.all(
      agentTypes.map(async (agentType) => {
        const metadata = await agentOutputManager.getAgentMetadata(
          sessionId,
          agentType
        );

        return {
          agentType,
          status: metadata ? 'completed' : 'pending',
          timestamp: metadata?.timestamp,
          executionTime: metadata?.executionTime,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        overallStatus: session.status,
        currentAgent: session.currentAgent,
        completedAgents: session.completedAgents,
        agentStatuses,
        startTime: session.startTime,
        lastUpdate: session.lastUpdate,
        completedAt: session.completedAt,
      },
    });
  });
}
```

### 3.4 会话产物查询

```typescript
// app/api/session/[sessionId]/artifacts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { SessionManager } from '@/lib/redis/session-manager';
import { AgentOutputManager } from '@/lib/redis/agent-output-manager';
import { PaperVersionManager } from '@/lib/redis/paper-version-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const sessionManager = new SessionManager();
const agentOutputManager = new AgentOutputManager();
const paperVersionManager = new PaperVersionManager();

interface RouteParams {
  params: {
    sessionId: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    const session = await sessionManager.getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // 获取所有智能体输出
    const requirements = await agentOutputManager.getAgentOutput(
      sessionId,
      'requirements_analyzer'
    );
    const literature = await agentOutputManager.getAgentOutput(
      sessionId,
      'literature_retriever'
    );
    const paperSummaries = await agentOutputManager.getAgentOutput(
      sessionId,
      'paper_reader'
    );
    const ideas = await agentOutputManager.getAgentOutput(
      sessionId,
      'idea_generator'
    );
    const experimentPlan = await agentOutputManager.getAgentOutput(
      sessionId,
      'experiment_designer'
    );
    const executionResults = await agentOutputManager.getAgentOutput(
      sessionId,
      'code_executor'
    );
    const analysisResults = await agentOutputManager.getAgentOutput(
      sessionId,
      'result_analyzer'
    );

    // 获取论文历史版本
    const paperVersions = await paperVersionManager.getPaperHistory(sessionId);

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        artifacts: {
          requirements,
          literature,
          paperSummaries,
          ideas,
          experimentPlan,
          executionResults,
          analysisResults,
        },
        paperVersions,
      },
    });
  });
}
```

---

## 4. 人机交互API

### 4.1 提交交互响应

```typescript
// app/api/interaction/submit/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { InteractionManager } from '@/lib/redis/interaction-manager';
import { SessionManager } from '@/lib/redis/session-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const SubmitInteractionSchema = z.object({
  sessionId: z.string().uuid(),
  interactionId: z.string(),
  response: z.any(), // 响应数据 (结构取决于交互类型)
});

type SubmitInteractionInput = z.infer<typeof SubmitInteractionSchema>;

const interactionManager = new InteractionManager();
const sessionManager = new SessionManager();

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();
    const input: SubmitInteractionInput = SubmitInteractionSchema.parse(body);

    // 获取交互记录
    const interactions = await interactionManager.getInteractions(input.sessionId);
    const interaction = interactions.find(i => i.interaction_id === input.interactionId);

    if (!interaction) {
      return NextResponse.json(
        { error: 'Interaction not found' },
        { status: 404 }
      );
    }

    if (interaction.status === 'completed') {
      return NextResponse.json(
        { error: 'Interaction already completed' },
        { status: 400 }
      );
    }

    // 更新交互响应
    await interactionManager.updateInteractionResponse(
      input.sessionId,
      input.interactionId,
      input.response
    );

    // 根据交互类型更新会话状态
    switch (interaction.type) {
      case 'confirm_requirements':
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'retrieving_literature',
          'literature_retriever'
        );
        break;

      case 'select_idea':
        // 保存选中的Idea
        const ideaOutput = await agentOutputManager.getAgentOutput(
          input.sessionId,
          'idea_generator'
        );
        const selectedIdea = ideaOutput.ideas.find(
          (idea: any) => idea.idea_id === input.response.selectedIdeaId
        );

        await agentOutputManager.saveAgentOutput(
          input.sessionId,
          'idea_generator',
          {
            ...ideaOutput,
            selectedIdea,
          }
        );

        await sessionManager.updateSessionStatus(
          input.sessionId,
          'designing_experiment',
          'experiment_designer'
        );
        break;

      case 'review_experiment':
        if (input.response.approved) {
          await sessionManager.updateSessionStatus(
            input.sessionId,
            'executing_code',
            'code_executor'
          );
        } else {
          // 重新生成实验设计
          await sessionManager.updateSessionStatus(
            input.sessionId,
            'designing_experiment',
            'experiment_designer'
          );
        }
        break;

      case 'approve_outline':
        await sessionManager.updateSessionStatus(
          input.sessionId,
          'writing_paper',
          'paper_writer'
        );
        break;

      case 'review_paper':
        if (input.response.approved) {
          await sessionManager.updateSessionStatus(
            input.sessionId,
            'completed',
            'paper_reviewer'
          );
        } else {
          // 修改论文
          await sessionManager.updateSessionStatus(
            input.sessionId,
            'writing_paper',
            'paper_writer'
          );
        }
        break;
    }

    return NextResponse.json({
      success: true,
      message: 'Interaction response submitted successfully',
      data: {
        interactionId: input.interactionId,
        nextStatus: 'proceeding',
      },
    });
  });
}
```

### 4.2 获取待处理交互

```typescript
// app/api/interaction/pending/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { InteractionManager } from '@/lib/redis/interaction-manager';
import { withErrorHandler } from '@/lib/api/error-handler';

const interactionManager = new InteractionManager();

export async function GET(request: NextRequest) {
  return withErrorHandler(async () => {
    const searchParams = request.nextUrl.searchParams;
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    // 获取所有交互记录
    const interactions = await interactionManager.getInteractions(sessionId);

    // 筛选待处理的交互
    const pendingInteractions = interactions.filter(i => i.status === 'pending');

    return NextResponse.json({
      success: true,
      data: pendingInteractions,
      count: pendingInteractions.length,
    });
  });
}
```

---

## 5. 导出功能API

### 5.1 导出论文

```typescript
// app/api/export/[sessionId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { PaperVersionManager } from '@/lib/redis/paper-version-manager';
import { exportToPDF } from '@/lib/export/pdf-exporter';
import { exportToLaTeX } from '@/lib/export/latex-exporter';
import { exportToMarkdown } from '@/lib/export/markdown-exporter';
import { withErrorHandler } from '@/lib/api/error-handler';

const paperVersionManager = new PaperVersionManager();

interface RouteParams {
  params: {
    sessionId: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    // 获取查询参数
    const searchParams = request.nextUrl.searchParams;
    const format = searchParams.get('format') || 'pdf'; // pdf | latex | markdown
    const version = searchParams.get('version'); // 可选: 指定版本号

    // 获取论文
    const paper = version
      ? await paperVersionManager.getPaperVersion(sessionId, parseInt(version))
      : await paperVersionManager.getLatestPaper(sessionId);

    if (!paper) {
      return NextResponse.json(
        { error: 'Paper not found' },
        { status: 404 }
      );
    }

    // 根据格式导出
    let content: Buffer;
    let contentType: string;
    let filename: string;

    switch (format.toLowerCase()) {
      case 'pdf':
        content = await exportToPDF(paper);
        contentType = 'application/pdf';
        filename = `paper-${sessionId}.pdf`;
        break;

      case 'latex':
        content = Buffer.from(await exportToLaTeX(paper));
        contentType = 'application/x-latex';
        filename = `paper-${sessionId}.tex`;
        break;

      case 'markdown':
        content = Buffer.from(await exportToMarkdown(paper));
        contentType = 'text/markdown';
        filename = `paper-${sessionId}.md`;
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid format. Use pdf, latex, or markdown' },
          { status: 400 }
        );
    }

    // 返回文件
    return new NextResponse(content, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': content.length.toString(),
      },
    });
  });
}
```

### 5.2 批量导出

```typescript
// app/api/export/[sessionId]/batch/route.ts
import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { PaperVersionManager } from '@/lib/redis/paper-version-manager';
import { AgentOutputManager } from '@/lib/redis/agent-output-manager';
import { exportToPDF } from '@/lib/export/pdf-exporter';
import { exportToLaTeX } from '@/lib/export/latex-exporter';
import { exportToMarkdown } from '@/lib/export/markdown-exporter';
import { withErrorHandler } from '@/lib/api/error-handler';

const paperVersionManager = new PaperVersionManager();
const agentOutputManager = new AgentOutputManager();

interface RouteParams {
  params: {
    sessionId: string;
  };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    // 创建ZIP压缩包
    const zip = new JSZip();

    // 获取论文
    const paper = await paperVersionManager.getLatestPaper(sessionId);

    if (!paper) {
      return NextResponse.json(
        { error: 'Paper not found' },
        { status: 404 }
      );
    }

    // 添加论文到ZIP (多种格式)
    const pdfContent = await exportToPDF(paper);
    zip.file('paper.pdf', pdfContent);

    const latexContent = await exportToLaTeX(paper);
    zip.file('paper.tex', latexContent);

    const markdownContent = await exportToMarkdown(paper);
    zip.file('paper.md', markdownContent);

    // 添加所有智能体输出
    const artifacts = zip.folder('artifacts');

    const agentTypes = [
      'requirements_analyzer',
      'literature_retriever',
      'paper_reader',
      'idea_generator',
      'experiment_designer',
      'code_executor',
      'result_analyzer',
    ];

    for (const agentType of agentTypes) {
      const output = await agentOutputManager.getAgentOutput(sessionId, agentType);
      if (output) {
        artifacts?.file(`${agentType}.json`, JSON.stringify(output, null, 2));
      }
    }

    // 添加代码文件
    const codeOutput = await agentOutputManager.getAgentOutput(
      sessionId,
      'code_executor'
    );

    if (codeOutput?.code) {
      zip.file('code/experiment.py', codeOutput.code);
    }

    // 生成ZIP文件
    const zipContent = await zip.generateAsync({ type: 'nodebuffer' });

    return new NextResponse(zipContent, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="research-${sessionId}.zip"`,
        'Content-Length': zipContent.length.toString(),
      },
    });
  });
}
```

---

## 6. 中间件设计

### 6.1 错误处理中间件

```typescript
// lib/api/error-handler.ts
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { APIError } from '@/lib/errors/api-error';

export async function withErrorHandler<T>(
  handler: () => Promise<NextResponse<T>>
): Promise<NextResponse<T> | NextResponse<any>> {
  try {
    return await handler();
  } catch (error) {
    console.error('API Error:', error);

    // Zod验证错误
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          code: 'VALIDATION_ERROR',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        },
        { status: 400 }
      );
    }

    // 自定义API错误
    if (error instanceof APIError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
        },
        { status: error.statusCode }
      );
    }

    // 未知错误
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        message: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
      },
      { status: 500 }
    );
  }
}
```

### 6.2 速率限制中间件

```typescript
// lib/api/rate-limit.ts
import { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { APIError } from '@/lib/errors/api-error';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 每分钟10次请求
  analytics: true,
});

export async function withRateLimit(request: NextRequest): Promise<void> {
  const ip = request.headers.get('x-forwarded-for') ?? 'anonymous';

  const { success, limit, reset, remaining } = await ratelimit.limit(ip);

  if (!success) {
    throw new APIError(
      'Rate limit exceeded',
      'RATE_LIMIT_EXCEEDED',
      429,
      {
        limit,
        reset,
        remaining,
      }
    );
  }
}
```

### 6.3 认证中间件

```typescript
// lib/api/auth.ts
import { NextRequest } from 'next/server';
import { verify } from 'jsonwebtoken';
import { APIError } from '@/lib/errors/api-error';

const JWT_SECRET = process.env.JWT_SECRET!;

export interface AuthContext {
  userId: string;
  email: string;
}

export async function withAuth(
  request: NextRequest
): Promise<AuthContext> {
  const authorization = request.headers.get('authorization');

  if (!authorization) {
    throw new APIError(
      'Missing authorization header',
      'UNAUTHORIZED',
      401
    );
  }

  const token = authorization.replace('Bearer ', '');

  try {
    const payload = verify(token, JWT_SECRET) as AuthContext;
    return payload;
  } catch (error) {
    throw new APIError(
      'Invalid or expired token',
      'UNAUTHORIZED',
      401
    );
  }
}

// 使用示例
export async function GET(request: NextRequest) {
  return withErrorHandler(async () => {
    const auth = await withAuth(request);

    // auth.userId 可用于后续逻辑

    return NextResponse.json({
      success: true,
      userId: auth.userId,
    });
  });
}
```

### 6.4 日志中间件

```typescript
// lib/api/logger.ts
import { NextRequest, NextResponse } from 'next/server';

export async function withLogging<T>(
  handler: () => Promise<NextResponse<T>>,
  metadata?: {
    endpoint: string;
    method: string;
  }
): Promise<NextResponse<T>> {
  const startTime = Date.now();

  console.log(`[API] ${metadata?.method} ${metadata?.endpoint} - Started`);

  const response = await handler();

  const duration = Date.now() - startTime;

  console.log(
    `[API] ${metadata?.method} ${metadata?.endpoint} - Completed in ${duration}ms - Status: ${response.status}`
  );

  return response;
}

// 使用示例
export async function POST(request: NextRequest) {
  return withLogging(
    () =>
      withErrorHandler(async () => {
        // API逻辑...
        return NextResponse.json({ success: true });
      }),
    {
      endpoint: '/api/agent/requirements',
      method: 'POST',
    }
  );
}
```

---

## 7. 错误处理

### 7.1 自定义错误类

```typescript
// lib/errors/api-error.ts
export class APIError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// 预定义的错误
export class ValidationError extends APIError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details);
  }
}

export class NotFoundError extends APIError {
  constructor(resource: string) {
    super(`${resource} not found`, 'NOT_FOUND', 404);
  }
}

export class UnauthorizedError extends APIError {
  constructor(message: string = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class ForbiddenError extends APIError {
  constructor(message: string = 'Forbidden') {
    super(message, 'FORBIDDEN', 403);
  }
}

export class ConflictError extends APIError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
  }
}

export class RateLimitError extends APIError {
  constructor(details?: any) {
    super('Rate limit exceeded', 'RATE_LIMIT_EXCEEDED', 429, details);
  }
}

export class ServiceUnavailableError extends APIError {
  constructor(service: string) {
    super(`${service} is currently unavailable`, 'SERVICE_UNAVAILABLE', 503);
  }
}
```

### 7.2 使用错误类

```typescript
// app/api/session/[sessionId]/route.ts
import { NotFoundError, ValidationError } from '@/lib/errors/api-error';

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    // 验证UUID格式
    if (!isValidUUID(sessionId)) {
      throw new ValidationError('Invalid session ID format');
    }

    const session = await sessionManager.getSession(sessionId);

    if (!session) {
      throw new NotFoundError('Session');
    }

    return NextResponse.json({
      success: true,
      data: session,
    });
  });
}
```

---

## 8. API安全

### 8.1 CORS配置

```typescript
// middleware.ts
import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // 允许的源
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'https://ai-scientist.yourdomain.com',
  ];

  const origin = request.headers.get('origin');

  if (origin && allowedOrigins.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, OPTIONS'
    );
    response.headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With'
    );
  }

  // 处理OPTIONS预检请求
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: response.headers });
  }

  return response;
}

export const config = {
  matcher: '/api/:path*',
};
```

### 8.2 请求签名验证

```typescript
// lib/api/signature.ts
import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { APIError } from '@/lib/errors/api-error';

const API_SECRET = process.env.API_SECRET!;

export function generateSignature(
  timestamp: number,
  body: string
): string {
  const message = `${timestamp}.${body}`;
  return crypto
    .createHmac('sha256', API_SECRET)
    .update(message)
    .digest('hex');
}

export async function verifySignature(
  request: NextRequest
): Promise<void> {
  const signature = request.headers.get('X-Signature');
  const timestamp = request.headers.get('X-Timestamp');

  if (!signature || !timestamp) {
    throw new APIError(
      'Missing signature or timestamp',
      'INVALID_SIGNATURE',
      401
    );
  }

  // 检查时间戳 (防止重放攻击)
  const now = Date.now();
  const requestTime = parseInt(timestamp);

  if (Math.abs(now - requestTime) > 5 * 60 * 1000) {
    // 5分钟
    throw new APIError(
      'Request timestamp too old or in the future',
      'INVALID_TIMESTAMP',
      401
    );
  }

  // 验证签名
  const body = await request.text();
  const expectedSignature = generateSignature(requestTime, body);

  if (signature !== expectedSignature) {
    throw new APIError(
      'Invalid signature',
      'INVALID_SIGNATURE',
      401
    );
  }
}
```

### 8.3 输入净化

```typescript
// lib/api/sanitize.ts
import DOMPurify from 'isomorphic-dompurify';

export function sanitizeHTML(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br'],
    ALLOWED_ATTR: ['href'],
  });
}

export function sanitizeInput<T extends Record<string, any>>(
  input: T
): T {
  const sanitized = { ...input };

  for (const key in sanitized) {
    if (typeof sanitized[key] === 'string') {
      // 移除潜在的SQL注入字符
      sanitized[key] = sanitized[key]
        .replace(/'/g, "''")
        .replace(/;/g, '')
        .replace(/--/g, '')
        .replace(/\/\*/g, '')
        .replace(/\*\//g, '');
    }
  }

  return sanitized;
}
```

---

## 9. 数据验证

### 9.1 Zod Schema复用

```typescript
// lib/validation/schemas.ts
import { z } from 'zod';

// 基础Schema
export const UUIDSchema = z.string().uuid();
export const DateTimeSchema = z.string().datetime();
export const EmailSchema = z.string().email();

// 枚举Schema
export const PaperTypeSchema = z.enum([
  'literature_review',
  'experimental_report',
  'conference_paper',
  'journal_paper',
  'thesis',
]);

export const DomainSchema = z.enum([
  'computer_science',
  'geo_science',
  'biomedical',
  'physics',
  'chemistry',
  'materials_science',
]);

export const SessionStatusSchema = z.enum([
  'pending',
  'analyzing_requirements',
  'retrieving_literature',
  'reading_papers',
  'generating_ideas',
  'designing_experiment',
  'executing_code',
  'analyzing_results',
  'writing_paper',
  'reviewing_paper',
  'completed',
  'failed',
]);

// 复合Schema
export const SessionSchema = z.object({
  sessionId: UUIDSchema,
  userId: UUIDSchema,
  researchTopic: z.string().min(10).max(500),
  paperType: PaperTypeSchema,
  domain: DomainSchema.optional(),
  status: SessionStatusSchema,
  currentAgent: z.string(),
  startTime: z.number(),
  lastUpdate: z.number(),
  completedAt: z.number().optional(),
  completedAgents: z.array(z.string()),
  wordCountTarget: z.number().min(1000).max(50000).optional(),
  deadline: DateTimeSchema.optional(),
});

export const PaperSchema = z.object({
  id: UUIDSchema,
  sessionId: UUIDSchema,
  type: PaperTypeSchema,
  title: z.string().min(1).max(300),
  abstract: z.string().min(50).max(3000),
  keywords: z.array(z.string()).min(3).max(10),
  sections: z.array(
    z.object({
      id: UUIDSchema,
      name: z.string(),
      order: z.number(),
      content: z.string(),
      wordCount: z.number(),
      subsections: z.array(z.any()).optional(),
    })
  ),
  references: z.array(
    z.object({
      id: UUIDSchema,
      authors: z.array(z.string()),
      title: z.string(),
      venue: z.string(),
      year: z.number(),
      doi: z.string().optional(),
      url: z.string().url().optional(),
    })
  ),
  metadata: z.object({
    totalWordCount: z.number(),
    citationCount: z.number(),
    figureCount: z.number(),
    tableCount: z.number(),
    domain: DomainSchema,
  }),
  version: z.number(),
  createdAt: z.number(),
  updatedAt: z.number(),
});
```

### 9.2 运行时验证

```typescript
// lib/validation/validator.ts
import { z, ZodSchema } from 'zod';

export class Validator {
  static validate<T>(schema: ZodSchema<T>, data: unknown): T {
    try {
      return schema.parse(data);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new ValidationError(
          'Validation failed',
          error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message,
          }))
        );
      }
      throw error;
    }
  }

  static validatePartial<T>(schema: ZodSchema<T>, data: unknown): Partial<T> {
    return schema.partial().parse(data);
  }

  static async validateAsync<T>(
    schema: ZodSchema<T>,
    data: unknown
  ): Promise<T> {
    return await schema.parseAsync(data);
  }
}

// 使用示例
export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const body = await request.json();

    // 验证请求体
    const input = Validator.validate(RequirementsAnalysisSchema, body);

    // 业务逻辑...

    return NextResponse.json({ success: true });
  });
}
```

---

## 10. API测试

### 10.1 Jest + Supertest配置

```typescript
// __tests__/api/session.test.ts
import { createMocks } from 'node-mocks-http';
import { POST, GET } from '@/app/api/session/route';

describe('/api/session', () => {
  describe('POST /api/session', () => {
    it('should create a new session', async () => {
      const { req } = createMocks({
        method: 'POST',
        body: {
          userId: '123e4567-e89b-12d3-a456-426614174000',
          researchTopic: '深度学习在图像识别中的应用',
          paperType: 'conference_paper',
          domain: 'computer_science',
        },
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.sessionId).toBeDefined();
      expect(data.data.status).toBe('pending');
    });

    it('should reject invalid paper type', async () => {
      const { req } = createMocks({
        method: 'POST',
        body: {
          userId: '123e4567-e89b-12d3-a456-426614174000',
          researchTopic: '深度学习在图像识别中的应用',
          paperType: 'invalid_type',
        },
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/session', () => {
    it('should get all sessions for a user', async () => {
      const { req } = createMocks({
        method: 'GET',
        query: {
          userId: '123e4567-e89b-12d3-a456-426614174000',
        },
      });

      const response = await GET(req as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
    });
  });
});
```

### 10.2 集成测试

```typescript
// __tests__/integration/workflow.test.ts
describe('Full Workflow Integration', () => {
  it('should complete full research workflow', async () => {
    // 1. 创建会话
    const { req: createReq } = createMocks({
      method: 'POST',
      body: {
        userId: testUserId,
        researchTopic: '基于Transformer的文本分类',
        paperType: 'conference_paper',
        domain: 'computer_science',
      },
    });

    const createResponse = await POST(createReq as any);
    const { sessionId } = (await createResponse.json()).data;

    // 2. 需求分析
    const { req: reqReq } = createMocks({
      method: 'POST',
      body: {
        sessionId,
        researchTopic: '基于Transformer的文本分类',
        paperType: 'conference_paper',
      },
    });

    const reqResponse = await requirementsPost(reqReq as any);
    expect(reqResponse.status).toBe(200);

    // 3. 文献检索
    const { req: litReq } = createMocks({
      method: 'POST',
      body: {
        sessionId,
        researchTopic: '基于Transformer的文本分类',
        domain: 'computer_science',
      },
    });

    const litResponse = await literaturePost(litReq as any);
    expect(litResponse.status).toBe(200);

    // ... 测试其他智能体 ...

    // 最终检查论文
    const { req: getReq } = createMocks({
      method: 'GET',
    });

    const artifactsResponse = await artifactsGet(getReq as any, {
      params: { sessionId },
    });

    const artifacts = (await artifactsResponse.json()).data;

    expect(artifacts.paperVersions).toBeDefined();
    expect(artifacts.paperVersions.length).toBeGreaterThan(0);
  }, 300000); // 5分钟超时
});
```

### 10.3 Mock测试

```typescript
// __tests__/mocks/redis.mock.ts
import { jest } from '@jest/globals';

export const mockRedis = {
  hset: jest.fn(),
  hget: jest.fn(),
  hgetall: jest.fn(),
  lpush: jest.fn(),
  lrange: jest.fn(),
  setex: jest.fn(),
  get: jest.fn(),
  del: jest.fn(),
  expire: jest.fn(),
};

jest.mock('@/lib/redis', () => ({
  redis: mockRedis,
}));

// __tests__/api/agent-requirements.test.ts
import { mockRedis } from '../mocks/redis.mock';

describe('/api/agent/requirements', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should save requirements analysis output to Redis', async () => {
    const { req } = createMocks({
      method: 'POST',
      body: {
        sessionId: testSessionId,
        researchTopic: 'Test Topic',
        paperType: 'conference_paper',
      },
    });

    await POST(req as any);

    expect(mockRedis.hset).toHaveBeenCalledWith(
      expect.stringContaining('requirements_analyzer'),
      expect.objectContaining({
        output: expect.any(String),
        timestamp: expect.any(String),
      })
    );
  });
});
```

---

## 11. API文档生成

### 11.1 OpenAPI规范

```typescript
// lib/api/openapi.ts
export const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'AI Scientist Multi-Agent Assistant API',
    version: '1.0.0',
    description: '多智能体科研助手API文档',
  },
  servers: [
    {
      url: 'http://localhost:3000/api',
      description: '开发环境',
    },
    {
      url: 'https://ai-scientist.yourdomain.com/api',
      description: '生产环境',
    },
  ],
  paths: {
    '/session': {
      post: {
        summary: '创建新会话',
        tags: ['Session'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['userId', 'researchTopic', 'paperType'],
                properties: {
                  userId: {
                    type: 'string',
                    format: 'uuid',
                  },
                  researchTopic: {
                    type: 'string',
                    minLength: 10,
                    maxLength: 500,
                  },
                  paperType: {
                    type: 'string',
                    enum: [
                      'literature_review',
                      'experimental_report',
                      'conference_paper',
                      'journal_paper',
                      'thesis',
                    ],
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: '会话创建成功',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        sessionId: {
                          type: 'string',
                          format: 'uuid',
                        },
                        status: { type: 'string' },
                        createdAt: { type: 'number' },
                      },
                    },
                  },
                },
              },
            },
          },
          '400': {
            description: '请求参数错误',
          },
        },
      },
    },
    // ... 其他端点
  },
  components: {
    schemas: {
      Session: {
        type: 'object',
        properties: {
          sessionId: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          researchTopic: { type: 'string' },
          paperType: { type: 'string' },
          status: { type: 'string' },
          currentAgent: { type: 'string' },
          startTime: { type: 'number' },
          lastUpdate: { type: 'number' },
        },
      },
    },
  },
};
```

### 11.2 Swagger UI集成

```typescript
// app/api/docs/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { openApiSpec } from '@/lib/api/openapi';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

export async function GET(request: NextRequest) {
  return NextResponse.json(openApiSpec);
}

// app/docs/page.tsx
'use client';

import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

export default function ApiDocsPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">API Documentation</h1>
      <SwaggerUI url="/api/docs" />
    </div>
  );
}
```

### 11.3 自动生成文档

```bash
# 安装工具
npm install --save-dev swagger-jsdoc swagger-ui-react

# 从JSDoc注释生成OpenAPI规范
npx swagger-jsdoc -d swaggerDef.js app/api/**/*.ts -o openapi.json
```

```typescript
// 在路由处理器中添加JSDoc注释
/**
 * @swagger
 * /api/session:
 *   post:
 *     summary: 创建新会话
 *     tags: [Session]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - researchTopic
 *               - paperType
 *     responses:
 *       201:
 *         description: 会话创建成功
 */
export async function POST(request: NextRequest) {
  // 实现...
}
```

---

## 12. 性能优化

### 12.1 响应缓存

```typescript
// lib/api/cache.ts
import { unstable_cache } from 'next/cache';

export const getCachedSession = unstable_cache(
  async (sessionId: string) => {
    return await sessionManager.getSession(sessionId);
  },
  ['session'],
  {
    revalidate: 60, // 60秒后重新验证
    tags: ['session'],
  }
);

// 使用示例
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const session = await getCachedSession(params.sessionId);

    return NextResponse.json({
      success: true,
      data: session,
    });
  });
}
```

### 12.2 流式响应

```typescript
// app/api/agent/requirements/stream/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const body = await request.json();

        // 执行智能体,逐步返回结果
        for await (const chunk of requirementsAnalyzerAgent.executeStream(body)) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`)
          );
        }

        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
```

### 12.3 并发请求优化

```typescript
// lib/api/batch.ts
export async function batchGetAgentOutputs(
  sessionId: string,
  agentTypes: string[]
): Promise<Map<string, any>> {
  // 并发获取多个智能体输出
  const outputs = await Promise.all(
    agentTypes.map(async (agentType) => {
      const output = await agentOutputManager.getAgentOutput(
        sessionId,
        agentType
      );
      return { agentType, output };
    })
  );

  return new Map(outputs.map(({ agentType, output }) => [agentType, output]));
}

// 使用示例
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return withErrorHandler(async () => {
    const { sessionId } = params;

    const outputs = await batchGetAgentOutputs(sessionId, [
      'requirements_analyzer',
      'literature_retriever',
      'paper_reader',
    ]);

    return NextResponse.json({
      success: true,
      data: Object.fromEntries(outputs),
    });
  });
}
```

### 12.4 分页查询

```typescript
// app/api/session/route.ts
const GetSessionsSchema = z.object({
  userId: z.string().uuid(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['createdAt', 'updatedAt', 'status']).default('updatedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export async function GET(request: NextRequest) {
  return withErrorHandler(async () => {
    const searchParams = request.nextUrl.searchParams;

    const params = GetSessionsSchema.parse({
      userId: searchParams.get('userId'),
      page: parseInt(searchParams.get('page') || '1'),
      pageSize: parseInt(searchParams.get('pageSize') || '20'),
      sortBy: searchParams.get('sortBy'),
      order: searchParams.get('order'),
    });

    const { sessions, total } = await sessionManager.getUserSessionsPaginated(
      params.userId,
      {
        page: params.page,
        pageSize: params.pageSize,
        sortBy: params.sortBy,
        order: params.order,
      }
    );

    return NextResponse.json({
      success: true,
      data: sessions,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    });
  });
}
```

---

## 总结

本文档提供了完整的后端API开发指南,涵盖:

1. ✅ **Next.js 14 API Routes**: 基于文件系统的路由,Route Handler模式
2. ✅ **智能体API**: 9个智能体的完整API实现
3. ✅ **会话管理**: 创建、获取、更新、删除会话,状态查询,产物查询
4. ✅ **人机交互**: 提交响应,获取待处理交互
5. ✅ **导出功能**: PDF, LaTeX, Markdown导出,批量导出
6. ✅ **中间件**: 错误处理,速率限制,认证,日志
7. ✅ **错误处理**: 自定义错误类,统一错误响应
8. ✅ **API安全**: CORS, 请求签名, 输入净化
9. ✅ **数据验证**: Zod Schema, 运行时验证
10. ✅ **API测试**: Jest + Supertest, 集成测试, Mock测试
11. ✅ **API文档**: OpenAPI规范, Swagger UI
12. ✅ **性能优化**: 响应缓存, 流式响应, 并发优化, 分页查询

**核心特性**:

- 🚀 **类型安全**: TypeScript + Zod全链路类型验证
- 🛡️ **安全可靠**: 速率限制、认证、CORS、请求签名
- ⚡ **高性能**: 缓存、并发、流式响应
- 📝 **完善文档**: OpenAPI + Swagger UI自动生成
- 🧪 **可测试**: Jest + Supertest完整测试覆盖
- 🔧 **易维护**: 中间件模式、错误处理统一

**下一步**:
- 📖 阅读 [05-LangGraph工作流开发.md](./05-LangGraph工作流开发.md) 了解多智能体编排
- 📖 阅读 [06-智能体开发文档-Part1.md](./06-智能体开发文档-Part1.md) 开始智能体实现

---

**文档版本**: v1.0.0
**最后更新**: 2025-12-27
**维护者**: AI科学家助手开发团队
