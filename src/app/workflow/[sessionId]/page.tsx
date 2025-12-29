'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ResearchWorkflowState } from '@/types/workflow-state';
import { STEP_CONFIGS, getStepOrder, getStepsToRerun } from '@/lib/langgraph/step-dependencies';
import { AgentType } from '@/types/session';

export default function WorkflowPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [state, setState] = useState<ResearchWorkflowState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 新增：步骤详情模态框状态
  const [selectedStep, setSelectedStep] = useState<AgentType | null>(null);
  const [showStepDetail, setShowStepDetail] = useState(false);
  const [rerunning, setRerunning] = useState(false);

  // Polling interval
  useEffect(() => {
    const fetchState = async () => {
      try {
        const response = await fetch(`/api/workflow/${sessionId}/status`);
        if (!response.ok) {
          throw new Error('Failed to fetch workflow state');
        }
        const data = await response.json();
        setState(data.data);
        setLoading(false);
      } catch (err) {
        setError((err as Error).message);
        setLoading(false);
      }
    };

    fetchState();

    // Poll every 2 seconds if workflow is not completed
    const interval = setInterval(() => {
      // 只要未完成就继续轮询（无论是否等待人类输入）
      if (!state || !state.completedAt) {
        fetchState();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [sessionId, state]);

  // Handle human interaction
  const handleInteraction = async (response: any) => {
    console.log('[handleInteraction] Submitting response:', response);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/workflow/${sessionId}/interact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ response }),
      });

      console.log('[handleInteraction] Response status:', res.status);

      if (!res.ok) {
        const errorData = await res.json();
        console.error('[handleInteraction] Error response:', errorData);

        // 构建详细的错误信息
        let errorMessage = '提交失败';
        if (errorData.error) {
          errorMessage += `: ${errorData.error}`;
        }
        if (errorData.code) {
          errorMessage += ` (错误代码: ${errorData.code})`;
        }
        if (errorData.details && typeof errorData.details === 'string') {
          errorMessage += `\n详细信息: ${errorData.details}`;
        }

        alert(errorMessage);
        setSubmitting(false);
        return;
      }

      const result = await res.json();
      console.log('[handleInteraction] Success:', result);

      // 检查是否成功
      if (!result.success) {
        console.error('[handleInteraction] Workflow returned error:', result.error);
        alert(`执行失败: ${result.error || '未知错误'}`);
        setSubmitting(false);
        return;
      }

      // 显示成功提示并重新获取状态
      console.log('[handleInteraction] New step:', result.data.currentStep);

      // 立即重新获取状态
      try {
        const stateRes = await fetch(`/api/workflow/${sessionId}/status`);
        if (stateRes.ok) {
          const stateData = await stateRes.json();
          console.log('[handleInteraction] New state loaded:', stateData.data);
          setState(stateData.data);
        } else {
          console.error('[handleInteraction] Failed to fetch new state');
        }
      } catch (stateError) {
        console.error('[handleInteraction] Error fetching new state:', stateError);
      }

      setSubmitting(false);
    } catch (err) {
      console.error('[handleInteraction] Network/Parse Error:', err);
      const error = err as Error;
      alert(`网络错误: ${error.message}\n\n请检查:\n1. 服务器是否运行\n2. 网络连接是否正常\n3. 浏览器控制台是否有详细错误信息`);
      setSubmitting(false);
    }
  };

  // 处理重新执行步骤
  const handleRerunStep = async (stepId: AgentType) => {
    if (!confirm(`确定要从"${STEP_CONFIGS[stepId].name}"步骤重新执行吗？\n\n这将影响以下后续步骤：\n${getStepsToRerun(stepId).map(s => `- ${STEP_CONFIGS[s].name}`).join('\n')}`)) {
      return;
    }

    setRerunning(true);
    setShowStepDetail(false);

    try {
      const response = await fetch(`/api/workflow/${sessionId}/rerun`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fromStep: stepId,
          reason: 'User requested rerun',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to rerun step');
      }

      const result = await response.json();
      console.log('[Rerun] Success:', result);

      // 重新获取状态
      const stateRes = await fetch(`/api/workflow/${sessionId}/status`);
      const stateData = await stateRes.json();
      setState(stateData.data);

      alert(`重新执行成功！\n\n已从 "${STEP_CONFIGS[stepId].name}" 步骤开始重新执行工作流。`);
    } catch (err) {
      console.error('[Rerun] Error:', err);
      alert(`重新执行失败: ${(err as Error).message}`);
    } finally {
      setRerunning(false);
    }
  };

  // 打开步骤详情
  const handleStepClick = (stepId: AgentType) => {
    setSelectedStep(stepId);
    setShowStepDetail(true);
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !state) {
    return <ErrorScreen error={error || 'Unknown error'} />;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/')}
            className="text-blue-600 hover:text-blue-700 mb-4"
          >
            ← 返回首页
          </button>
          <div className="flex items-start">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900">
                工作流执行状态
              </h1>
              <p className="text-gray-600 mt-2">会话ID: {sessionId}</p>
            </div>
          </div>
        </div>

        {/* Progress Overview */}
        <ProgressCard state={state} />

        {/* Current Step */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">当前进度</h2>
          <CurrentStepCard
            state={state}
            onInteraction={handleInteraction}
            submitting={submitting}
          />
        </div>

        {/* Completed Steps */}
        {state.completedSteps.length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              工作流步骤 (点击查看详情)
            </h2>
            <InteractiveStepsCard
              state={state}
              onStepClick={handleStepClick}
              onRerunStep={handleRerunStep}
              rerunning={rerunning}
            />
          </div>
        )}

        {/* 步骤详情模态框 */}
        {showStepDetail && selectedStep && (
          <StepDetailModal
            stepId={selectedStep}
            state={state}
            onClose={() => setShowStepDetail(false)}
            onRerun={() => handleRerunStep(selectedStep)}
            rerunning={rerunning}
          />
        )}
      </div>
    </main>
  );
}

// Loading Screen
function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">加载工作流状态...</p>
      </div>
    </div>
  );
}

// Error Screen
function ErrorScreen({ error }: { error: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">执行出错了</h2>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800 text-left whitespace-pre-wrap font-mono text-sm">
              {error}
            </p>
          </div>
          <div className="space-y-2 text-sm text-gray-600 text-left">
            <p className="font-semibold">可能的原因：</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Redis服务未启动或连接失败</li>
              <li>DeepSeek API密钥未配置或无效</li>
              <li>工作流执行超时</li>
              <li>AI服务返回了错误的数据格式</li>
            </ul>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            刷新页面
          </button>
        </div>
      </div>
    </div>
  );
}

// Progress Card
function ProgressCard({ state }: { state: ResearchWorkflowState }) {
  const totalSteps = 10; // 前端展示10个主要步骤（第11步论文修订为可选步骤，不计入常规进度）
  const completedCount = state.completedSteps.length;
  const progress = Math.round((completedCount / totalSteps) * 100);

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">整体进度</h3>
        <span className="text-2xl font-bold text-blue-600">{progress}%</span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-4 mb-4">
        <div
          className="bg-blue-600 h-4 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div>
          <p className="text-gray-500">已完成</p>
          <p className="text-xl font-bold">{completedCount}/{totalSteps}</p>
        </div>
        <div>
          <p className="text-gray-500">状态</p>
          <p className="text-xl font-bold">
            {state.waitingForHuman ? (
              <span className="text-yellow-600">等待输入</span>
            ) : state.error ? (
              <span className="text-red-600">错误</span>
            ) : state.completedAt ? (
              <span className="text-green-600">已完成</span>
            ) : (
              <span className="text-blue-600">执行中</span>
            )}
          </p>
        </div>
        <div>
          <p className="text-gray-500">耗时</p>
          <p className="text-xl font-bold">
            {formatDuration(
              state.completedAt
                ? state.completedAt - state.startTime
                : Date.now() - state.startTime
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * 清理文本中的markdown符号，转换为纯文本
 */
function cleanMarkdown(text: string): string {
  if (!text) return '';

  return text
    // 去除标题标记
    .replace(/^#{1,6}\s+/gm, '')
    // 去除加粗标记
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    // 去除斜体标记
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/_(.+?)_/g, '$1')
    // 去除删除线
    .replace(/~~(.+?)~~/g, '$1')
    // 去除行首的列表标记
    .replace(/^[\s]*[-*+]\s+/gm, '• ')
    .replace(/^[\s]*\d+\.\s+/gm, '')
    // 去除代码块
    .replace(/```[\s\S]*?```/g, (match) => {
      const code = match.replace(/```\w*\n?/g, '').replace(/```/g, '');
      return `[代码块: ${code.substring(0, 50)}${code.length > 50 ? '...' : ''}]`;
    })
    // 去除行内代码
    .replace(/`([^`]+)`/g, '$1')
    // 去除链接但保留文本
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // 清理多余的空行
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 格式化章节内容
 */
function formatContent(content: string): string {
  const cleaned = cleanMarkdown(content);
  // 将段落分割并保持换行
  return cleaned.split('\n\n').map(p => p.trim()).filter(p => p).join('\n\n');
}

// Current Step Card
function CurrentStepCard({
  state,
  onInteraction,
  submitting,
}: {
  state: ResearchWorkflowState;
  onInteraction: (response: any) => void;
  submitting: boolean;
}) {
  const [showFullPaper, setShowFullPaper] = useState(false);
  const finalPaper = state.finalPaper || state.paperDraft;

  if (state.waitingForHuman && state.interactionType) {
    return (
      <InteractionCard
        type={state.interactionType}
        data={state}
        onSubmit={onInteraction}
        submitting={submitting}
      />
    );
  }

  if (state.error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-red-900 mb-2">❌ 执行错误</h3>
        <p className="text-red-700">{state.error}</p>
      </div>
    );
  }

  if (state.completedAt) {
    return (
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center text-white text-2xl">
              ✅
            </div>
            <div>
              <h3 className="text-xl font-bold text-green-900">工作流已完成</h3>
              <p className="text-green-700">所有步骤已成功执行</p>
            </div>
          </div>

          <div className="flex gap-3">
            {/* 查看论文按钮 */}
            {finalPaper && (
              <button
                onClick={() => setShowFullPaper(!showFullPaper)}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 font-semibold shadow-md transition-all duration-200 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                {showFullPaper ? '收起论文' : '查看论文'}
              </button>
            )}

            {/* 导出按钮 */}
            <button
              onClick={async () => {
                try {
                  const response = await fetch(`/api/export/word/${state.sessionId}`);
                  if (!response.ok) {
                    throw new Error('导出失败');
                  }
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${finalPaper?.title || '论文'}.docx`;
                  document.body.appendChild(a);
                  a.click();
                  window.URL.revokeObjectURL(url);
                  document.body.removeChild(a);
                } catch (error) {
                  alert('导出失败: ' + (error as Error).message);
                }
              }}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold shadow-md transition-all duration-200 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              导出Word
            </button>
          </div>
        </div>

        {/* 显示最终论文信息 */}
        {finalPaper && (
          <div className="mt-4 bg-white rounded-lg border border-green-200 overflow-hidden">
            <div className="p-4 border-b border-green-100">
              <h4 className="font-semibold text-gray-900 mb-2">📄 最终论文</h4>
              <p className="text-gray-700 font-medium text-lg">{finalPaper.title}</p>
              <p className="text-sm text-gray-600 mt-2">
                <span className="inline-flex items-center gap-1 mr-4">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  字数: {calculatePaperWordCount(finalPaper).toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1 mr-4">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                  </svg>
                  引用: {finalPaper.metadata?.citationCount}
                </span>
                <span className="inline-flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  章节: {finalPaper.sections?.length}
                </span>
              </p>
            </div>

            {/* 完整论文内容（可展开/收起） */}
            {showFullPaper && (
              <div className="p-6 bg-gray-50 max-h-[600px] overflow-y-auto">
                {/* 摘要 */}
                {finalPaper.abstract && (
                  <div className="mb-6">
                    <h5 className="text-lg font-bold text-gray-900 mb-3">摘要</h5>
                    <p className="text-gray-700 leading-loose text-justify bg-white p-4 rounded-lg border">
                      {cleanMarkdown(finalPaper.abstract)}
                    </p>
                  </div>
                )}

                {/* 关键词 */}
                {finalPaper.keywords && finalPaper.keywords.length > 0 && (
                  <div className="mb-6">
                    <h5 className="text-lg font-bold text-gray-900 mb-3">关键词</h5>
                    <div className="flex flex-wrap gap-2">
                      {finalPaper.keywords.map((keyword: string, idx: number) => (
                        <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* 章节内容 */}
                {finalPaper.sections && finalPaper.sections.length > 0 && (
                  <div className="space-y-6">
                    {finalPaper.sections.map((section: any, idx: number) => (
                      <div key={section.sectionId || idx} className="bg-white rounded-lg border p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-4 border-b pb-3">
                          <h6 className="text-xl font-bold text-gray-900">
                            {section.order}. {section.name}
                          </h6>
                          {section.wordCount && (
                            <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                              {section.wordCount} 字
                            </span>
                          )}
                        </div>
                        <div className="text-gray-700 leading-loose text-justify">
                          {formatContent(section.content).split('\n\n').map((paragraph: string, pIdx: number) => (
                            <p key={pIdx} className="mb-4 last:mb-0">
                              {paragraph}
                            </p>
                          ))}
                        </div>

                        {/* 如果是实验或结果章节，显示图表占位符 */}
                        {(section.name.includes('实验') || section.name.includes('结果') || section.name.includes('Experiment') || section.name.includes('Result')) &&
                          state.executionResults?.plots && state.executionResults.plots.length > 0 && (
                          <div className="mt-6 pt-6 border-t">
                            <div className="text-lg font-semibold text-gray-900 mb-4">📊 实验图表</div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {state.executionResults.plots.map((plot: any, plotIdx: number) => (
                                <div key={plotIdx} className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                                  <div className="flex items-center gap-2 mb-2">
                                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                    </svg>
                                    <span className="font-semibold text-gray-900">{plot.name}</span>
                                  </div>
                                  <p className="text-sm text-gray-600 mb-3">{plot.description}</p>
                                  <div className="bg-white rounded border-2 border-dashed border-blue-300 h-40 flex items-center justify-center">
                                    <div className="text-center text-gray-400">
                                      <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                      </svg>
                                      <p className="text-xs">图表预览</p>
                                      <p className="text-xs mt-1">{plot.path}</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 实验图表展示 */}
                {(finalPaper.figures && finalPaper.figures.length > 0 || state.executionResults?.plots?.length > 0) && (
                  <div className="mt-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
                    <h5 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      实验图表
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {(finalPaper.figures || state.executionResults?.plots || []).map((figure: any, idx: number) => (
                        <div key={figure.figureId || idx} className="bg-white rounded-lg shadow-md overflow-hidden">
                          <div className="p-4 border-b">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-gray-900">图表 {figure.order || idx + 1}</span>
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                {figure.caption || figure.name}
                              </span>
                            </div>
                          </div>
                          <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6">
                            {/* 使用占位图服务显示模拟图表 */}
                            <div className="aspect-video bg-white rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                              <img
                                src={`https://placehold.co/600x400/e0e7ff/4f46e5?text=图表${figure.order || idx + 1}&font=roboto`}
                                alt={figure.caption || figure.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // 如果图片加载失败，显示占位符
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.parentElement!.innerHTML = `
                                    <div class="text-center text-gray-400">
                                      <svg class="w-16 h-16 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                      </svg>
                                      <p class="text-sm">图表 ${figure.order || idx + 1}</p>
                                      <p class="text-xs mt-1">${figure.caption || figure.name}</p>
                                    </div>
                                  `;
                                }}
                              />
                            </div>
                          </div>
                          <div className="p-4 bg-white">
                            <p className="text-sm text-gray-600">
                              <span className="font-semibold text-gray-900">说明：</span>
                              {figure.description || '暂无说明'}
                            </p>
                            {(figure.path || figure.path) && (
                              <p className="text-xs text-gray-400 mt-2">
                                文件路径: {figure.path || figure.path}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 参考文献 */}
                {finalPaper.references && finalPaper.references.length > 0 && (
                  <div className="mt-6">
                    <h5 className="text-lg font-bold text-gray-900 mb-3">参考文献</h5>
                    <div className="space-y-2">
                      {finalPaper.references.map((ref: any, idx: number) => (
                        <div key={ref.refId || idx} className="text-sm text-gray-700 bg-white p-3 rounded border">
                          [{idx + 1}] {ref.authors?.join(', ')}. {ref.title}. In: {ref.venue}, {ref.year}.
                          {ref.doi && <span className="ml-2">DOI: {ref.doi}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-blue-900 mb-2">
        🔄 正在执行: {state.currentStep}
      </h3>
      <div className="flex items-center text-blue-700">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-700 mr-2"></div>
        <span>正在处理中...</span>
      </div>
    </div>
  );
}

// Interaction Card
function InteractionCard({
  type,
  data,
  onSubmit,
  submitting,
}: {
  type: string;
  data: ResearchWorkflowState;
  onSubmit: (response: any) => void;
  submitting: boolean;
}) {
  const [response, setResponse] = useState<any>(null);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);

  // 根据不同的交互类型显示不同的UI
  if (type === 'select_idea' && data.ideas) {
    // 确保 ideas 是数组
    const ideasArray = Array.isArray(data.ideas) ? data.ideas : [];

    if (ideasArray.length === 0) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-yellow-900 mb-4">
            💡 暂无可用的研究Idea
          </h3>
          <p className="text-gray-700">正在生成研究Idea，请稍候...</p>
        </div>
      );
    }

    const handleSelectIdea = (ideaId: string) => {
      console.log('[InteractionCard] Selecting idea:', ideaId);
      setSelectedIdeaId(ideaId);
      setResponse({ selectedIdeaId: ideaId });
    };

    const handleSubmit = () => {
      console.log('[InteractionCard] Submitting selection:', response);
      if (response) {
        onSubmit(response);
      }
    };

    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-yellow-900 mb-4">
          💡 请选择一个研究Idea
        </h3>
        <div className="space-y-4">
          {ideasArray.map((idea) => {
            const isSelected = selectedIdeaId === idea.ideaId;
            return (
              <div
                key={idea.ideaId}
                className={`bg-white p-4 rounded border-2 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
                onClick={() => handleSelectIdea(idea.ideaId)}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                      }`}
                    >
                      {isSelected && (
                        <svg
                          className="w-3 h-3 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold">{idea.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{idea.description}</p>
                    <div className="flex gap-4 mt-2 text-sm">
                      <span className="text-blue-600">
                        新颖性: {(idea.noveltyScore * 100).toFixed(0)}%
                      </span>
                      <span className="text-green-600">
                        可行性: {(idea.feasibilityScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {response && (
          <button
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? '提交中...' : '确认选择'}
          </button>
        )}
      </div>
    );
  }

  // 实验方案审核
  if (type === 'review_experiment' && data.experimentPlan) {
    const plan = data.experimentPlan;

    // 检查必需字段是否存在
    if (!plan.researchHypothesis && !plan.methodology) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-red-900 mb-4">实验方案数据不完整</h3>
          <p className="text-red-700 mb-4">实验方案缺少必要的数据字段。这可能是因为：</p>
          <ul className="list-disc list-inside text-red-700 space-y-2">
            <li>AI 模型返回的数据格式不正确</li>
            <li>网络连接中断导致数据不完整</li>
            <li>JSON 解析失败</li>
          </ul>
          <div className="mt-6 flex gap-4">
            <button
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
              onClick={() => onSubmit({ approved: false })}
              disabled={submitting}
            >
              返回并重新设计实验
            </button>
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-red-600">查看原始数据</summary>
            <pre className="mt-2 p-4 bg-red-100 rounded text-xs overflow-auto max-h-64">
              {JSON.stringify(plan, null, 2)}
            </pre>
          </details>
        </div>
      );
    }

    return (
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-amber-500 rounded-xl flex items-center justify-center text-white text-2xl">
            📋
          </div>
          <div>
            <h3 className="text-xl font-bold text-amber-900">实验方案审核</h3>
            <p className="text-sm text-amber-700">请仔细审查以下实验设计，批准后系统将开始执行</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-amber-100 overflow-hidden">
          {/* 研究假设 - 高亮显示 */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 border-b border-amber-100">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white flex-shrink-0 mt-0.5">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-blue-900 mb-2">研究假设</h4>
                <p className="text-gray-800 leading-relaxed">{plan.researchHypothesis || '暂无'}</p>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* 方法论 */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-indigo-500 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <h4 className="font-bold text-gray-900">方法论</h4>
              </div>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap pl-8">{plan.methodology || '暂无'}</p>
            </div>

            {/* 数据集 */}
            {plan.datasets && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-gray-900">数据集</h4>
                </div>
                <div className="pl-8 space-y-2">
                  {Array.isArray(plan.datasets) ? (
                    plan.datasets.map((dataset: any, idx: number) => (
                      <div key={idx} className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="font-semibold text-green-900">{dataset.name}</div>
                        <div className="text-sm text-gray-600 mt-1">
                          <span className="font-medium">来源:</span> {dataset.source} |{' '}
                          <span className="font-medium">规模:</span> {dataset.size?.toLocaleString()} 样本
                        </div>
                        {dataset.preprocessing && dataset.preprocessing.length > 0 && (
                          <div className="mt-2">
                            <span className="text-xs font-medium text-gray-500">预处理步骤:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {dataset.preprocessing.map((step: string, stepIdx: number) => (
                                <span key={stepIdx} className="text-xs bg-white border border-green-300 px-2 py-1 rounded">
                                  {step}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-700">{plan.datasets}</p>
                  )}
                </div>
              </div>
            )}

            {/* 模型配置 */}
            {plan.model && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-purple-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-gray-900">模型配置</h4>
                </div>
                <div className="pl-8 bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <span className="text-xs font-medium text-purple-700">架构:</span>
                      <p className="text-sm text-gray-800 font-medium">{plan.model.architecture}</p>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-purple-700">训练策略:</span>
                      <p className="text-sm text-gray-800 font-medium">{plan.model.trainingStrategy}</p>
                    </div>
                  </div>
                  {plan.model.hyperparameters && Object.keys(plan.model.hyperparameters).length > 0 && (
                    <div className="mt-3">
                      <span className="text-xs font-medium text-purple-700">超参数:</span>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                        {Object.entries(plan.model.hyperparameters).map(([key, value]) => (
                          <div key={key} className="bg-white border border-purple-200 rounded px-2 py-1 text-xs">
                            <span className="font-medium text-purple-700">{key}:</span> {String(value)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 评估指标 */}
            {plan.evaluationMetrics && ensureArray(plan.evaluationMetrics).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-orange-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-gray-900">评估指标</h4>
                </div>
                <div className="pl-8">
                  <div className="flex flex-wrap gap-2">
                    {ensureArray(plan.evaluationMetrics).map((metric: string, idx: number) => (
                      <span key={idx} className="px-3 py-1.5 bg-orange-100 border border-orange-300 rounded-lg text-sm font-medium text-orange-800">
                        {metric}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 基线方法 */}
            {plan.baseline && ensureArray(plan.baseline).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-teal-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-gray-900">基线方法</h4>
                </div>
                <div className="pl-8 flex flex-wrap gap-2">
                  {ensureArray(plan.baseline).map((baseline: string, idx: number) => (
                    <span key={idx} className="px-3 py-1.5 bg-teal-100 border border-teal-300 rounded-lg text-sm font-medium text-teal-800">
                      {baseline}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 代码大纲 */}
            {plan.codeOutline && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-gray-700 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-gray-900">代码大纲</h4>
                </div>
                <div className="pl-8">
                  <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 text-sm overflow-x-auto font-mono">
                    {plan.codeOutline || '暂无'}
                  </pre>
                </div>
              </div>
            )}

            {/* 预期结果 */}
            {plan.expectedResults && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 bg-blue-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-blue-900">预期结果</h4>
                </div>
                <p className="text-gray-800 leading-relaxed pl-8">{plan.expectedResults || '暂无'}</p>
              </div>
            )}

            {/* 潜在挑战 */}
            {plan.potentialChallenges && ensureArray(plan.potentialChallenges).length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 bg-red-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-red-900">潜在挑战</h4>
                </div>
                <ul className="text-gray-800 leading-relaxed pl-8 list-disc list-inside">
                  {ensureArray(plan.potentialChallenges).map((challenge: string, idx: number) => (
                    <li key={idx}>{challenge}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 时间线 */}
            {plan.timeline && ensureArray(plan.timeline).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-cyan-500 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-gray-900">时间线</h4>
                </div>
                <div className="pl-8 space-y-2">
                  {ensureArray(plan.timeline).map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-3 bg-cyan-50 border border-cyan-200 rounded-lg p-3">
                      <div className="flex-shrink-0 w-24 text-center">
                        <span className="text-xs font-bold bg-cyan-600 text-white px-2 py-1 rounded">
                          {item.duration}h
                        </span>
                      </div>
                      <div className="flex-1">
                        <span className="text-sm font-medium text-gray-800">{item.phase}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-4 mt-6">
          <button
            className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed font-semibold shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            onClick={() => onSubmit({ approved: true })}
            disabled={submitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {submitting ? '提交中...' : '批准并开始执行'}
          </button>
          <button
            className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed font-semibold shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            onClick={() => onSubmit({ approved: false })}
            disabled={submitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            {submitting ? '提交中...' : '拒绝方案'}
          </button>
        </div>
      </div>
    );
  }

  // 论文审核
  if (type === 'review_paper' && data.paperDraft) {
    const paper = data.paperDraft;

    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-yellow-900 mb-4">
          📄 请审核论文草稿
        </h3>

        <div className="bg-white p-6 rounded-lg max-h-96 overflow-y-auto">
          <h4 className="font-bold text-xl mb-2">{paper.title}</h4>
          {paper.abstract && (
            <div className="mb-4">
              <h5 className="font-semibold mb-1">摘要</h5>
              <p className="text-sm text-gray-700">{paper.abstract}</p>
            </div>
          )}

          {paper.sections && paper.sections.length > 0 && (
            <div>
              <h5 className="font-semibold mb-2">章节目录</h5>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                {paper.sections.map((section: any, idx: number) => (
                  <li key={idx}>
                    {section.name} ({section.wordCount || 0} 字)
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-4">
          <button
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={() => onSubmit({ approved: true })}
            disabled={submitting}
          >
            {submitting ? '提交中...' : '✓ 批准论文'}
          </button>
          <button
            className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={() => onSubmit({ approved: false, needsRevision: true })}
            disabled={submitting}
          >
            {submitting ? '提交中...' : '✗ 需要修改'}
          </button>
        </div>
      </div>
    );
  }

  // 【新增】大纲审核
  if (type === 'approve_outline' && data.outline) {
    const outline = data.outline;

    return (
      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center text-white text-2xl">
            📝
          </div>
          <div>
            <h3 className="text-xl font-bold text-purple-900">论文大纲审核</h3>
            <p className="text-sm text-purple-700">请仔细审阅论文大纲，确认后系统将基于此大纲撰写论文</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-purple-100 p-6 space-y-4">
          {/* 标题 */}
          <div className="bg-gradient-to-r from-purple-100 to-indigo-100 p-4 rounded-lg">
            <h4 className="text-2xl font-bold text-purple-900">{outline.title}</h4>
          </div>

          {/* 摘要 */}
          <div>
            <h5 className="font-semibold text-gray-900 mb-2">摘要</h5>
            <p className="text-gray-700 bg-gray-50 p-3 rounded">{outline.abstract}</p>
          </div>

          {/* 关键词 */}
          <div>
            <h5 className="font-semibold text-gray-900 mb-2">关键词</h5>
            <div className="flex flex-wrap gap-2">
              {outline.keywords?.map((kw: string, idx: number) => (
                <span key={idx} className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                  {kw}
                </span>
              ))}
            </div>
          </div>

          {/* 章节结构 */}
          <div>
            <h5 className="font-semibold text-gray-900 mb-3">章节结构</h5>
            <div className="space-y-2">
              {outline.sections?.map((section: any, idx: number) => (
                <div key={idx} className="bg-white border-2 border-purple-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-purple-900">{section.order}. {section.name}</span>
                    <span className="text-sm text-gray-500">{section.estimatedWords} 字</span>
                  </div>
                  <p className="text-sm text-gray-700">{section.description}</p>
                  {section.subsections && section.subsections.length > 0 && (
                    <div className="mt-2 ml-4 space-y-1">
                      {section.subsections.map((sub: any, sidx: number) => (
                        <div key={sidx} className="text-sm text-gray-600">↳ {sub.name}: {sub.description}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-4 mt-6">
          <button
            className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 disabled:from-gray-400 disabled:to-gray-500 font-semibold shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            onClick={() => onSubmit({ approved: true })}
            disabled={submitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {submitting ? '处理中...' : '确认大纲并撰写论文'}
          </button>
          <button
            className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-lg hover:from-orange-700 hover:to-orange-800 disabled:from-gray-400 disabled:to-gray-500 font-semibold shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            onClick={() => onSubmit({ approved: false })}
            disabled={submitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {submitting ? '处理中...' : '拒绝并重新生成'}
          </button>
        </div>
      </div>
    );
  }

  // 【新增】接受评审意见
  if (type === 'accept_review' && data.reviewResults) {
    const review = data.reviewResults;

    return (
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center text-white text-2xl">
            🔍
          </div>
          <div>
            <h3 className="text-xl font-bold text-blue-900">论文评审结果</h3>
            <p className="text-sm text-blue-700">评审已完成，请查看意见并决定是否修改论文</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-6 space-y-4">
          {/* 总体评分 */}
          <div className="bg-gradient-to-r from-blue-100 to-cyan-100 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-blue-900">总体评分</span>
              <span className="text-3xl font-bold text-blue-600">{review.overallScore}/100</span>
            </div>
            <div className="mt-2">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                review.passed
                  ? 'bg-green-500 text-white'
                  : 'bg-orange-500 text-white'
              }`}>
                {review.recommendation === 'accept' && '接受'}
                {review.recommendation === 'minor_revision' && '小修'}
                {review.recommendation === 'major_revision' && '大修'}
                {review.recommendation === 'reject' && '拒稿'}
              </span>
            </div>
          </div>

          {/* 优点 */}
          {review.strengths && review.strengths.length > 0 && (
            <div>
              <h5 className="font-semibold text-green-900 mb-2">✅ 优点</h5>
              <ul className="list-disc list-inside space-y-1">
                {review.strengths.map((item: string, idx: number) => (
                  <li key={idx} className="text-green-700">{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 需要改进 */}
          {review.weaknesses && review.weaknesses.length > 0 && (
            <div>
              <h5 className="font-semibold text-orange-900 mb-2">⚠️ 需要改进的地方</h5>
              <ul className="list-disc list-inside space-y-1">
                {review.weaknesses.map((item: string, idx: number) => (
                  <li key={idx} className="text-orange-700">{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 修改建议 */}
          {review.suggestions && review.suggestions.length > 0 && (
            <div>
              <h5 className="font-semibold text-blue-900 mb-3">💡 修改建议</h5>
              <div className="space-y-3">
                {review.suggestions.map((suggestion: any, idx: number) => (
                  <div key={idx} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-600 text-white">
                        {suggestion.section}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        suggestion.priority === 'high'
                          ? 'bg-red-500 text-white'
                          : suggestion.priority === 'medium'
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-500 text-white'
                      }`}>
                        {suggestion.priority === 'high' && '高优先级'}
                        {suggestion.priority === 'medium' && '中优先级'}
                        {suggestion.priority === 'low' && '低优先级'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-800">{suggestion.suggestion}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-6">
          <button
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            onClick={() => onSubmit({ accepted: true })}
            disabled={submitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {submitting ? '处理中...' : '接受意见并修改论文'}
          </button>
          <button
            className="flex-1 px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 font-semibold shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            onClick={() => onSubmit({ accepted: false })}
            disabled={submitting}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            {submitting ? '处理中...' : '保持原论文'}
          </button>
        </div>
      </div>
    );
  }

  // 其他交互类型的通用处理
  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-yellow-900 mb-4">
        ⏸️ 等待您的输入
      </h3>
      <p className="text-gray-700">交互类型: {type}</p>
      <button
        className="mt-4 px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        onClick={() => onSubmit({ approved: true })}
        disabled={submitting}
      >
        {submitting ? '提交中...' : '继续'}
      </button>
    </div>
  );
}

// Completed Steps Card
// 交互式步骤卡片组件
function InteractiveStepsCard({
  state,
  onStepClick,
  onRerunStep,
  rerunning,
}: {
  state: ResearchWorkflowState;
  onStepClick: (stepId: AgentType) => void;
  onRerunStep: (stepId: AgentType) => void;
  rerunning: boolean;
}) {
  const allSteps = getStepOrder();
  const completedSteps = state.completedSteps || [];
  const currentStep = state.currentStep;

  return (
    <div className="space-y-3">
      {allSteps.map((stepId, index) => {
        const config = STEP_CONFIGS[stepId];
        const isCompleted = completedSteps.includes(stepId);
        const isCurrent = currentStep === stepId;
        const isPending = !isCompleted && !isCurrent;

        // 判断是否可以点击（已完成或正在执行）
        const canClick = isCompleted || isCurrent;

        return (
          <div
            key={stepId}
            onClick={() => canClick && onStepClick(stepId)}
            className={`
              relative overflow-hidden rounded-lg border-2 transition-all duration-200
              ${isCompleted ? 'border-green-300 bg-green-50 hover:border-green-400 hover:shadow-md cursor-pointer' : ''}
              ${isCurrent ? 'border-blue-400 bg-blue-50 shadow-md' : ''}
              ${isPending ? 'border-gray-200 bg-gray-50 opacity-60' : ''}
              ${!canClick ? 'cursor-not-allowed' : ''}
            `}
          >
            <div className="p-4">
              <div className="flex items-center gap-4">
                {/* 步骤序号 */}
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold flex-shrink-0
                    ${isCompleted ? 'bg-green-500 text-white' : ''}
                    ${isCurrent ? 'bg-blue-500 text-white' : ''}
                    ${isPending ? 'bg-gray-300 text-gray-500' : ''}
                  `}
                >
                  {index + 1}
                </div>

                {/* 步骤信息 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{config.icon}</span>
                    <h4 className={`font-bold text-lg ${isCompleted ? 'text-green-900' : isCurrent ? 'text-blue-900' : 'text-gray-600'}`}>
                      {config.name}
                    </h4>
                    {isCompleted && (
                      <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs rounded-full font-medium">
                        已完成
                      </span>
                    )}
                    {isCurrent && (
                      <span className="px-2 py-0.5 bg-blue-200 text-blue-800 text-xs rounded-full font-medium animate-pulse">
                        执行中
                      </span>
                    )}
                    {isPending && (
                      <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-xs rounded-full font-medium">
                        等待中
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{config.description}</p>
                </div>

                {/* 状态图标 */}
                <div className="text-2xl">
                  {isCompleted ? '✅' : isCurrent ? '⚙️' : '⏳'}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// 步骤详情模态框组件
function StepDetailModal({
  stepId,
  state,
  onClose,
  onRerun,
  rerunning,
}: {
  stepId: AgentType;
  state: ResearchWorkflowState;
  onClose: () => void;
  onRerun: () => void;
  rerunning: boolean;
}) {
  const config = STEP_CONFIGS[stepId];
  const outputKey = config.outputKey;
  const outputData = outputKey ? (state as any)[outputKey] : null;

  // 获取受影响的后续步骤
  const dependentSteps = getStepsToRerun(stepId).filter(s => s !== stepId);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* 标题栏 */}
        <div className={`bg-gradient-to-r from-${config.color}-500 to-${config.color}-600 p-6 text-white`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <span className="text-4xl">{config.icon}</span>
              <div>
                <h2 className="text-2xl font-bold">{config.name}</h2>
                <p className="text-white/80 mt-1">{config.description}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white transition-colors text-3xl leading-none"
            >
              ×
            </button>
          </div>
        </div>

        {/* 内容区域 */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* 步骤信息 */}
          <div className="mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3">步骤信息</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">步骤ID:</span>
                <span className="ml-2 font-mono text-gray-800">{stepId}</span>
              </div>
              <div>
                <span className="text-gray-600">状态:</span>
                <span className="ml-2">
                  {state.completedSteps.includes(stepId) ? (
                    <span className="text-green-600 font-medium">✓ 已完成</span>
                  ) : state.currentStep === stepId ? (
                    <span className="text-blue-600 font-medium">⚙️ 执行中</span>
                  ) : (
                    <span className="text-gray-600 font-medium">⏳ 等待中</span>
                  )}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-gray-600">输出键:</span>
                <span className="ml-2 font-mono text-gray-800">{outputKey || '无'}</span>
              </div>
            </div>
          </div>

          {/* 依赖关系 */}
          <div className="mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3">依赖关系</h3>
            <div className="space-y-2">
              <div>
                <span className="text-sm text-gray-600">前置依赖:</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {config.dependencies.length === 0 ? (
                    <span className="text-sm text-gray-500">无（这是第一个步骤）</span>
                  ) : (
                    config.dependencies.map(dep => (
                      <span key={dep} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                        {STEP_CONFIGS[dep].icon} {STEP_CONFIGS[dep].name}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <span className="text-sm text-gray-600">后续步骤（将受影响）:</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {dependentSteps.length === 0 ? (
                    <span className="text-sm text-gray-500">无（这是最后一个步骤）</span>
                  ) : (
                    dependentSteps.map(dep => (
                      <span key={dep} className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm">
                        {STEP_CONFIGS[dep].icon} {STEP_CONFIGS[dep].name}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 输出数据 */}
          <div className="mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3">输出结果</h3>
            {outputData ? (
              <FormattedOutputData stepId={stepId} data={outputData} />
            ) : (
              <div className="text-center text-gray-500 py-8">
                <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>暂无输出数据</p>
              </div>
            )}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="border-t p-6 bg-gray-50 flex justify-between items-center">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
          >
            关闭
          </button>
          <div className="flex gap-3">
            {config.canModify && state.completedSteps.includes(stepId) && (
              <button
                onClick={onRerun}
                disabled={rerunning}
                className={`
                  px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2
                  ${rerunning
                    ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                  }
                `}
              >
                {rerunning ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    重新执行中...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    重新执行此步骤
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Metrics Card - 简洁版，只显示Token使用
function MetricsCard({ state }: { state: ResearchWorkflowState }) {
  return (
    <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg p-4 flex items-center gap-3">
      <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs text-blue-100">Token使用</span>
          <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
        </div>
        <p className="text-2xl font-bold text-white">
          {state.totalTokens.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

// Helper function to calculate accurate word count (supports Chinese and English)
function calculateWordCount(text: string): number {
  if (!text) return 0;

  // 移除markdown标记和多余空格
  const cleanText = text
    .replace(/```[\s\S]*?```/g, '') // 移除代码块
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // 移除markdown链接但保留文本
    .replace(/[#*~_\[\]()`>]/g, '') // 移除markdown标记
    .trim();

  if (!cleanText) return 0;

  // 判断主要是中文还是英文
  const chineseChars = cleanText.match(/[\u4e00-\u9fa5]/g);
  const chineseCount = chineseChars ? chineseChars.length : 0;

  const englishWords = cleanText.match(/[a-zA-Z]+/g);
  const englishCount = englishWords ? englishWords.length : 0;

  // 如果中文字符多于英文单词，主要按中文字符计算
  if (chineseCount > englishCount) {
    return chineseCount + Math.floor(englishCount / 2); // 英文单词按0.5个字计算
  } else {
    // 主要按英文单词计算
    return englishCount + chineseCount;
  }
}

// Helper function to calculate total paper word count
function calculatePaperWordCount(paper: any): number {
  if (!paper) return 0;

  let total = 0;

  // 计算摘要字数
  if (paper.abstract) {
    total += calculateWordCount(paper.abstract);
  }

  // 计算各章节字数
  if (paper.sections && Array.isArray(paper.sections)) {
    paper.sections.forEach((section: any) => {
      if (section && section.content) {
        total += calculateWordCount(section.content);
      }
    });
  }

  return total;
}

// Helper function to ensure value is an array
function ensureArray<T>(value: T[] | string | null | undefined): T[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim()) {
    // Split by common delimiters and filter empty strings
    return value
      .split(/[\n;,.]/)
      .map(s => s.trim())
      .filter(s => s.length > 0) as T[];
  }
  return [];
}

// Helper function
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

// 格式化输出数据组件
function FormattedOutputData({ stepId, data }: { stepId: AgentType; data: any }) {
  // 需求分析
  if (stepId === AgentType.REQUIREMENTS_ANALYZER) {
    return (
      <div className="space-y-4">
        <InfoCard
          title="研究范围"
          icon="🎯"
          items={[
            { label: '学科领域', value: data.domain },
            { label: '研究主题', value: data.researchTopic },
          ]}
        />
        {data.researchPlan && (
          <InfoCard
            title="研究计划"
            icon="📋"
            items={[
              { label: '关键词', value: Array.isArray(data.keywords) ? data.keywords.join('、') : data.keywords },
              { label: '研究方法', value: data.researchPlan?.methodology },
            ]}
          />
        )}
      </div>
    );
  }

  // 文献检索
  if (stepId === AgentType.LITERATURE_RETRIEVER) {
    return (
      <div className="space-y-4">
        <InfoCard
          title="检索结果"
          icon="📚"
          items={[
            { label: '检索到的论文数量', value: `${data.papers?.length || 0} 篇` },
            { label: '数据来源', value: 'Semantic Scholar, PubMed, arXiv' },
          ]}
        />
        {data.papers && data.papers.length > 0 && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-3">代表性论文</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {data.papers.slice(0, 5).map((paper: any, idx: number) => (
                <div key={idx} className="bg-white rounded p-3 border border-blue-100">
                  <div className="font-medium text-gray-900 text-sm mb-1">{paper.title}</div>
                  <div className="text-xs text-gray-600">{paper.authors?.join(', ')} · {paper.year}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 文献研读
  if (stepId === AgentType.PAPER_READER) {
    return (
      <div className="space-y-4">
        <InfoCard
          title="研读统计"
          icon="📖"
          items={[
            { label: '深度研读的论文数量', value: `${data.structuredPapers?.length || 0} 篇` },
            { label: '提取的关键信息', value: '方法论、实验设置、主要发现' },
          ]}
        />
      </div>
    );
  }

  // Idea生成
  if (stepId === AgentType.IDEA_GENERATOR) {
    return (
      <div className="space-y-4">
        <InfoCard
          title="生成结果"
          icon="💡"
          items={[
            { label: '生成的Idea数量', value: `${data.ideas?.length || 0} 个` },
          { label: '平均新颖性评分', value: '待评估' },
          { label: '平均可行性评分', value: '待评估' },
          ]}
        />
        {data.ideas && data.ideas.length > 0 && (
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <h4 className="font-semibold text-yellow-900 mb-3">研究想法列表</h4>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {data.ideas.map((idea: any, idx: number) => (
                <div key={idx} className="bg-white rounded-lg p-4 border border-yellow-100">
                  <div className="flex items-start justify-between mb-2">
                    <h5 className="font-bold text-gray-900">Idea {idx + 1}: {idea.title}</h5>
                    <div className="flex gap-2">
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded">
                        新颖性: {(idea.noveltyScore * 100).toFixed(0)}%
                      </span>
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                        可行性: {(idea.feasibilityScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700">{idea.description}</p>
                  <div className="mt-2 text-xs text-gray-500">
                    <span className="font-medium">策略:</span> {idea.innovationStrategy}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 实验设计
  if (stepId === AgentType.EXPERIMENT_DESIGNER) {
    const plan = data.experimentPlan || data;
    return (
      <div className="space-y-4">
        <InfoCard
          title="实验方案"
          icon="🔬"
          items={[
            { label: '实验类型', value: '验证性实验' },
          ]}
        />
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <div className="space-y-3">
            <div>
              <h5 className="font-semibold text-purple-900 mb-1">🎯 研究假设</h5>
              <p className="text-sm text-gray-700 bg-white rounded p-2">{plan.researchHypothesis}</p>
            </div>
            <div>
              <h5 className="font-semibold text-purple-900 mb-1">📊 方法论</h5>
              <p className="text-sm text-gray-700 bg-white rounded p-2 whitespace-pre-wrap">{plan.methodology}</p>
            </div>
            {plan.model && (
              <div>
                <h5 className="font-semibold text-purple-900 mb-1">🤖 模型配置</h5>
                <div className="text-sm text-gray-700 bg-white rounded p-2">
                  <pre className="text-xs whitespace-pre-wrap font-sans">{plan.model}</pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 代码执行
  if (stepId === AgentType.CODE_EXECUTOR) {
    const result = data.executionResults || data;
    return (
      <div className="space-y-4">
        <InfoCard
          title="执行结果"
          icon="⚙️"
          items={[
            { label: '执行状态', value: result.success ? '✅ 成功' : '❌ 失败' },
            { label: '执行时间', value: formatDuration(result.executionTime || 0) },
            { label: '退出码', value: result.exitCode },
          ]}
        />
        {result.metrics && (
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <h4 className="font-semibold text-green-900 mb-3">📊 性能指标</h4>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(result.metrics).map(([key, value]) => (
                <div key={key} className="bg-white rounded p-2">
                  <div className="text-xs text-gray-600">{key}</div>
                  <div className="text-lg font-bold text-green-700">{(value as number).toFixed(4)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {result.plots && result.plots.length > 0 && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-3">📈 生成的图表</h4>
            <div className="space-y-2">
              {result.plots.map((plot: any, idx: number) => (
                <div key={idx} className="bg-white rounded p-3 border border-blue-100">
                  <div className="font-medium text-sm text-gray-900">{plot.name}</div>
                  <div className="text-xs text-gray-600">{plot.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 结果分析
  if (stepId === AgentType.RESULT_ANALYZER) {
    const analysis = data.analysisResults || data;
    return (
      <div className="space-y-4">
        <InfoCard
          title="分析结果"
          icon="📊"
          items={[
            { label: '主要发现数量', value: `${analysis.findings?.length || 0} 个` },
          ]}
        />
        {analysis.summary && (
          <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
            <h4 className="font-semibold text-cyan-900 mb-2">📝 分析摘要</h4>
            <p className="text-sm text-gray-700">{analysis.summary}</p>
          </div>
        )}
        {analysis.findings && analysis.findings.length > 0 && (
          <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
            <h4 className="font-semibold text-cyan-900 mb-3">🔍 关键发现</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {analysis.findings.map((finding: any, idx: number) => (
                <div key={idx} className="bg-white rounded p-3 border border-cyan-100">
                  <div className="font-medium text-gray-900 text-sm">{finding.title}</div>
                  <div className="text-xs text-gray-600 mt-1">{finding.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 大纲生成
  if (stepId === AgentType.OUTLINE_GENERATOR) {
    const outline = data.outline || data;
    return (
      <div className="space-y-4">
        <InfoCard
          title="论文大纲"
          icon="📝"
          items={[
            { label: '章节数量', value: `${outline.sections?.length || 0} 个` },
            { label: '预计总字数', value: `${outline.estimatedTotalWords || 0} 字` },
          ]}
        />
        {outline.sections && outline.sections.length > 0 && (
          <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
            <h4 className="font-semibold text-indigo-900 mb-3">📑 章节结构</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {outline.sections.map((section: any, idx: number) => (
                <div key={idx} className="bg-white rounded p-3 border border-indigo-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                      {section.order}
                    </span>
                    <span className="font-medium text-gray-900 text-sm">{section.name}</span>
                  </div>
                  {section.description && (
                    <div className="text-xs text-gray-600 mt-1">{section.description}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 论文撰写
  if (stepId === AgentType.PAPER_WRITER) {
    const paper = data.paper || data.paperDraft || data;
    return (
      <div className="space-y-4">
        <InfoCard
          title="论文信息"
          icon="✍️"
          items={[
            { label: '论文标题', value: paper.title },
            { label: '章节数量', value: `${paper.sections?.length || 0} 个` },
            { label: '参考文献数量', value: `${paper.references?.length || 0} 篇` },
            { label: '总字数', value: `${calculatePaperWordCount(paper).toLocaleString()} 字` },
          ]}
        />
        {paper.abstract && (
          <div className="bg-pink-50 rounded-lg p-4 border border-pink-200">
            <h4 className="font-semibold text-pink-900 mb-2">📄 摘要</h4>
            <p className="text-sm text-gray-700">{paper.abstract}</p>
          </div>
        )}
        {paper.keywords && paper.keywords.length > 0 && (
          <div className="bg-pink-50 rounded-lg p-4 border border-pink-200">
            <h4 className="font-semibold text-pink-900 mb-2">🔑 关键词</h4>
            <div className="flex flex-wrap gap-2">
              {paper.keywords.map((keyword: string, idx: number) => (
                <span key={idx} className="px-3 py-1 bg-white text-pink-700 rounded-full text-sm">
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        )}
        {paper.figures && paper.figures.length > 0 && (
          <InfoCard
            title="图表"
            icon="📊"
            items={[
              { label: '图表数量', value: `${paper.figures.length} 个` },
            ]}
          />
        )}
      </div>
    );
  }

  // 论文评审
  if (stepId === AgentType.PAPER_REVIEWER) {
    const review = data.reviewResults || data;
    return (
      <div className="space-y-4">
        <InfoCard
          title="评审结果"
          icon="🔍"
          items={[
            { label: '总体评分', value: review.overallScore ? `${review.overallScore}/10` : '待评估' },
            { label: '评审状态', value: review.approved ? '✅ 通过' : '❌ 需要修改' },
          ]}
        />
        {review.strengths && review.strengths.length > 0 && (
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <h4 className="font-semibold text-green-900 mb-2">✨ 优点</h4>
            <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
              {review.strengths.map((strength: string, idx: number) => (
                <li key={idx}>{strength}</li>
              ))}
            </ul>
          </div>
        )}
        {review.weaknesses && review.weaknesses.length > 0 && (
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <h4 className="font-semibold text-red-900 mb-2">⚠️ 需要改进</h4>
            <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
              {review.weaknesses.map((weakness: string, idx: number) => (
                <li key={idx}>{weakness}</li>
              ))}
            </ul>
          </div>
        )}
        {review.suggestions && review.suggestions.length > 0 && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">💡 改进建议</h4>
            <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
              {review.suggestions.map((suggestion: string, idx: number) => (
                <li key={idx}>{suggestion}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  // 默认：JSON格式展示（保留技术细节）
  return (
    <div className="space-y-4">
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
        <p className="text-sm text-yellow-800">
          ℹ️ 此步骤的输出数据展示格式尚未优化，显示原始数据
        </p>
      </div>
      <div className="bg-gray-50 rounded-lg p-4 border">
        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
            点击展开原始数据
          </summary>
          <pre className="text-xs overflow-auto max-h-64 mt-3">
            {JSON.stringify(data, null, 2)}
          </pre>
        </details>
      </div>
    </div>
  );
}

// 信息卡片组件
function InfoCard({
  title,
  icon,
  items,
}: {
  title: string;
  icon: string;
  items: Array<{ label: string; value: any }>;
}) {
  return (
    <div className="bg-gray-50 rounded-lg p-4 border">
      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <span>{icon}</span>
        <span>{title}</span>
      </h4>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-start justify-between py-2 border-b border-gray-200 last:border-0">
            <span className="text-sm text-gray-600">{item.label}:</span>
            <span className="text-sm font-medium text-gray-900 text-right max-w-[60%]">
              {typeof item.value === 'boolean' ? (item.value ? '是' : '否') : String(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
