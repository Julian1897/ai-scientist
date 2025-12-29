'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PaperType, Domain } from '@/types/session';

interface Session {
  sessionId: string;
  userId: string;
  researchTopic: string;
  paperType: string;
  domain: string;
  currentStep: string;
  completedSteps: string[];
  startTime: number;
  lastUpdate: number;
  completedAt: number | null;
  error: string | null;
  waitingForHuman: boolean;
}

export default function Home() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    researchTopic: '',
    paperType: PaperType.CONFERENCE_PAPER,
    domain: Domain.COMPUTER_SCIENCE,
  });

  // 历史记录状态
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  // 加载历史记录 - 每次挂载时都重新加载
  useEffect(() => {
    console.log('[Home] Loading sessions...');
    loadSessions();
  }, []); // 空依赖数组 = 只在组件挂载时执行

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      console.log('[Home] Fetching sessions from API...');
      const response = await fetch('/api/sessions', {
        cache: 'no-store', // 禁用缓存，确保每次都从服务器获取最新数据
      });

      console.log('[Home] API response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('[Home] Sessions loaded:', data.data?.sessions?.length || 0);
        setSessions(data.data?.sessions || []);
      } else {
        const errorData = await response.json();
        console.error('[Home] API error:', errorData);
      }
    } catch (error) {
      console.error('[Home] Failed to load sessions:', error);
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);

    try {
      const response = await fetch('/api/workflow/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: '00000000-0000-0000-0000-000000000001', // Demo user UUID
          ...formData,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to start workflow');
      }

      const data = await response.json();

      // 重新加载历史记录，确保新会话出现在列表中
      console.log('[Home] Workflow started, reloading sessions...');
      await loadSessions();

      // 跳转到工作流页面
      router.push(`/workflow/${data.data.sessionId}`);
    } catch (error) {
      console.error('Error starting workflow:', error);
      alert('启动工作流失败,请重试');
    } finally {
      setIsCreating(false);
    }
  };

  // 删除会话
  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm('确定要删除这个会话吗？此操作无法撤销。')) {
      return;
    }

    setDeletingSessionId(sessionId);

    try {
      const response = await fetch('/api/sessions', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId }),
      });

      if (response.ok) {
        // 从列表中移除已删除的会话
        setSessions(sessions.filter(s => s.sessionId !== sessionId));
      } else {
        throw new Error('Failed to delete session');
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
      alert('删除失败，请重试');
    } finally {
      setDeletingSessionId(null);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            🔬 AI科学家多智能体助手
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            基于多智能体协作的科研自动化平台
          </p>
          <p className="text-sm text-gray-500">
            从需求分析到论文撰写的全流程自动化
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
            {/* Feature Cards */}
            <FeatureCard
              icon="📚"
              title="文献检索与分析"
              description="多数据源并行检索，深度文献研读，识别研究空白"
              items={['Semantic Scholar', 'PubMed', 'arXiv']}
            />
            <FeatureCard
              icon="💡"
              title="研究想法生成"
              description="基于文献分析自动生成创新性研究方向"
              items={['新颖性评分', '可行性评估', '风险识别']}
            />
            <FeatureCard
              icon="🧪"
              title="实验设计与执行"
              description="自动设计实验方案并生成可执行代码"
              items={['方法论设计', '代码生成', 'Docker沙箱']}
            />
          </div>

          {/* Create New Project Form */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              🚀 开始新的研究项目
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Research Topic */}
              <div>
                <label
                  htmlFor="researchTopic"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  研究主题 <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="researchTopic"
                  required
                  minLength={10}
                  maxLength={500}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="例如：基于Transformer的中文文本分类方法研究"
                  value={formData.researchTopic}
                  onChange={(e) =>
                    setFormData({ ...formData, researchTopic: e.target.value })
                  }
                />
                <p className="mt-1 text-sm text-gray-500">
                  请输入您的研究主题（10-500字符）
                </p>
              </div>

              {/* Paper Type */}
              <div>
                <label
                  htmlFor="paperType"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  文章类型 <span className="text-red-500">*</span>
                </label>
                <select
                  id="paperType"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.paperType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paperType: e.target.value as PaperType,
                    })
                  }
                >
                  <option value={PaperType.LITERATURE_REVIEW}>
                    文献综述 (Literature Review)
                  </option>
                  <option value={PaperType.EXPERIMENTAL_REPORT}>
                    实验报告 (Experimental Report)
                  </option>
                  <option value={PaperType.CONFERENCE_PAPER}>
                    会议论文 (Conference Paper)
                  </option>
                  <option value={PaperType.JOURNAL_PAPER}>
                    期刊论文 (Journal Paper)
                  </option>
                  <option value={PaperType.THESIS}>
                    毕业论文 (Thesis/Dissertation)
                  </option>
                </select>
              </div>

              {/* Domain */}
              <div>
                <label
                  htmlFor="domain"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  学科领域
                </label>
                <select
                  id="domain"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.domain}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      domain: e.target.value as Domain,
                    })
                  }
                >
                  <option value={Domain.COMPUTER_SCIENCE}>计算机科学</option>
                  <option value={Domain.GEO_SCIENCE}>地球科学</option>
                  <option value={Domain.BIOMEDICAL}>生物医学</option>
                  <option value={Domain.PHYSICS}>物理学</option>
                  <option value={Domain.CHEMISTRY}>化学</option>
                  <option value={Domain.MATERIALS_SCIENCE}>材料科学</option>
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  系统会自动识别领域，您也可以手动指定
                </p>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end space-x-4">
                <button
                  type="button"
                  className="px-6 py-3 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  onClick={() =>
                    setFormData({
                      researchTopic: '',
                      paperType: PaperType.CONFERENCE_PAPER,
                      domain: Domain.COMPUTER_SCIENCE,
                    })
                  }
                >
                  重置
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {isCreating ? '启动中...' : '启动工作流'}
                </button>
              </div>
            </form>
          </div>

          {/* History Section */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gray-900">
                📜 历史记录
              </h2>
              <button
                onClick={loadSessions}
                className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                刷新
              </button>
            </div>

            {loadingSessions ? (
              <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">加载历史记录...</p>
              </div>
            ) : sessions.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
                <div className="text-6xl mb-4">📭</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  暂无历史记录
                </h3>
                <p className="text-gray-600">
                  创建您的第一个研究项目后，历史记录将显示在这里
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sessions.map((session) => (
                  <SessionCard
                    key={session.sessionId}
                    session={session}
                    onClick={() => router.push(`/workflow/${session.sessionId}`)}
                    onDelete={() => handleDeleteSession(session.sessionId)}
                    deleting={deletingSessionId === session.sessionId}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg p-6 shadow-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                🤖 九大智能体协同
              </h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>• 需求分析智能体</li>
                <li>• 文献检索智能体</li>
                <li>• 深度研读智能体</li>
                <li>• Idea生成智能体</li>
                <li>• 实验设计智能体</li>
                <li>• 代码执行智能体</li>
                <li>• 结果分析智能体</li>
                <li>• 论文撰写智能体</li>
                <li>• 论文评审智能体</li>
              </ul>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                👥 人在回路设计
              </h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>• 需求确认 - 确认研究方向</li>
                <li>• Idea选择 - 选择最佳研究方向</li>
                <li>• 实验审核 - 审核实验方案</li>
                <li>• 大纲批准 - 批准论文大纲</li>
                <li>• 最终评审 - 审核完整论文</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// Session Card Component
function SessionCard({
  session,
  onClick,
  onDelete,
  deleting,
}: {
  session: Session;
  onClick: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  // 计算进度百分比
  const progressPercentage = Math.round((session.completedSteps.length / 11) * 100);

  // 格式化时间
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;

    return date.toLocaleDateString('zh-CN');
  };

  // 确定状态
  const getStatus = () => {
    if (session.error) return { text: '执行失败', color: 'red', icon: '❌' };
    if (session.completedAt) return { text: '已完成', color: 'green', icon: '✅' };
    if (session.waitingForHuman) return { text: '等待交互', color: 'yellow', icon: '⏸️' };
    return { text: '执行中', color: 'blue', icon: '⚙️' };
  };

  const status = getStatus();

  // 文章类型映射
  const paperTypeMap: Record<string, string> = {
    literature_review: '文献综述',
    experimental_report: '实验报告',
    conference_paper: '会议论文',
    journal_paper: '期刊论文',
    thesis: '毕业论文',
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-200 overflow-hidden cursor-pointer group border-2 border-transparent hover:border-blue-300"
    >
      {/* Header */}
      <div className={`bg-gradient-to-r from-${status.color}-500 to-${status.color}-600 px-4 py-3`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{status.icon}</span>
            <span className="text-white font-medium">{status.text}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              disabled={deleting}
              className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
              title="删除会话"
            >
              {deleting ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* 研究主题 */}
        <h3 className="font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors">
          {session.researchTopic}
        </h3>

        {/* Meta Info */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">类型:</span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
              {paperTypeMap[session.paperType] || session.paperType}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">进度:</span>
            <span className="font-medium text-gray-900">
              {session.completedSteps.length}/11 步骤
            </span>
          </div>

          {/* 进度条 */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`bg-${status.color}-500 h-2 rounded-full transition-all duration-300`}
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>创建于 {formatTime(session.startTime)}</span>
            <span>更新于 {formatTime(session.lastUpdate)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t flex items-center justify-between">
          <div className="text-xs text-gray-500">
            会话ID: {session.sessionId.slice(0, 8)}...
          </div>
          <div className="text-xs text-blue-600 font-medium group-hover:underline">
            查看详情 →
          </div>
        </div>
      </div>
    </div>
  );
}

// Feature Card Component
function FeatureCard({
  icon,
  title,
  description,
  items,
}: {
  icon: string;
  title: string;
  description: string;
  items: string[];
}) {
  return (
    <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm mb-4">{description}</p>
      <ul className="text-sm text-gray-500 space-y-1">
        {items.map((item, index) => (
          <li key={index}>✓ {item}</li>
        ))}
      </ul>
    </div>
  );
}
