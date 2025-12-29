/**
 * 智能体协调器
 * 负责协调9个智能体的执行流程
 */

import { AgentFactory } from '@/agents/agent-factory';
import { DeepSeekClient } from '@/lib/deepseek';
import { sessionManager } from '@/lib/redis/session-manager';
import { AgentType, PaperType, Domain } from '@/types/session';

/**
 * 工作流输入
 */
export interface WorkflowInput {
  sessionId: string;
  userId: string;
  researchTopic: string;
  paperType: PaperType;
  domain?: Domain;
}

/**
 * 智能体协调器类
 */
export class AgentCoordinator {
  private agentFactory: AgentFactory;

  constructor(deepseek: DeepSeekClient) {
    this.agentFactory = new AgentFactory(deepseek);
  }

  /**
   * 执行完整工作流
   */
  async executeWorkflow(input: WorkflowInput): Promise<any> {
    const { sessionId, userId, researchTopic, paperType, domain } = input;

    // 1. 创建会话
    await sessionManager.createSession(sessionId, {
      userId,
      researchTopic,
      paperType,
      domain: domain || Domain.COMPUTER_SCIENCE,
      status: 'pending',
    });

    try {
      // 2. 执行需求分析
      await sessionManager.updateSessionStatus(
        sessionId,
        'analyzing_requirements',
        AgentType.REQUIREMENTS_ANALYZER
      );

      const requirementsAgent = this.agentFactory.getAgent(
        AgentType.REQUIREMENTS_ANALYZER
      );
      const { output: requirements } = await requirementsAgent.execute(
        { researchTopic, paperType, domain },
        sessionId
      );

      // 3. 执行文献检索
      await sessionManager.updateSessionStatus(
        sessionId,
        'retrieving_literature',
        AgentType.LITERATURE_RETRIEVER
      );

      const literatureAgent = this.agentFactory.getAgent(
        AgentType.LITERATURE_RETRIEVER
      );
      const { output: literature } = await literatureAgent.execute(
        {
          researchTopic,
          keywords: requirements.keywords,
          domain: requirements.domain,
          maxPapers: 50,
        },
        sessionId
      );

      // 4. 执行深度研读
      await sessionManager.updateSessionStatus(
        sessionId,
        'reading_papers',
        AgentType.PAPER_READER
      );

      const readerAgent = this.agentFactory.getAgent(AgentType.PAPER_READER);
      const { output: paperAnalysis } = await readerAgent.execute(
        {
          papers: literature.papers,
          researchTopic,
          maxPapers: 30,
        },
        sessionId
      );

      // 5. 执行Idea生成
      await sessionManager.updateSessionStatus(
        sessionId,
        'generating_ideas',
        AgentType.IDEA_GENERATOR
      );

      const ideaAgent = this.agentFactory.getAgent(AgentType.IDEA_GENERATOR);
      const { output: ideas } = await ideaAgent.execute(
        {
          literatureSummary: paperAnalysis.literatureSummary,
          researchGaps: paperAnalysis.researchGaps,
          structuredPapers: paperAnalysis.structuredPapers,
          domain: requirements.domain,
          researchTopic,
          ideaCount: 10,
        },
        sessionId
      );

      // 6-9: 继续执行剩余智能体...
      // (实际应用中需要人机交互来选择Idea)

      // 标记会话完成
      await sessionManager.completeSession(sessionId);

      return {
        requirements,
        literature,
        paperAnalysis,
        ideas,
      };
    } catch (error) {
      await sessionManager.failSession(sessionId);
      throw error;
    }
  }

  /**
   * 执行单个智能体
   */
  async executeAgent(
    agentType: AgentType,
    input: any,
    sessionId: string
  ): Promise<any> {
    const agent = this.agentFactory.getAgent(agentType);
    return await agent.execute(input, sessionId);
  }
}
