# 数据库设置指南

本文档说明如何初始化和使用AI科学家多智能体助手的数据库系统。

## 📚 数据库架构

本项目使用**双数据库架构**:

- **Redis 7.x**: 会话数据、缓存、队列、日志
- **Qdrant 1.7.x**: 向量数据库,用于存储研究轨迹和代码模板

## 🚀 快速开始

### 1. 启动Docker容器

确保已安装Docker和Docker Compose,然后运行:

```bash
# 启动所有服务
docker-compose up -d

# 或仅启动数据库服务
docker-compose up -d redis qdrant
```

### 2. 验证容器状态

```bash
# 检查容器是否运行
docker ps

# 应该看到以下容器:
# - redis:7-alpine
# - qdrant/qdrant:v1.7.4
```

### 3. 初始化数据库

运行数据库初始化脚本:

#### Linux/macOS:
```bash
chmod +x scripts/init-db.sh
./scripts/init-db.sh
```

#### Windows:
```cmd
scripts\init-db.bat
```

#### 或使用npm脚本:
```bash
# 初始化所有数据库
npm run db:init

# 仅初始化Redis
npm run db:init:redis

# 仅初始化Qdrant
npm run db:init:qdrant
```

## 📦 数据库结构

### Redis数据结构

#### 1. 会话数据 (Hash)
```
键名: session:{sessionId}
TTL: 7天
存储: 会话主数据、状态、配置
```

#### 2. 智能体输出 (Hash)
```
键名: session:{sessionId}:agent:{agentName}
TTL: 7天
存储: 智能体执行结果、元数据
```

#### 3. 交互记录 (List)
```
键名: session:{sessionId}:interactions
TTL: 7天
存储: 人机交互历史,最多100条
```

#### 4. 日志 (List)
```
键名: session:{sessionId}:logs
TTL: 3天
存储: 会话日志,最多1000条
```

#### 5. 论文版本 (List)
```
键名: session:{sessionId}:paper_versions
TTL: 30天
存储: 论文历史版本
```

#### 6. 缓存 (String)
```
键名: cache:{type}:{hash}
TTL:
  - 文献缓存: 24小时
  - 智能体缓存: 1小时
```

#### 7. 任务队列 (List)
```
键名: queue:{queueName}
存储: 异步任务,支持BLPOP
```

### Qdrant Collections

#### 1. successful_trajectories
**用途**: 存储高质量的研究轨迹

**向量配置**:
- 维度: 1536 (text-embedding-3-small)
- 距离度量: Cosine

**索引字段**:
- `domain` (KEYWORD)
- `quality_score` (FLOAT)
- `timestamp` (INTEGER)

#### 2. code_templates
**用途**: 存储可复用的代码模板

**向量配置**:
- 维度: 1536
- 距离度量: Cosine

**索引字段**:
- `domain` (KEYWORD)
- `language` (KEYWORD)
- `success_rate` (FLOAT)
- `usage_count` (INTEGER)

#### 3. paper_templates
**用途**: 存储论文写作模板

**索引字段**:
- `domain` (KEYWORD)
- `paper_type` (KEYWORD)

#### 4. research_patterns
**用途**: 存储研究范式

**索引字段**:
- `domain` (KEYWORD)
- `pattern_type` (KEYWORD)

## 🔧 Redis管理API

### SessionManager
```typescript
import { sessionManager } from '@/lib/redis/session-manager';

// 创建会话
await sessionManager.createSession(sessionId, {
  userId: 'user123',
  researchTopic: '深度学习研究',
  paperType: PaperType.CONFERENCE_PAPER,
  domain: Domain.COMPUTER_SCIENCE,
});

// 获取会话
const session = await sessionManager.getSession(sessionId);

// 更新状态
await sessionManager.updateSessionStatus(
  sessionId,
  'analyzing_requirements',
  AgentType.REQUIREMENTS_ANALYZER
);

// 完成会话
await sessionManager.completeSession(sessionId);
```

### AgentOutputManager
```typescript
import { agentOutputManager } from '@/lib/redis/agent-output-manager';

// 保存智能体输出
await agentOutputManager.saveAgentOutput(
  sessionId,
  'requirements_analyzer',
  output,
  {
    executionTime: 5000,
    tokenUsage: { prompt: 100, completion: 200, total: 300 },
    cost: 0.01,
    retryCount: 0,
  }
);

// 获取智能体输出
const output = await agentOutputManager.getAgentOutput(
  sessionId,
  'requirements_analyzer'
);
```

### CacheManager
```typescript
import { cacheManager } from '@/lib/redis/cache-manager';

// 缓存文献
await cacheManager.cacheLiterature(query, results);

// 获取缓存
const cached = await cacheManager.getCachedLiterature(query);

// 缓存智能体输出
await cacheManager.cacheAgentOutput('requirements_analyzer', input, output);

// 清除缓存
await cacheManager.invalidateCache('literature:*');
```

### QueueManager
```typescript
import { queueManager } from '@/lib/redis/queue-manager';

// 入队任务
const taskId = await queueManager.enqueueTask('research_tasks', {
  type: TaskType.RESEARCH,
  sessionId,
  payload: {...},
  priority: 5,
});

// 出队任务(阻塞)
const task = await queueManager.dequeueTask(['research_tasks'], 30);

// 重新入队
await queueManager.requeueTask('research_tasks', task);
```

## 🔍 Qdrant管理API

### TrajectoryManager
```typescript
import { trajectoryManager } from '@/lib/qdrant/trajectory-manager';

// 保存成功轨迹
await trajectoryManager.saveSuccessfulTrajectory(sessionId, {
  domain: Domain.COMPUTER_SCIENCE,
  paperType: PaperType.CONFERENCE_PAPER,
  researchTopic: '深度学习研究',
  qualityScore: 8.5,
  trajectoryData: {...},
  totalTokens: 50000,
  totalCost: 0.5,
  executionTime: 3600000,
});

// 检索相似轨迹
const similar = await trajectoryManager.findSimilarTrajectories(
  '基于Transformer的文本分类',
  Domain.COMPUTER_SCIENCE,
  {
    limit: 5,
    minQualityScore: 7.5,
    scoreThreshold: 0.7,
  }
);
```

### CodeTemplateManager
```typescript
import { codeTemplateManager } from '@/lib/qdrant/code-template-manager';

// 保存代码模板
const templateId = await codeTemplateManager.saveCodeTemplate({
  code: 'def train_model():\n    ...',
  description: 'PyTorch文本分类模型训练',
  domain: Domain.COMPUTER_SCIENCE,
  tags: ['pytorch', 'classification', 'transformer'],
  language: ProgrammingLanguage.PYTHON,
});

// 检索代码模板
const templates = await codeTemplateManager.searchCodeTemplates(
  'PyTorch BERT文本分类',
  Domain.COMPUTER_SCIENCE,
  {
    limit: 3,
    minSuccessRate: 0.7,
    language: ProgrammingLanguage.PYTHON,
  }
);

// 更新使用统计
await codeTemplateManager.updateTemplateStats(templateId, true);
```

## 🧪 测试数据库连接

### Redis连接测试
```bash
# 使用redis-cli测试
docker exec -it ai-scientist-redis redis-cli

# 测试命令
127.0.0.1:6379> PING
PONG

127.0.0.1:6379> SET test "Hello Redis"
OK

127.0.0.1:6379> GET test
"Hello Redis"
```

### Qdrant连接测试
```bash
# 访问Qdrant Web UI
open http://localhost:6333/dashboard

# 或使用curl测试
curl http://localhost:6333/collections
```

## 🛠️ 常见问题

### Q: Redis连接失败怎么办?
A: 检查以下几点:
1. Docker容器是否运行: `docker ps | grep redis`
2. 端口是否被占用: `lsof -i :6379`
3. 环境变量是否配置正确

### Q: Qdrant连接失败怎么办?
A: 检查以下几点:
1. Docker容器是否运行: `docker ps | grep qdrant`
2. 端口是否被占用: `lsof -i :6333`
3. 是否有足够的磁盘空间

### Q: 如何清空所有数据?
A:
```bash
# 清空Redis
docker exec -it ai-scientist-redis redis-cli FLUSHALL

# 重新初始化Qdrant
npm run db:init:qdrant
```

### Q: 数据持久化到哪里?
A:
- Redis: `./data/redis` (RDB快照)
- Qdrant: `./data/qdrant` (向量数据)

### Q: 如何备份数据?
A:
```bash
# 备份Redis
docker exec ai-scientist-redis redis-cli SAVE
cp -r ./data/redis ./backup/redis-$(date +%Y%m%d)

# 备份Qdrant
cp -r ./data/qdrant ./backup/qdrant-$(date +%Y%m%d)
```

## 📊 监控数据库

### Redis监控
```bash
# 查看Redis信息
docker exec -it ai-scientist-redis redis-cli INFO

# 查看内存使用
docker exec -it ai-scientist-redis redis-cli INFO memory

# 实时监控
docker exec -it ai-scientist-redis redis-cli MONITOR
```

### Qdrant监控
访问: http://localhost:6333/dashboard

## 🔒 安全建议

1. **生产环境**:
   - 使用强密码保护Redis
   - 启用Qdrant API Key
   - 使用TLS/SSL加密连接

2. **网络隔离**:
   - Redis和Qdrant不应暴露到公网
   - 使用Docker网络隔离

3. **定期备份**:
   - 设置自动备份脚本
   - 定期测试恢复流程

4. **监控告警**:
   - 监控内存使用
   - 监控磁盘空间
   - 设置异常告警

## 📚 参考文档

- [Redis官方文档](https://redis.io/docs/)
- [Qdrant官方文档](https://qdrant.tech/documentation/)
- [项目数据库设计文档](../开发文档/02-数据库设计文档.md)
