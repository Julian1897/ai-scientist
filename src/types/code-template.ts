/**
 * 代码模板相关类型定义
 */

import { Domain } from './session';

/**
 * 代码模板
 */
export interface CodeTemplate {
  templateId: string;
  code: string; // 代码内容
  description: string; // 描述
  domain: Domain; // 适用领域
  tags: string[]; // 标签 (如 ['classification', 'torch', 'bert'])
  language: ProgrammingLanguage; // 编程语言
  usageCount: number; // 使用次数
  successCount: number; // 成功次数
  successRate: number; // 成功率
  createdAt: number;
  updatedAt: number;
}

/**
 * 编程语言枚举
 */
export enum ProgrammingLanguage {
  PYTHON = 'python',
  JAVASCRIPT = 'javascript',
  TYPESCRIPT = 'typescript',
  R = 'r',
  JULIA = 'julia',
  MATLAB = 'matlab',
  CPP = 'cpp',
  JAVA = 'java',
}

/**
 * 代码模板检索结果
 */
export interface CodeTemplateSearchResult {
  templateId: string;
  code: string;
  description: string;
  similarity: number;
  successRate: number;
  usageCount: number;
}

/**
 * 创建代码模板的输入
 */
export interface CreateCodeTemplateInput {
  code: string;
  description: string;
  domain: Domain;
  tags: string[];
  language: ProgrammingLanguage;
}
