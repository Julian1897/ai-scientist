# 🔬 AI科学家多智能体助手

> **全流程自动化科研助手** - 从文献检索到论文撰写的端到端AI系统

![alt text](整体介绍图.png)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black)](https://nextjs.org/)
[![DeepSeek](https://img.shields.io/badge/DeepSeek-Chat-green)](https://platform.deepseek.com/)

---

## ✨ 特性

- 🤖 **九大智能体协同** - 需求分析、文献检索、Idea生成、实验设计、代码执行、论文撰写等
- 📚 **多数据源文献检索** - Semantic Scholar + PubMed + arXiv并行检索
- 💡 **AI驱动的创新** - 自动生成创新性研究方向并评估可行性
- 🧪 **自动化实验** - 生成可执行代码并在沙箱环境中运行
- 📝 **智能论文撰写** - 自动生成符合学术规范的完整论文
- 🛡️ **幻觉检测** - 智能检测论文中的事实错误和不实陈述
- 👥 **人在回路** - 关键决策点需要人工确认，确保质量

---

## 📸 页面截图

### 1. 首页 - 项目创建与历史管理

![alt text](首页-基本介绍.png)

**系统概览与特性展示**
- 清晰展示AI科学家助手的核心能力和技术特点
- 九大智能体协同工作流程可视化呈现
- 多数据源文献检索系统介绍
- 人在回路设计理念说明

---

![alt text](首页-新建研究项目.png)

**创建新的研究项目**
- **研究主题输入**: 支持中英文研究主题，提供详细的输入提示和验证
- **文章类型选择**: 五种学术文章类型
  - 文献综述 (Literature Review)
  - 实验报告 (Experimental Report)
  - 会议论文 (Conference Paper)
  - 期刊论文 (Journal Paper)
  - 毕业论文 (Thesis/Dissertation)
- **学科领域选择**: 支持计算机科学、地球科学、生物医学等多个领域
- **智能识别**: 系统可自动识别研究领域，也可手动指定

---

![alt text](首页-历史记录管理.png)

**历史记录管理**
- **完整项目列表**: 展示所有创建的研究项目，按时间倒序排列
- **项目状态标识**:
  - ✅ 已完成 (绿色) - 工作流全部完成
  - ⚙️ 执行中 (蓝色) - 正在执行智能体任务
  - ⏸️ 等待交互 (黄色) - 需要用户输入
  - ❌ 执行失败 (红色) - 遇到错误需要处理
- **进度可视化**: 进度条显示已完成步骤数 (X/10)
- **项目信息卡片**:
  - 研究主题标题
  - 文章类型标签
  - 创建和更新时间（智能时间格式化）
  - 会话ID标识
- **快捷操作**: 点击卡片查看详情，一键删除不需要的项目
- **实时刷新**: 支持手动刷新获取最新状态

---

![alt text](首页-智能体协同及人机交互.png)

**智能体系统架构**
- **九大智能体功能说明**: 每个智能体的职责和输出
- **人在回路设计**: 展示5个关键的人工交互节点
  - 需求确认 → 确保研究方向准确
  - Idea选择 → 从多个方案中选择最佳研究方向
  - 实验审核 → 审核实验设计的合理性
  - 大纲批准 → 确认论文结构符合要求
  - 最终评审 → 保证论文质量达到发表标准
- **协作流程图**: 可视化展示智能体之间的依赖关系和数据流转

---

### 2. 项目详情页 - 工作流执行与论文生成

![alt text](项目详情页-工作流执行状态及论文预览.png)

**实时工作流监控**
- **整体进度追踪**:
  - 可视化进度条，精确显示完成百分比
  - 已完成/总步骤数统计 (X/10)
  - 当前状态指示器（执行中/等待输入/已完成）
- **当前步骤详情卡片**:
  - 显示正在执行的智能体名称和功能
  - 实时进度状态更新
  - 执行耗时统计
- **人机交互面板**:
  - 清晰的交互类型说明
  - 待确认内容的结构化展示
  - 一键批准/修改/拒绝操作
  - 操作反馈和状态提示
- **最终论文预览** (工作流完成后):
  - 论文标题、摘要、关键词展示
  - 实时字数统计（支持中英文混合）
  - 参考文献和图表数量
  - 在线展开查看完整论文内容
  - 导出为Word文档功能
  - 实验图表可视化展示

---

![alt text](项目详情页-工作流步骤详情.png)

**交互式步骤详情查看**

点击任意已完成的步骤，打开详情模态框：

**步骤信息面板**:
- 步骤名称、ID、当前状态
- 输出数据键名（用于调试）
- 执行时间统计

**依赖关系可视化**:
- 前置依赖步骤（灰色标签）
- 后续受影响步骤（橙色标签）
- 清晰展示步骤间的依赖链

**输出结果展示** (针对不同步骤类型优化):

1. **需求分析** 🎯
   - 学科领域、研究主题、关键词列表
   - 研究计划和方法论

2. **文献检索** 📚
   - 检索到的论文数量统计
   - 代表性论文列表（标题、作者、年份）

3. **Idea生成** 💡
   - 生成的研究想法数量
   - 每个Idea的详细卡片：
     - 标题和描述
     - 新颖性评分（百分比 + 紫色标签）
     - 可行性评分（百分比 + 绿色标签）
     - 创新策略类型

4. **实验设计** 🔬
   - 研究假设展示
   - 详细方法论说明
   - 模型配置参数

5. **代码执行** ⚙️
   - 执行状态、时间、退出码
   - 性能指标网格（accuracy、f1_score等）
   - 生成的图表列表（名称、描述、路径）

6. **结果分析** 📊
   - 分析摘要
   - 关键发现列表（标题+描述）

7. **大纲生成** 📝
   - 章节数量和预计字数
   - 章节结构列表（序号+标题+描述）

8. **论文撰写** ✍️
   - 论文标题、章节数、参考文献数
   - 准确的字数统计
   - 摘要内容展示
   - 关键词标签云
   - 图表统计信息

9. **论文评审** 🔍
   - 总体评分（X/10分）
   - 优点列表（绿色卡片）
   - 需要改进点（红色卡片）
   - 改进建议列表（蓝色卡片）

**操作按钮**:
- 关闭模态框
- 重新执行此步骤（橙色按钮）
- 显示受影响的后续步骤，确认后智能重新执行

## 📊 完成进度

- ✅ **Task 1**: 环境配置
- ✅ **Task 2**: 数据库设计 (Redis + Qdrant)
- ✅ **Task 3**: 智能体系统基础设施
- ✅ **Task 4**: Backend API开发 (18个端点)
- ✅ **Task 5**: LangGraph工作流 (18个文件)
- ✅ **Task 6**: 智能体开发 (9个智能体)
- ✅ **前端页面**: 主页 + 工作流页面
- ✅ **使用文档**: 完整使用指南

**总代码量**: ~5000+ 行 | **总文件数**: 80+ 个

---

## 🏗️ 技术栈

### 前端

- **Next.js 14** - React框架 (App Router)
- **TypeScript** - 类型安全
- **Tailwind CSS** - 样式框架
- **React Query** - 数据获取和状态管理

### 后端

- **Next.js API Routes** - Serverless API
- **Redis** - 会话状态和缓存
- **DeepSeek** - 核心LLM
- **LangGraph** - 工作流编排

### 智能体

- **RequirementsAnalyzer** - 需求分析
- **LiteratureRetriever** - 文献检索 (Semantic Scholar + PubMed + arXiv)
- **PaperReader** - 深度研读
- **IdeaGenerator** - Idea生成
- **ExperimentDesigner** - 实验设计
- **CodeExecutor** - 代码执行
- **ResultAnalyzer** - 结果分析
- **PaperWriter** - 论文撰写
- **PaperReviewer** - 论文评审

---

## 🚀 快速开始

### 前置要求

- **Node.js** >= 18.0.0
- **Redis** >= 6.0.0
- **DeepSeek API Key** - [获取地址](https://platform.deepseek.com)

### 5分钟快速启动

```bash
# 1. 克隆项目
git clone <your-repo-url>
cd AI科学家

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填入您的DeepSeek API Key

# 4. 启动Redis
docker run -d -p 6379:6379 redis:alpine

# 5. 启动应用
npm run dev

# 6. 访问 http://localhost:3000
```

### 环境变量配置

在 `.env.local` 中配置：

```env
# 必需配置
DEEPSEEK_API_KEY=sk-your-api-key-here     # DeepSeek API Key
REDIS_HOST=localhost                       # Redis主机
REDIS_PORT=6379                           # Redis端口
JWT_SECRET=your-jwt-secret-here           # JWT密钥(32字符以上)

# 可选配置
SEMANTIC_SCHOLAR_API_KEY=                 # 文献检索API Key
QDRANT_URL=http://localhost:6333         # Qdrant URL
```

获取DeepSeek API Key: https://platform.deepseek.com

---

## 📖 使用方法

### 1. 创建新项目

访问首页，填写：

- **研究主题**: 例如 "基于Transformer的中文文本分类"
- **文章类型**: 会议论文、期刊论文、毕业论文等
- **学科领域**: 计算机科学、生物医学等

点击"启动工作流"，系统将自动执行9个步骤。

### 2. 监控进度

系统会实时显示：

- 📊 整体进度百分比
- ⏱️ 当前执行的智能体
- ✅ 已完成的步骤
- 💰 Token使用和成本

### 3. 人机交互

在以下节点需要您的输入：

1. **Idea选择** - 从10个研究方向中选择最佳方案
2. **实验审核** - 确认实验设计方案
3. **论文审核** - 审阅最终论文

### 访问地址

- **前端**: http://localhost:3000
- **工作流状态**: http://localhost:3000/workflow/{sessionId}

---

## 📁 项目结构

```
AI科学家/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx           # 主页（创建项目）
│   │   ├── workflow/
│   │   │   └── [sessionId]/   # 工作流状态页面
│   │   └── api/               # API Routes
│   │       ├── workflow/      # 工作流API
│   │       ├── agent/         # 智能体API
│   │       └── health/        # 健康检查
│   ├── agents/                # 智能体实现
│   │   ├── base/             # 基类
│   │   └── *.agent.ts        # 9个智能体
│   ├── lib/
│   │   ├── langgraph/        # LangGraph工作流
│   │   ├── external-apis/    # 外部API集成
│   │   ├── redis/            # Redis工具
│   │   └── deepseek.ts       # DeepSeek客户端
│   ├── types/                # TypeScript类型
│   ├── prompts/              # Prompt模板
│   └── services/             # 业务服务
├── docs/                     # 文档
│   ├── USER_GUIDE.md        # 使用指南 ⭐
│   ├── TASK*_REPORT.md      # 开发报告
│   └── AGENT_SYSTEM.md      # 智能体系统文档
├── .env.example             # 环境变量模板
├── .env.local               # 本地环境变量
├── docker-compose.yml       # Docker配置
└── package.json            # 项目配置
```

---

## 📚 详细文档

- 📖 **[完整使用指南](docs/USER_GUIDE.md)** ⭐ - 必读！包含安装、配置、使用的完整说明
- 🏗️ [系统架构文档](docs/AGENT_SYSTEM.md)
- 🔧 [环境配置报告](docs/TASK1_COMPLETION_REPORT.md)
- 💾 [数据库设计报告](docs/TASK2_COMPLETION_REPORT.md)
- 🤖 [智能体系统报告](docs/TASK3_COMPLETION_REPORT.md)
- 🔌 [Backend API报告](docs/TASK4_COMPLETION_REPORT.md)
- 🌊 [LangGraph工作流报告](docs/TASK5_COMPLETION_REPORT.md)
- 🧠 [智能体开发报告](docs/TASK6_COMPLETION_REPORT.md)

---

## ❓ 常见问题

### Q: Redis连接失败?

```bash
# 检查Redis是否运行
docker ps | grep redis

# 启动Redis
docker run -d --name ai-scientist-redis -p 6379:6379 redis:alpine

# 测试连接
redis-cli ping  # 应该返回 PONG
```

### Q: DeepSeek API返回401错误?

检查 `.env.local` 中的 `DEEPSEEK_API_KEY` 是否正确。访问 [DeepSeek Platform](https://platform.deepseek.com) 确认API Key有效。

### Q: 工作流卡住不动?

1. 检查浏览器控制台的错误信息
2. 查看后端日志: `npm run dev` 的终端输出
3. 检查Redis会话状态: `redis-cli GET "session:{sessionId}"`

更多问题请查看 [完整FAQ](docs/USER_GUIDE.md#faq)

---

## 🐛 故障排除

详细的故障排除指南请查看 [使用指南-故障排除章节](docs/USER_GUIDE.md#故障排除)

---

## 🚢 部署

### Vercel部署（推荐）

1. 推送代码到GitHub
2. 在 [Vercel](https://vercel.com) 导入项目
3. 配置环境变量
4. 自动部署完成

### Docker部署

```bash
# 使用Docker Compose
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

详细部署指南: [使用指南-部署章节](docs/USER_GUIDE.md#安装部署)

---

## 🧪 测试

```bash
# 运行所有测试
npm test

# 类型检查
npm run type-check

# 代码格式化
npm run format
```

---

## 🤝 贡献

欢迎贡献代码！请遵循以下步骤：

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'feat: Add AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

### Commit规范

- `feat`: 新功能
- `fix`: Bug修复
- `docs`: 文档更新
- `style`: 代码格式
- `refactor`: 代码重构
- `test`: 测试相关

---

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

---

## 🙏 致谢

- [DeepSeek](https://www.deepseek.com/) - 提供强大的LLM
- [Semantic Scholar](https://www.semanticscholar.org/) - 学术论文检索
- [Next.js](https://nextjs.org/) - React框架
- [LangChain/LangGraph](https://github.com/langchain-ai/langgraph) - 工作流编排

---

## 📞 获取帮助

- 📖 [使用指南](docs/USER_GUIDE.md)
- 💬 [GitHub Issues](https://github.com/your-repo/issues)
- 📧 Email: your-email@example.com

---

## ⭐ Star History

如果这个项目对您有帮助，请给我们一个Star！

---

**开发者**: AI科学家助手开发团队
**版本**: v1.0.0
**最后更新**: 2025-12-27

---

<p align="center">
Made with ❤️ for AI Scientists
</p>
