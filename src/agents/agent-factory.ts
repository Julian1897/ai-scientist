/**
 * 智能体工厂
 * 用于创建和管理所有智能体实例
 */

import { DeepSeekClient } from '@/lib/deepseek';
import { RequirementsAnalyzerAgent } from './requirements-analyzer.agent';
import { LiteratureRetrieverAgent } from './literature-retriever.agent';
import { PaperReaderAgent } from './paper-reader.agent';
import { IdeaGeneratorAgent } from './idea-generator.agent';
import { ExperimentDesignerAgent } from './experiment-designer.agent';
import { CodeExecutorAgent } from './code-executor.agent';
import { ResultAnalyzerAgent } from './result-analyzer.agent';
import { OutlineGeneratorAgent } from './outline-generator.agent';
import { PaperWriterAgent } from './paper-writer.agent';
import { PaperReviewerAgent } from './paper-reviewer.agent';
import { PaperReviseAgent } from './paper-revise.agent';
import { AgentType } from '@/types/session';

/**
 * 智能体工厂类
 */
export class AgentFactory {
  private deepseek: DeepSeekClient;
  private agents: Map<AgentType, any>;

  constructor(deepseek: DeepSeekClient) {
    this.deepseek = deepseek;
    this.agents = new Map();
    this.initializeAgents();
  }

  /**
   * 初始化所有智能体
   */
  private initializeAgents(): void {
    this.agents.set(
      AgentType.REQUIREMENTS_ANALYZER,
      new RequirementsAnalyzerAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.LITERATURE_RETRIEVER,
      new LiteratureRetrieverAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.PAPER_READER,
      new PaperReaderAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.IDEA_GENERATOR,
      new IdeaGeneratorAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.EXPERIMENT_DESIGNER,
      new ExperimentDesignerAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.CODE_EXECUTOR,
      new CodeExecutorAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.RESULT_ANALYZER,
      new ResultAnalyzerAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.OUTLINE_GENERATOR,
      new OutlineGeneratorAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.PAPER_WRITER,
      new PaperWriterAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.PAPER_REVIEWER,
      new PaperReviewerAgent(this.deepseek)
    );
    this.agents.set(
      AgentType.PAPER_REVISE,
      new PaperReviseAgent(this.deepseek)
    );
  }

  /**
   * 获取智能体实例
   */
  getAgent<T = any>(agentType: AgentType): T {
    const agent = this.agents.get(agentType);
    if (!agent) {
      throw new Error(`Agent ${agentType} not found`);
    }
    return agent;
  }

  /**
   * 获取所有智能体
   */
  getAllAgents(): Map<AgentType, any> {
    return this.agents;
  }
}

// 导出单例工厂
let agentFactory: AgentFactory | null = null;

export function getAgentFactory(deepseek: DeepSeekClient): AgentFactory {
  if (!agentFactory) {
    agentFactory = new AgentFactory(deepseek);
  }
  return agentFactory;
}
