# AI科学家多智能体助手 - 完整使用指南

> **版本**: v1.0.0
> **更新日期**: 2025-12-27
> **适用人群**: 科研人员、学生、开发者

---

## 📖 目录

1. [快速开始](#快速开始)
2. [系统要求](#系统要求)
3. [安装部署](#安装部署)
4. [基本使用](#基本使用)
5. [API使用](#api使用)
6. [高级功能](#高级功能)
7. [故障排除](#故障排除)
8. [FAQ](#faq)

---

## 🚀 快速开始

### 30秒快速启动

```bash
# 1. 克隆项目（如果是从仓库获取）
git clone <your-repo-url>
cd AI科学家

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local 填入必需的API Keys

# 4. 启动Redis（使用Docker）
docker run -d -p 6379:6379 redis:alpine

# 5. 启动开发服务器
npm run dev

# 6. 访问 http://localhost:3000
```

---

## 💻 系统要求

### 必需

- **Node.js**: >= 18.0.0
- **npm** 或 **yarn**: 最新版本
- **Redis**: >= 6.0.0
- **DeepSeek API Key**: [获取地址](https://platform.deepseek.com)

### 可选

- **Docker**: 用于本地运行Redis和代码执行沙箱
- **Qdrant**: 向量数据库（未来功能）
- **PostgreSQL**: 关系数据库（未来功能）

### 推荐配置

- **内存**: >= 4GB
- **磁盘空间**: >= 10GB
- **网络**: 稳定的互联网连接（用于调用DeepSeek API和文献检索API）

---

## 🛠️ 安装部署

### 方式一：本地开发环境

#### 步骤1: 安装Node.js依赖

```bash
npm install
```

#### 步骤2: 启动Redis

**选项A: 使用Docker（推荐）**

```bash
docker run -d \
  --name ai-scientist-redis \
  -p 6379:6379 \
  redis:alpine
```

**选项B: 本地安装Redis**

```bash
# macOS
brew install redis
brew services start redis

# Ubuntu/Debian
sudo apt-get install redis-server
sudo systemctl start redis

# Windows
# 下载Redis Windows版本
# https://github.com/microsoftarchive/redis/releases
```

#### 步骤3: 配置环境变量

创建 `.env.local` 文件：

```bash
cp .env.example .env.local
```

编辑 `.env.local` 并填入以下必需配置：

```env
# 必需配置
DEEPSEEK_API_KEY=sk-your-deepseek-api-key-here
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long

# 可选配置
SEMANTIC_SCHOLAR_API_KEY=  # 文献检索API（可选，有公共限额）
```

#### 步骤4: 验证配置

```bash
# 检查Redis连接
npm run db:init:redis

# 检查TypeScript编译
npm run type-check
```

#### 步骤5: 启动开发服务器

```bash
npm run dev
```

访问 `http://localhost:3000` 查看应用。

### 方式二: Docker Compose（一键部署）

#### 使用Docker Compose

```bash
# 启动所有服务（Next.js + Redis）
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

#### 查看docker-compose.yml配置

```yaml
version: '3.8'

services:
  # Next.js应用
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - redis
    env_file:
      - .env.local

  # Redis数据库
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data

volumes:
  redis-data:
```

### 方式三: 生产环境部署（Vercel）

#### 步骤1: 推送代码到GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo>
git push -u origin main
```

#### 步骤2: 在Vercel部署

1. 访问 [Vercel](https://vercel.com)
2. 点击 "Import Project"
3. 选择您的GitHub仓库
4. 配置环境变量（在Vercel Dashboard中）：
   - `DEEPSEEK_API_KEY`
   - `REDIS_URL`（使用Upstash Redis）
   - `JWT_SECRET`

#### 步骤3: 配置Upstash Redis

1. 访问 [Upstash](https://upstash.com)
2. 创建新的Redis数据库
3. 复制 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN`
4. 在Vercel环境变量中添加

---

## 📚 基本使用

### 1. 创建新的研究项目

#### 通过Web界面

1. 访问首页 `http://localhost:3000`
2. 填写研究主题（例如："基于Transformer的中文文本分类方法研究"）
3. 选择文章类型：
   - 文献综述 (Literature Review)
   - 实验报告 (Experimental Report)
   - 会议论文 (Conference Paper)
   - 期刊论文 (Journal Paper)
   - 毕业论文 (Thesis/Dissertation)
4. 选择学科领域（可选，系统会自动识别）
5. 点击"启动工作流"

#### 系统会自动执行以下步骤：

1. **需求分析** - 识别领域、提取关键词、规划研究流程
2. **文献检索** - 从Semantic Scholar、PubMed、arXiv检索相关论文
3. **深度研读** - 分析论文方法、贡献、研究空白
4. **Idea生成** - 生成10个创新性研究方向
5. **🔔 人机交互** - 选择最佳研究Idea
6. **实验设计** - 设计详细的实验方案
7. **🔔 人机交互** - 审核实验方案
8. **代码执行** - 生成并执行实验代码
9. **结果分析** - 深度分析实验结果
10. **论文撰写** - 撰写完整的学术论文
11. **论文评审** - 评审论文质量并检测幻觉
12. **🔔 人机交互** - 最终论文审核

### 2. 监控工作流进度

访问工作流状态页面：

```
http://localhost:3000/workflow/{sessionId}
```

#### 页面显示内容：

- **整体进度**: 百分比进度条
- **当前步骤**: 正在执行的智能体
- **已完成步骤**: 历史执行记录
- **执行指标**: Token使用、成本、重试次数
- **人机交互**: 需要用户输入时会显示交互面板

### 3. 人机交互

当工作流需要您的输入时，页面会显示交互面板：

#### Idea选择

- 系统会展示10个研究Idea
- 每个Idea包含：
  - 标题和详细描述
  - 新颖性评分 (0-100%)
  - 可行性评分 (0-100%)
  - 支持证据
  - 预计时间和风险
- 点击选择，然后点击"确认选择"

#### 实验方案审核

- 查看实验设计的详细内容
- 确认研究假设、方法论、数据集、评估指标
- 点击"批准"或"修改"

#### 论文审核

- 阅读完整的论文草稿
- 查看评审意见和幻觉检测结果
- 决定是否接受或要求修改

---

## 🔌 API使用

### API端点总览

#### 1. 启动工作流

```http
POST /api/workflow/start
Content-Type: application/json

{
  "userId": "user-uuid",
  "researchTopic": "基于Transformer的中文文本分类",
  "paperType": "conference_paper",
  "domain": "computer_science"
}
```

**响应:**

```json
{
  "success": true,
  "message": "Workflow started successfully",
  "data": {
    "sessionId": "session-uuid",
    "status": "pending",
    "researchTopic": "基于Transformer的中文文本分类",
    "paperType": "conference_paper"
  }
}
```

#### 2. 查询工作流状态

```http
GET /api/workflow/{sessionId}/status
```

**响应:**

```json
{
  "success": true,
  "data": {
    "sessionId": "session-uuid",
    "currentStep": "literature_retriever",
    "completedSteps": ["requirements_analyzer"],
    "progress": {
      "completed": 1,
      "total": 9,
      "percentage": 11
    },
    "waitingForHuman": false,
    "metrics": {
      "duration": "45s",
      "totalTokens": 2500,
      "totalCost": "$0.0125"
    }
  }
}
```

#### 3. 提交人机交互响应

```http
POST /api/workflow/{sessionId}/interact
Content-Type: application/json

{
  "response": {
    "selectedIdeaId": "idea-123"
  }
}
```

**响应:**

```json
{
  "success": true,
  "message": "Human response submitted, workflow resumed"
}
```

### 使用curl示例

#### 启动工作流

```bash
curl -X POST http://localhost:3000/api/workflow/start \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "demo-user",
    "researchTopic": "深度学习在图像识别中的应用",
    "paperType": "journal_paper",
    "domain": "computer_science"
  }'
```

#### 查询状态

```bash
curl http://localhost:3000/api/workflow/{sessionId}/status
```

#### 提交交互响应

```bash
curl -X POST http://localhost:3000/api/workflow/{sessionId}/interact \
  -H "Content-Type: application/json" \
  -d '{
    "response": {
      "selectedIdeaId": "idea-789"
    }
  }'
```

### 使用JavaScript/TypeScript

```typescript
// 启动工作流
async function startWorkflow() {
  const response = await fetch('/api/workflow/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      userId: 'user-123',
      researchTopic: '深度学习在NLP中的应用',
      paperType: 'conference_paper',
      domain: 'computer_science',
    }),
  });

  const data = await response.json();
  return data.data.sessionId;
}

// 查询状态
async function getStatus(sessionId: string) {
  const response = await fetch(`/api/workflow/${sessionId}/status`);
  const data = await response.json();
  return data.data;
}

// 提交交互
async function submitInteraction(sessionId: string, response: any) {
  await fetch(`/api/workflow/${sessionId}/interact`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ response }),
  });
}
```

---

## 🔧 高级功能

### 1. 自定义智能体配置

修改 `src/agents` 中的智能体代码来调整行为：

```typescript
// 示例: 修改Idea生成的温度参数
// src/agents/idea-generator.agent.ts

const response = await this.callDeepSeek(
  messages,
  {
    temperature: 0.9,  // 提高温度增加创造性
    maxTokens: 6000,   // 增加token限制
    sessionId,
  }
);
```

### 2. 添加新的文献数据源

在 `src/lib/external-apis` 中添加新的API客户端：

```typescript
// src/lib/external-apis/your-api.ts
export class YourAPI {
  async search(query: string) {
    // 实现您的API调用逻辑
  }
}
```

然后在 `src/agents/literature-retriever.agent.ts` 中集成。

### 3. 扩展工作流节点

创建新的节点（参考Task 5的LangGraph工作流）：

```typescript
// src/lib/langgraph/nodes/your-node.ts
export class YourNode extends BaseNode {
  protected getNodeName(): string {
    return 'your_node';
  }

  protected async run(state: ResearchWorkflowState) {
    // 实现节点逻辑
  }
}
```

### 4. 集成Docker沙箱

CodeExecutorAgent当前返回模拟结果，可以集成真实Docker执行：

```typescript
// src/lib/docker-executor.ts
import { Docker } from 'dockerode';

export class DockerExecutor {
  private docker: Docker;

  constructor() {
    this.docker = new Docker();
  }

  async executeCode(code: string) {
    // 创建容器
    const container = await this.docker.createContainer({
      Image: 'python:3.11-slim',
      Cmd: ['python', '-c', code],
      HostConfig: {
        Memory: 512 * 1024 * 1024, // 512MB
        NanoCpus: 1000000000,      // 1 CPU
        NetworkMode: 'none',       // 网络隔离
      },
    });

    // 启动并等待完成
    await container.start();
    const result = await container.wait();

    // 获取输出
    const logs = await container.logs({
      stdout: true,
      stderr: true,
    });

    // 清理
    await container.remove();

    return {
      stdout: logs.toString(),
      exitCode: result.StatusCode,
    };
  }
}
```

---

## 🐛 故障排除

### 问题1: Redis连接失败

**错误信息**: `Error: connect ECONNREFUSED 127.0.0.1:6379`

**解决方案**:

```bash
# 检查Redis是否运行
redis-cli ping
# 应该返回 PONG

# 如果没有运行，启动Redis
docker start ai-scientist-redis
# 或
brew services start redis  # macOS
sudo systemctl start redis # Linux
```

### 问题2: DeepSeek API调用失败

**错误信息**: `DeepSeek API error: 401 Unauthorized`

**解决方案**:

1. 检查 `.env.local` 中的 `DEEPSEEK_API_KEY` 是否正确
2. 确认API Key没有过期
3. 访问 [DeepSeek Platform](https://platform.deepseek.com) 检查额度

### 问题3: 文献检索没有结果

**可能原因**:

- 查询关键词太宽泛或太具体
- 外部API限流
- 网络连接问题

**解决方案**:

```typescript
// 调整检索参数
const { output } = await literatureAgent.execute(
  {
    researchTopic: '您的主题',
    keywords: ['关键词1', '关键词2'], // 尝试不同的关键词组合
    domain: Domain.COMPUTER_SCIENCE,
    maxPapers: 30, // 减少数量提高成功率
    sources: ['semantic_scholar'], // 先只用一个数据源测试
  },
  sessionId
);
```

### 问题4: 工作流卡住不动

**检查步骤**:

1. 查看浏览器控制台的错误信息
2. 检查后端日志: `npm run dev` 的终端输出
3. 检查Redis中的会话状态:

```bash
redis-cli
> GET "session:{sessionId}"
```

4. 如果需要重启工作流，删除会话:

```bash
redis-cli
> DEL "session:{sessionId}"
```

### 问题5: TypeScript编译错误

```bash
# 清理并重新安装依赖
rm -rf node_modules package-lock.json
npm install

# 重新构建
npm run build
```

---

## ❓ FAQ

### Q1: 支持哪些语言？

A: 系统主要支持中文和英文。DeepSeek模型对中文有良好的支持。

### Q2: 每次工作流的成本是多少？

A: 取决于研究主题的复杂度，通常在 $0.10 - $0.50 之间。主要成本是DeepSeek API调用。

### Q3: 可以同时运行多个工作流吗？

A: 可以。每个工作流都有独立的 `sessionId`，可以并行执行多个项目。

### Q4: 生成的论文质量如何？

A: 系统生成的论文需要人工审核和修改。它提供了一个很好的起点，但不能完全替代人类的专业判断。

### Q5: 如何导出论文？

A: 工作流完成后，可以通过API获取完整的论文内容，然后导出为Word、PDF或LaTeX格式（未来功能）。

### Q6: 支持哪些学科领域？

A: 目前支持以下领域：
- 计算机科学 (Computer Science)
- 地球科学 (Geo Science)
- 生物医学 (Biomedical)
- 物理学 (Physics)
- 化学 (Chemistry)
- 材料科学 (Materials Science)

### Q7: 可以自定义工作流吗？

A: 可以。您可以修改 `src/lib/langgraph/research-workflow.ts` 来调整智能体的执行顺序和条件路由。

### Q8: 数据安全吗？

A:
- 所有数据存储在您的Redis实例中
- 不会永久存储您的研究内容（除非配置了持久化）
- DeepSeek API调用遵循其隐私政策
- 建议在生产环境中启用Redis密码保护

### Q9: 如何贡献代码？

A: 欢迎提交Pull Request！请遵循以下步骤：

```bash
# 1. Fork项目
# 2. 创建特性分支
git checkout -b feature/your-feature

# 3. 提交更改
git commit -m "Add your feature"

# 4. 推送到分支
git push origin feature/your-feature

# 5. 创建Pull Request
```

### Q10: 如何获取技术支持？

A:
- 查看文档: `docs/` 目录
- 提交Issue: GitHub Issues
- 邮件支持: [您的邮箱]

---

## 📝 最佳实践

### 1. 研究主题描述

**好的示例**:
- "基于Transformer的中文命名实体识别方法研究"
- "深度学习在医学图像分割中的应用及优化"
- "区块链技术在供应链管理中的安全性分析"

**不好的示例**:
- "AI" (太宽泛)
- "Transformer" (太笼统)
- "我想研究深度学习" (不够具体)

### 2. Idea选择

选择Idea时考虑：
- **新颖性评分**: 选择新颖但不过于激进的Idea
- **可行性评分**: 确保有足够的资源和时间
- **风险评估**: 仔细阅读潜在风险
- **支持证据**: 有文献支持的Idea更可靠

### 3. 实验方案审核

检查以下要点：
- 研究假设是否清晰
- 数据集是否可获取
- 基线方法是否合理
- 评估指标是否全面
- 代码实现大纲是否可行

### 4. 资源管理

- 定期清理Redis中的旧会话
- 监控DeepSeek API使用额度
- 在高峰时段避免启动过多工作流

---

## 🔗 相关资源

- [DeepSeek API文档](https://platform.deepseek.com/api-docs/)
- [Semantic Scholar API](https://www.semanticscholar.org/product/api)
- [PubMed E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/)
- [arXiv API](https://info.arxiv.org/help/api/index.html)
- [LangGraph文档](https://python.langchain.com/docs/langgraph)
- [Next.js文档](https://nextjs.org/docs)
- [Redis文档](https://redis.io/documentation)

---

## 📞 获取帮助

如果本指南没有解决您的问题：

1. **查看文档**:
   - `docs/TASK1_COMPLETION_REPORT.md` - 环境配置
   - `docs/TASK2_COMPLETION_REPORT.md` - 数据库设计
   - `docs/TASK3_COMPLETION_REPORT.md` - 智能体系统
   - `docs/TASK4_COMPLETION_REPORT.md` - Backend API
   - `docs/TASK5_COMPLETION_REPORT.md` - LangGraph工作流
   - `docs/TASK6_COMPLETION_REPORT.md` - 智能体开发

2. **检查日志**:
   ```bash
   # 查看应用日志
   npm run dev

   # 查看Redis日志
   docker logs ai-scientist-redis
   ```

3. **提交Issue**:
   访问项目的GitHub Issues页面提交问题

4. **联系支持**:
   发送邮件到 [您的支持邮箱]

---

**祝您使用愉快！🎉**

如果这个项目对您有帮助，请给我们一个Star ⭐
