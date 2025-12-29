# AI科学家多智能体助手 - 产品需求文档 (PRD)

> **文档版本**: v1.0.0
> **创建日期**: 2025-12-25
> **产品类型**: AI驱动的科研自动化系统
> **目标市场**: 科研人员、研究生、博士候选人、科研机构

---

## 目录

1. [产品定位](#1-产品定位)
2. [市场分析](#2-市场分析)
3. [核心功能模块](#3-核心功能模块)
4. [用户路径](#4-用户路径)
5. [非功能需求](#5-非功能需求)
6. [技术架构](#6-技术架构)
7. [商业模式](#7-商业模式)
8. [产品路线图](#8-产品路线图)
9. [成功指标](#9-成功指标)

---

## 1. 产品定位

### 1.1 一句话描述

AI科学家助手是一款基于多智能体协作的科研自动化平台,让科研人员通过简单的主题输入和文章类型选择,即可获得专业级学术文章的全流程辅助。

### 1.2 目标用户

**核心用户群体**:

| 用户类型 | 典型画像 | 核心痛点 |
|---------|---------|---------|
| **研究生/博士生** | 需要完成学位论文,时间紧张,缺乏系统写作经验 | 文献梳理困难、实验设计经验不足、写作规范不熟悉 |
| **高校青年教师** | 需要发表论文评职称,承担大量教学任务 | 时间碎片化、需要快速跟进前沿、跨领域知识不足 |
| **科研机构研究员** | 承担国家项目,需要产出高质量成果 | 实验流程优化、数据解读、论文撰写效率 |
| **企业研发人员** | 需要撰写技术报告和专利文档 | 缺乏学术写作经验、格式规范不熟悉 |

**扩展用户群体**:
- 跨学科研究者: 需要快速理解新领域知识
- 自由科研者: 缺乏团队协作支持
- 本科生: 需要完成毕业论文

### 1.3 核心价值主张

**对用户的价值**:

1. **时间效率**: 将传统需要数周的文献检索和实验设计缩短至数小时
2. **质量保障**: 通过同行评审级别的质量检查,提升论文质量
3. **知识扩展**: 自动发现研究空白和创新机会
4. **流程透明**: 完整的证据链追溯,每个结论都有来源
5. **学习辅助**: 在人机交互中学习科研方法论

**与竞品的差异化**:

| 维度 | Elicit/Consensus | Sakana AI | **AI科学家助手** |
|-----|-----------------|-----------|-----------------|
| 核心能力 | 文献检索与综述 | 自主论文生成 | **人在回路的协作式科研** |
| 交互方式 | 单次问答 | 完全自主 | **多轮人机交互确认** |
| 输出质量 | 文献摘要 | 存在幻觉问题 | **幻觉检测+质量评分** |
| 实验执行 | 不支持 | 代码执行失败率高 | **专家审核+自动调试** |
| 适用场景 | 前期调研 | 概念验证 | **完整的论文产出** |

### 1.4 产品定位陈述

> **"对于科研人员而言,AI科学家助手是一个可信赖的科研协作平台,它能够在专家监督下自动完成从文献调研到论文撰写的全流程,不同于完全自主的黑盒系统,我们的系统在关键决策节点引入人工确认,确保科研成果的可靠性和可解释性。"**

---

## 2. 市场分析

### 2.1 市场规模

**全球学术市场**:

- 全球研究人员数量: 800万+ (UNESCO 2024)
- 年论文发表量: 300万+ 篇
- 科研工具市场规模: 120亿美元 (2024, CAGR 12%)

**中国市场**:

- 在读研究生: 330万+ (教育部2024)
- 年科研投入: 3.3万亿元人民币
- 科研信息化市场: 200亿元 (2024)

### 2.2 竞争格局

**现有玩家分析**:

**文献检索层** (Reading Agents):
- **Elicit**: 10万+月活用户,专注文献检索
- **Consensus.app**: 5万+月活用户,专注科学共识
- **Scite.ai**: 专注智能引文分析

**自主发现层** (Discovery Agents):
- **Sakana AI** (日本): 26亿美元估值,完全自主生成,但幻觉问题严重
- **FutureHouse/Edison** (美国): 7000万美元融资,专注生物领域
- **SciMaster** (中国): DeepModeling社区,开源生态
- **EarthLink** (中国): 上海AI实验室,专注地球科学

**市场空白**:

根据竞品分析,当前市场存在以下空白点:

1. **中文科研市场**: 现有产品主要服务英文科研圈
2. **垂直领域深度**: 通用产品缺乏领域深度定制
3. **人在回路设计**: 完全自主系统难以获得信任
4. **端到端闭环**: 从文献到实验到写作的完整自动化

### 2.3 SWOT分析

| 维度 | 分析 |
|-----|------|
| **优势 (Strengths)** | <ul><li>DeepSeek对中文的理解优势</li><li>人在回路设计提升可信度</li><li>9智能体全链路覆盖</li><li>本地化部署支持数据安全</li></ul> |
| **劣势 (Weaknesses)** | <ul><li>独立开发者资源有限</li><li>需要建立用户信任</li><li>技术复杂度高</li><li>初始训练数据不足</li></ul> |
| **机会 (Opportunities)** | <ul><li>AI4S国家政策支持</li><li>科研人员数字化需求增长</li><li>大模型成本下降</li><li>中文市场服务不足</li></ul> |
| **威胁 (Threats)** | <ul><li>大厂可能进入(如百度、阿里)</li><li>国际产品本地化</li><li>学术诚信争议</li><li>用户付费意愿低</li></ul> |

---

## 3. 核心功能模块

### 3.1 功能优先级矩阵

| 功能 | 优先级 | 开发周期 | 用户价值 | 技术复杂度 |
|-----|-------|---------|---------|-----------|
| **需求分析** | P0 | Sprint 1 | ⭐⭐⭐⭐⭐ | ⭐⭐ |
| **文献检索与研读** | P0 | Sprint 1-2 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Idea生成与选择** | P0 | Sprint 2-3 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **实验设计** | P0 | Sprint 3-4 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **代码执行** | P0 | Sprint 4-5 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **论文撰写** | P0 | Sprint 5-6 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **论文评审** | P0 | Sprint 6 | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **项目管理** | P1 | Sprint 7 | ⭐⭐⭐ | ⭐⭐ |
| **协作功能** | P2 | v2.0 | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| **投稿助手** | P2 | v2.0 | ⭐⭐ | ⭐⭐⭐ |

### 3.2 P0级核心功能详述

#### 功能1: 需求分析 (Requirements Analyzer)

**功能描述**: 用户输入研究主题和文章类型后,系统自动识别学科领域,生成初步研究计划。

**用户行为**:
1. 用户在首页点击"创建新项目"
2. 输入研究主题(如"基于Transformer的文本分类")
3. 选择文章类型(文献综述/实验报告/会议论文/期刊论文/毕业论文)
4. 可选填写字数要求、截止时间等约束
5. 系统展示识别的领域和初步计划
6. 用户确认或修改研究方向

**核心价值**:
- 降低用户使用门槛,无需专业术语即可开始
- 自动识别学科,匹配合适的工具和模板
- 管理用户期望,提前明确可行性

**验收标准**:
- 领域识别准确率 > 90%
- 支持至少5种文章类型的结构理解
- 响应时间 < 20秒

---

#### 功能2: 文献检索与研读 (Literature Retriever & Paper Reader)

**功能描述**: 根据研究需求自动检索相关文献,并进行结构化信息提取。

**用户行为**:
1. 系统自动生成检索词(用户可手动调整)
2. 展示检索进度和统计信息(找到X篇,高度相关Y篇)
3. 用户可预览文献列表,调整时间窗口、数量等参数
4. 系统自动研读论文,提取关键信息(研究问题、方法、结果、结论)
5. 用户可查看单篇论文的结构化摘要
6. 系统生成文献知识图谱,展示研究脉络

**核心价值**:
- 节省80%的文献检索和阅读时间
- 发现可能遗漏的重要文献
- 便于快速了解领域研究现状

**技术实现** (基于竞品分析报告):
- **迭代式RAG**: 根据初步检索结果自动优化查询词,进行3轮迭代检索
- **GraphRAG**: 构建引文关系图,通过PageRank识别最有影响力的论文
- **多源融合**: 整合Semantic Scholar、PubMed、arXiv的检索结果
- **结构化提取**: 使用DTSU(学科感知模板化结构理解)提取论文关键信息
- **幻觉预防**: 所有提取信息必须可定位到PDF原文的具体位置

**验收标准**:
- 检索召回率@10 > 85%
- 信息抽取F1值 > 85%
- 支持Semantic Scholar、PubMed、arXiv多源检索
- 单篇论文处理时间 < 3分钟
- GraphRAG识别核心论文准确率 > 80%

---

#### 功能3: Idea生成与选择 (Idea Generator)

**功能描述**: 基于文献分析结果,生成多个创新性研究方向供用户选择。

**用户行为**:
1. 系统分析文献,识别研究空白
2. 生成5-10个候选Idea,每个包含:
   - 标题和描述
   - 新颖性评分
   - 可行性评分
   - 支持证据(相关论文)
   - 预计时间和风险
3. 用户可查看每个Idea的详细信息和证据链
4. 用户选择感兴趣的Idea,或提供反馈让系统优化
5. 支持多轮迭代优化Idea

**核心价值**:
- 克服研究思路固化,发现创新机会
- 评估Idea可行性,避免盲目投入
- 提供证据支持,增强说服力

**技术实现** (基于竞品分析报告):
- **Agentic Tree Search**: 生成多个Idea分支,通过MCTS算法评估每个方向的潜在价值
- **创新策略分类**: 自动识别Idea类型(novel/extension/integration/optimization)
- **GraphRAG空白识别**: 利用引文图谱找到低连接度节点,发现未被充分探索的方向
- **可行性评估**: 综合考虑数据可用性、方法成熟度、预期时间等因素
- **证据链追溯**: 每个Idea必须有至少3篇支持文献,可追溯到原文

**验收标准**:
- Idea新颖性与人类专家评估相关性 > 0.7
- Idea可行性评分准确性 > 75%
- 支持多轮迭代优化
- 响应时间 < 2分钟
- 证据链完整性 > 95%

---

#### 功能4: 实验设计 (Experiment Designer)

**功能描述**: 为选定的研究Idea设计详细实验方案。

**用户行为**:
1. 系统生成实验方案,包含:
   - 研究假设
   - 实验步骤
   - 所需数据和工具
   - 评估指标
2. 专家(用户)审核实验方案
3. 用户可调整参数、添加/删除步骤
4. 系统检查所需资源的可用性
5. 用户确认最终方案

**核心价值**:
- 标准化实验流程,避免遗漏关键步骤
- 复用成熟范式,提高成功率
- 资源预检,避免中途卡壳

**验收标准**:
- 实验方案完整性检查(无遗漏步骤)
- 支持至少3个学科的范式库
- 资源可用性检查准确率 > 90%

---

#### 功能5: 代码执行 (Code Executor)

**功能描述**: 将实验方案转化为可执行代码并在安全沙箱中运行。

**用户行为**:
1. 系统生成Python代码
2. 用户可预览和修改代码
3. 系统在E2B沙箱中执行
4. 实时展示执行日志和中间结果
5. 自动捕获生成的图表和数据文件
6. 如遇错误,系统自动尝试修复

**核心价值**:
- 降低编程门槛,非计算机专业也能做实验
- 安全隔离,避免恶意代码影响
- 自动调试,提高执行成功率

**技术实现** (基于竞品分析报告 - 解决Sakana AI 42%失败率问题):
- **三层自动修复机制**:
  1. **语法错误修复**: 自动检测并修复Python语法错误
  2. **依赖包管理**: 自动安装缺失的包,处理版本冲突
  3. **逻辑错误修复**: 利用错误回溯信息,用DeepSeek R1推理修复逻辑错误
- **技能树复用**: 从向量数据库检索相似任务的成功代码模板
- **LangGraph回溯**: 失败3次后触发回溯到实验设计节点,重新生成方案
- **E2B Sandbox**: 提供隔离的Python环境,2GB内存,2核CPU,30分钟超时
- **代码静态检查**: 执行前检测恶意操作(文件删除、网络请求)

**验收标准** (对标竞品提升):
- 代码执行成功率 > 75% (Sakana V1仅58%)
- 自动修复成功率 > 50%
- 执行时间预测误差 < 30%
- 沙箱隔离有效性(无逃逸风险)
- 平均重试次数 < 2次

---

#### 功能6: 结果分析 (Result Analyzer)

**功能描述**: 分析实验结果,提取科学洞察。

**用户行为**:
1. 系统执行统计分析(t检验、ANOVA等)
2. 自动生成适合的图表(折线图、散点图、热力图等)
3. 展示关键发现,每个发现都有证据支持
4. 与基线和相关研究对比
5. 标记异常数据,提示人工核实
6. 生成结论和局限性说明

**核心价值**:
- 自动化数据分析,避免手工计算错误
- 多角度解读结果,发现潜在洞察
- 与文献对比,增强结论说服力

**验收标准**:
- 统计检验正确率 > 95%
- 图表类型选择合理性 > 85%
- 异常检测召回率 > 80%

---

#### 功能7: 论文撰写 (Paper Writer)

**功能描述**: 基于研究结果撰写符合学术规范的专业文章。

**用户行为**:
1. 系统生成论文大纲
2. 用户可调整章节结构
3. 系统撰写初稿
4. 用户可逐章审阅,提出修改意见
5. 支持迭代优化特定章节
6. 自动管理参考文献和图表编号
7. 导出为LaTeX、Markdown或PDF

**核心价值**:
- 符合学术写作规范,减少格式错误
- 自动引用管理,节省排版时间
- 多格式导出,适配不同期刊要求

**验收标准**:
- 论文结构完整性(无缺失章节)
- 引用格式准确率 > 95%
- 支持至少3种引用格式(APA、IEEE、ACM)
- 字数符合用户要求误差 < 10%

---

#### 功能8: 论文评审 (Paper Reviewer)

**功能描述**: 对生成的论文进行同行评审级别的质量检查。

**用户行为**:
1. 系统执行多维评分(新颖性、正确性、清晰度等)
2. 标记可疑陈述(可能是幻觉)
3. 验证所有引用是否存在
4. 生成评审意见和改进建议
5. 用户可按建议修改论文
6. 支持多轮评审直到满意

**核心价值**:
- 提前发现论文问题,避免审稿被拒
- 幻觉检测,保证学术诚信
- 多维度评分,明确改进方向

**技术实现** (基于竞品分析报告 - 核心质量保障):
- **三层幻觉检测机制**:
  1. **引用验证(Citation Verifier)**:
     - 通过DOI/标题在Semantic Scholar验证论文存在性
     - 检查引用上下文是否准确表述原文观点
     - 检出率目标: > 98%
  2. **数值验证(Numerical Validator)**:
     - 提取论文中所有数值与实验输出对比
     - 容差阈值±0.01,确保数据真实性
     - 捕获"编造的实验结果"
  3. **声明基础化(Claim Grounder)**:
     - 识别所有科学声明
     - 检查每个声明是否有引用或实验数据支持
     - 标记"无根据的断言"

- **对抗性评审(Adversarial Review)**:
  - 使用DeepSeek R1作为严格的审稿人
  - 从NeurIPS评审标准6个维度评分
  - 生成具体的修改建议而非泛泛评价

- **LangGraph条件路由**:
  - 分数≥8.5: 接受(accept)
  - 分数7.0-8.5: 小修(minor_revision)
  - 分数5.0-7.0: 大修(major_revision)
  - 分数<5.0: 拒稿,回溯到Idea生成节点

**验收标准** (对标竞品严格标准):
- 幻觉检出率 > 95% (Elicit标准)
- 引用验证准确率 > 98%
- 评分与人类专家相关性 > 0.6
- 误报率 < 10%
- 平均评审时间 < 5分钟

---

### 3.3 人机交互点设计

系统在4个关键节点引入人工确认:

| 交互点 | 触发时机 | 用户操作 | 系统响应 |
|-------|---------|---------|---------|
| **研究方向确认** | 需求分析后 | 查看/修改研究领域和计划 | 锁定学科领域和工具链 |
| **Idea选择** | Idea生成后 | 选择感兴趣的方向或提供反馈 | 确定研究假设 |
| **实验方案审核** | 实验设计后 | 审核/修改实验方案 | 批准代码执行 |
| **论文修改确认** | 评审后 | 查看建议/确认修改 | 导出最终论文 |

**交互设计原则**:
- 透明化: 展示系统推理过程和证据链
- 可编辑: 所有的AI输出都可以被用户修改
- 可追溯: 记录所有修改历史和决策依据

---

## 4. 用户路径

### 4.1 典型用户旅程: 撰写一篇期刊论文

**用户画像**: 张明,某985高校计算机专业博士研究生,需要发表一篇SCI论文以满足毕业要求。

**阶段1: 项目启动 (Day 1, 10分钟)**

```
1. 张明登录系统,点击"创建新项目"
2. 输入研究主题: "基于自注意力机制的时序预测"
3. 选择文章类型: "期刊论文"
4. 填写约束: 目标期刊IEEE Transactions,字数8000字
5. 系统识别领域: 计算机科学-机器学习
6. 张明确认研究方向,系统开始文献检索
```

**阶段2: 文献调研 (Day 1-2, 2小时)**

```
1. 系统自动检索,找到237篇相关论文
2. 张明调整时间窗口为"近5年",得到89篇
3. 系统自动研读,张明看到进度条和实时统计
4. 张明浏览高度相关的15篇论文的结构化摘要
5. 系统生成知识图谱,张明发现研究脉络
6. 张明确认文献列表,进入Idea生成
```

**阶段3: 研究Idea选择 (Day 2, 30分钟)**

```
1. 系统生成7个候选Idea
2. 张明查看每个Idea的评分和证据
3. 特别关注Idea #3: "多尺度时空注意力网络"
   - 新颖性: 0.82
   - 可行性: 0.75
   - 预计时间: 3周
4. 张明选择Idea #3,系统开始实验设计
```

**阶段4: 实验设计与执行 (Day 3-14, 12天)**

```
1. 系统生成实验方案
2. 张明审核方案,调整评估指标
3. 系统生成Python代码,张明检查后确认
4. 系统在Docker中执行代码(实际运行6小时)
5. 张明实时查看执行日志
6. 系统捕获结果: 5张图表,3个数据文件
7. 自动调试修复2个错误
8. 执行成功,进入结果分析
```

**阶段5: 论文撰写与评审 (Day 15-21, 7天)**

```
1. 系统分析结果,提取5个关键发现
2. 生成论文大纲,张明调整章节顺序
3. 系统撰写初稿(耗时40分钟)
4. 张明逐章审阅,在"讨论"章节提出修改意见
5. 系统迭代优化"讨论"章节
6. 执行论文评审:
   - 总分: 7.8/10
   - 建议: minor revision
   - 发现3个可疑陈述
7. 张明核实后修改2处,保留1处并添加解释
8. 再次评审,得分8.5/10,建议accept
9. 导出LaTeX和PDF格式
```

**阶段6: 投稿准备 (Day 22, 1小时)**

```
1. 张明下载最终论文
2. 系统提供投稿格式检查清单
3. 张明向IEEE Transactions投稿
4. 项目归档,保留完整证据链
```

**总耗时**: 约3周(传统流程需2-3个月)

---

### 4.2 异常路径处理

**场景1: Idea不满意**

```
用户: "这些Idea都不够创新"
系统: 重新生成,增加"前沿增强检索"权重
用户: 仍不满意
系统: 提供手动输入研究空白选项
用户: 输入自定义方向
系统: 基于用户输入生成新Idea
```

**场景2: 代码执行失败**

```
系统: 执行失败,错误: 缺少依赖包
系统: 自动尝试安装依赖
系统: 仍然失败
系统: 请求人工干预
用户: 上传缺失的数据文件
系统: 重新执行,成功
```

**场景3: 评审发现幻觉**

```
系统: 检测到可疑引用: [Smith 2024]
系统: 验证失败: 该论文不存在
系统: 标记为幻觉
用户: 查看上下文,发现是笔误
用户: 修改为正确引用 [Smith 2023]
系统: 重新验证,通过
```

---

## 5. 非功能需求

### 5.1 性能要求

| 指标 | 目标值 | 测量方法 |
|-----|-------|---------|
| **端到端响应时间** | < 4小时 | 从项目创建到论文导出的总时长 |
| **单智能体响应** | < 10分钟 | 各智能体的平均处理时间 |
| **文献检索速度** | < 60秒 | 检索100篇论文的时间 |
| **代码执行效率** | 与手工相当 | 相同任务的执行时间比值 |
| **系统可用性** | 99.5% | 月度正常运行时间比例 |

### 5.2 安全要求

**代码执行安全**:

1. **沙箱隔离**: 所有代码在Docker容器中执行
   - 网络隔离(默认无网络)
   - 资源限制(2GB内存,2核CPU)
   - 文件系统隔离(临时卷)
   - 超时保护(最长30分钟)

2. **代码静态检查**:
   - 检测恶意操作(文件删除、网络请求)
   - 检测敏感操作(系统命令)
   - 阻止可疑代码执行

**数据安全**:

1. **用户数据保护**:
   - 数据加密存储(Redis TLS)
   - 会话数据7天自动过期
   - 支持用户手动删除项目

2. **API安全**:
   - Rate Limiting: 10请求/分钟/IP
   - API Key加密存储
   - 请求日志记录(用于审计)

**学术诚信**:

1. **幻觉检测**:
   - 所有引用必须验证存在性
   - 数值结果必须与实验输出一致
   - 可疑陈述标记供人工核实

2. **原创性保障**:
   - 生成内容查重检测
   - 引用完整性检查
   - 提供完整证据链

### 5.3 可用性要求

**用户界面**:

1. **响应式设计**: 支持桌面、平板访问
2. **实时反馈**: 长时间任务显示进度条
3. **错误提示**: 友好的错误信息和解决建议
4. **引导流程**: 首次使用显示功能引导

**学习曲线**:

- 新用户无需培训即可完成第一个项目
- 提供5分钟视频教程
- 关键操作提供Tooltip提示

**无障碍**:

- 支持键盘导航
- 支持屏幕阅读器
- 色彩对比度符合WCAG 2.1标准

### 5.4 可维护性要求

**代码质量**:

- TypeScript覆盖率 > 90%
- 单元测试覆盖率 > 70%
- ESLint零警告
- 代码审查制度

**监控告警**:

- 实时监控各智能体状态
- 错误日志自动收集
- 关键指标超过阈值触发告警

**版本管理**:

- 语义化版本控制
- 所有论文版本可追溯
- 支持回滚到历史版本

### 5.5 可扩展性要求

**架构设计**:

- 智能体插件化,易于添加新功能
- 支持自定义实验范式库
- 支持自定义论文模板
- API开放,支持第三方集成

**国际化**:

- 首期支持中文
- 架构支持多语言扩展
- 支持中英文混合论文

---

## 6. 技术架构

### 6.1 系统架构图

```mermaid
graph TB
    subgraph "前端层"
        A[Next.js 14 + React]
        B[shadcn/ui组件库]
        C[Tailwind CSS]
    end

    subgraph "API层"
        D[Next.js API Routes]
        E[Rate Limiting中间件]
        F[WebSocket服务<br/>实时交互]
    end

    subgraph "LangGraph编排层"
        G[StateGraph工作流]
        G1[条件路由器]
        G2[人机交互协调器]
        G3[错误处理与重试]
    end

    subgraph "智能体层 (9个核心Agent)"
        H1[Requirements Analyzer<br/>需求分析]
        H2[Literature Retriever<br/>文献检索]
        H3[Paper Reader<br/>深度研读]
        H4[Idea Generator<br/>创新生成]
        H5[Experiment Designer<br/>实验设计]
        H6[Code Executor<br/>代码执行]
        H7[Result Analyzer<br/>结果分析]
        H8[Paper Writer<br/>论文撰写]
        H9[Paper Reviewer<br/>论文评审]
    end

    subgraph "质量保障层"
        Q1[Hallucination Detector<br/>幻觉检测]
        Q2[Citation Verifier<br/>引用验证]
        Q3[Numerical Validator<br/>数值验证]
        Q4[Adversarial Reviewer<br/>对抗评审]
    end

    subgraph "服务层"
        I1[DeepSeek API<br/>Chat + R1]
        I2[Redis集群<br/>会话管理]
        I3[Qdrant向量数据库<br/>长期记忆]
        I4[E2B Sandbox<br/>安全代码执行]
        I5[文献APIs<br/>Semantic Scholar/PubMed/arXiv]
    end

    subgraph "增强模块"
        J1[Iterative RAG<br/>迭代式检索]
        J2[GraphRAG<br/>引文图谱]
        J3[Tree Search<br/>代理树搜索]
        J4[Skill Tree<br/>技能树管理]
        J5[Self-Evolution<br/>自我进化引擎]
    end

    A --> D
    B --> D
    D --> F
    D --> G
    G --> G1
    G --> G2
    G --> G3

    G1 --> H1
    G1 --> H2
    G1 --> H3
    G1 --> H4
    G1 --> H5
    G1 --> H6
    G1 --> H7
    G1 --> H8
    G1 --> H9

    H1 --> I1
    H2 --> I5
    H2 --> J1
    H2 --> J2
    H3 --> I1
    H4 --> I1
    H4 --> J3
    H5 --> I1
    H6 --> I4
    H6 --> J4
    H7 --> I1
    H8 --> I1
    H9 --> I1
    H9 --> Q4

    H8 --> Q1
    Q1 --> Q2
    Q1 --> Q3

    G --> I2
    J4 --> I3
    J5 --> I3

    H9 -.成功案例.-> J5
    J5 -.优化.-> H6
    J5 -.优化.-> H8

    style G fill:#e1f5ff
    style Q1 fill:#ffe1e1
    style J3 fill:#fff4e1
    style J5 fill:#e1ffe1
```

### 6.2 技术栈选型

| 层级 | 技术选型 | 理由 |
|-----|---------|------|
| **前端框架** | Next.js 14 (App Router) | <ul><li>React生态成熟</li><li>服务端渲染提升性能</li><li>前后端一体化开发</li></ul> |
| **类型系统** | TypeScript | <ul><li>类型安全,减少运行时错误</li><li>优秀的IDE支持</li><li>便于团队协作</li></ul> |
| **UI组件库** | shadcn/ui | <ul><li>基于Radix UI,可访问性好</li><li>组件可直接复制代码修改</li><li>样式与Tailwind深度集成</li></ul> |
| **样式方案** | Tailwind CSS | <ul><li>原子化CSS,开发效率高</li><li>打包体积小</li><li>响应式设计便捷</li></ul> |
| **智能体框架** | **LangGraph** | <ul><li>**状态图编排,支持复杂工作流**</li><li>**原生支持循环和条件分支**</li><li>**可视化调试和监控**</li><li>**与LangChain生态无缝集成**</li><li>**支持Agentic Tree Search**</li></ul> |
| **大模型** | DeepSeek Chat/R1 | <ul><li>中文理解能力强</li><li>性价比高(¥1/1M tokens)</li><li>支持结构化输出</li><li>R1模型推理能力强(用于复杂任务)</li></ul> |
| **数据存储** | Redis + ioredis | <ul><li>高性能键值存储</li><li>支持复杂数据结构</li><li>会话管理天然适配</li></ul> |
| **向量数据库** | **Qdrant** | <ul><li>**高性能向量检索**</li><li>**支持混合检索(向量+过滤)**</li><li>**轻量级,易于部署**</li><li>**支持HNSW索引**</li><li>**存储成功轨迹和技能树**</li></ul> |
| **RAG增强** | **LangChain + GraphRAG** | <ul><li>**迭代式RAG提升检索质量**</li><li>**GraphRAG追踪引文关系**</li><li>**Contextual Retrieval减少幻觉**</li></ul> |
| **代码执行** | Docker + E2B Sandbox | <ul><li>成熟的容器技术</li><li>资源隔离效果好</li><li>E2B提供安全的代码执行环境</li></ul> |
| **文献处理** | pdfjs + PyPDF2 + Unstructured | <ul><li>开源免费</li><li>支持多平台</li><li>Unstructured支持复杂文档解析</li></ul> |
| **幻觉检测** | **Grounding + Citation Verification** | <ul><li>**所有声明必须有文献支持**</li><li>**引用自动验证存在性**</li><li>**数值结果与代码输出一致性检查**</li></ul> |
| **部署平台** | Vercel + AWS Lambda | <ul><li>与Next.js深度集成</li><li>零配置部署</li><li>Lambda处理长时任务</li></ul> |

### 6.3 数据模型

**核心实体关系**:

```typescript
// 项目
interface Project {
  id: string;                    // 项目ID
  userId: string;                // 用户ID
  researchTopic: string;         // 研究主题
  paperType: PaperType;          // 文章类型
  domain: Domain;                // 学科领域
  status: ProjectStatus;         // 项目状态
  createdAt: number;             // 创建时间
  updatedAt: number;             // 更新时间
}

// 会话(一次论文生成过程)
interface Session {
  sessionId: string;             // 会话ID
  projectId: string;             // 所属项目
  status: SessionStatus;         // 当前状态
  currentAgent: AgentType;       // 当前执行的智能体
  artifacts: SessionArtifacts;   // 中间产物
  interactionHistory: InteractionRecord[]; // 交互历史
  createdAt: number;
  updatedAt: number;
}

// 智能体执行记录
interface AgentExecution {
  sessionId: string;             // 所属会话
  agentType: AgentType;          // 智能体类型
  input: any;                    // 输入数据
  output: any;                   // 输出数据
  status: 'success' | 'failed';  // 执行状态
  executionTime: number;         // 执行耗时(ms)
  timestamp: number;             // 执行时间戳
}

// 论文版本
interface PaperVersion {
  sessionId: string;             // 所属会话
  version: number;               // 版本号
  content: Paper;                // 论文内容
  wordCount: number;             // 字数
  reviewScore?: number;          // 评审分数
  createdAt: number;
}
```

**Redis数据结构设计**:

```
# 项目数据
project:{projectId} -> Hash
  ├─ userId
  ├─ researchTopic
  ├─ paperType
  ├─ domain
  └─ ...

# 会话数据
session:{sessionId} -> Hash
  ├─ status
  ├─ currentAgent
  ├─ startTime
  ├─ lastUpdate
  └─ ...

# 智能体输出
session:{sessionId}:agent:{agentName} -> Hash
  ├─ input (JSON)
  ├─ output (JSON)
  ├─ status
  └─ timestamp

# 交互记录
session:{sessionId}:interactions -> List
  └─ [{type, response, timestamp}, ...]

# 论文版本
session:{sessionId}:paper_versions -> List
  └─ [{version, content, wordCount, timestamp}, ...]

# 文献缓存
cache:literature:{hashQuery} -> String (JSON)
  └─ 过期时间: 24小时

# 论文结构化缓存
cache:structured:{paperId} -> String (JSON)
  └─ 过期时间: 7天
```

### 6.4 LangGraph智能体编排架构

**核心设计理念**: 基于LangGraph构建状态图驱动的多智能体协作系统,实现动态路由、条件分支和自适应工作流。

#### 6.4.1 LangGraph状态图设计

```python
from langgraph.graph import StateGraph, END
from typing import TypedDict, Annotated, Sequence
import operator

# 定义全局状态
class ResearchState(TypedDict):
    """研究会话的全局状态"""
    session_id: str
    research_topic: str
    paper_type: str
    domain: str

    # 智能体输出
    requirements: dict
    papers: list
    structured_papers: list
    ideas: list
    selected_idea: dict
    experiment_plan: dict
    execution_results: dict
    analysis_results: dict
    paper_draft: dict
    review_results: dict

    # 控制流
    current_step: str
    retry_count: int
    error_log: Annotated[Sequence[str], operator.add]
    human_feedback: dict

    # 质量控制
    hallucination_flags: list
    quality_score: float

# 构建状态图
workflow = StateGraph(ResearchState)

# 添加节点（智能体）
workflow.add_node("requirements_analyzer", requirements_analyzer_node)
workflow.add_node("literature_retriever", literature_retriever_node)
workflow.add_node("paper_reader", paper_reader_node)
workflow.add_node("idea_generator", idea_generator_node)
workflow.add_node("experiment_designer", experiment_designer_node)
workflow.add_node("code_executor", code_executor_node)
workflow.add_node("result_analyzer", result_analyzer_node)
workflow.add_node("paper_writer", paper_writer_node)
workflow.add_node("paper_reviewer", paper_reviewer_node)

# 添加人机交互节点
workflow.add_node("await_idea_selection", await_human_interaction)
workflow.add_node("await_experiment_approval", await_human_interaction)
workflow.add_node("await_paper_review", await_human_interaction)

# 添加条件路由
workflow.add_conditional_edges(
    "requirements_analyzer",
    should_generate_ideas,  # 判断是否需要生成Idea
    {
        "generate_ideas": "literature_retriever",
        "skip_ideas": "experiment_designer"
    }
)

workflow.add_conditional_edges(
    "code_executor",
    check_execution_status,  # 检查代码执行状态
    {
        "success": "result_analyzer",
        "failed": "code_executor",  # 自动重试
        "manual_fix": "await_experiment_approval"  # 需要人工干预
    }
)

workflow.add_conditional_edges(
    "paper_reviewer",
    check_review_score,  # 检查评审分数
    {
        "accept": END,
        "minor_revision": "paper_writer",  # 小修
        "major_revision": "result_analyzer",  # 大修,重新分析
        "reject": "idea_generator"  # 拒稿,重新生成Idea
    }
)

# 设置入口和出口
workflow.set_entry_point("requirements_analyzer")
workflow.set_finish_point("paper_reviewer")

# 编译图
app = workflow.compile()
```

#### 6.4.2 智能体节点实现示例

```python
async def requirements_analyzer_node(state: ResearchState) -> ResearchState:
    """需求分析智能体节点"""
    from langchain_deepseek import ChatDeepSeek
    from langchain_core.prompts import ChatPromptTemplate

    llm = ChatDeepSeek(
        model="deepseek-chat",
        temperature=0.3
    )

    prompt = ChatPromptTemplate.from_messages([
        ("system", """你是科研需求分析专家。分析用户的研究主题并:
        1. 识别学科领域
        2. 提取核心关键词
        3. 判断是否需要生成新Idea（如果主题模糊则需要）
        4. 生成初步研究计划

        以JSON格式返回结果。"""),
        ("user", "研究主题: {topic}\n文章类型: {paper_type}")
    ])

    chain = prompt | llm

    response = await chain.ainvoke({
        "topic": state["research_topic"],
        "paper_type": state["paper_type"]
    })

    requirements = parse_json_response(response.content)

    # 更新状态
    return {
        **state,
        "requirements": requirements,
        "domain": requirements["domain"],
        "current_step": "requirements_analyzer"
    }

async def code_executor_node(state: ResearchState) -> ResearchState:
    """代码执行智能体节点（含自我修复）"""
    from e2b_code_interpreter import CodeInterpreter

    max_retries = 3
    retry_count = state.get("retry_count", 0)

    code = state["experiment_plan"]["code"]

    with CodeInterpreter() as sandbox:
        execution = sandbox.notebook.exec_cell(code)

        if execution.error:
            if retry_count < max_retries:
                # 自动修复
                fixed_code = await auto_fix_code(
                    code,
                    execution.error.traceback
                )

                return {
                    **state,
                    "experiment_plan": {
                        **state["experiment_plan"],
                        "code": fixed_code
                    },
                    "retry_count": retry_count + 1,
                    "error_log": [f"Retry {retry_count + 1}: {execution.error.name}"]
                }
            else:
                # 需要人工干预
                return {
                    **state,
                    "current_step": "code_executor_failed",
                    "error_log": [f"Failed after {max_retries} retries"]
                }
        else:
            # 执行成功
            return {
                **state,
                "execution_results": {
                    "stdout": execution.logs.stdout,
                    "results": execution.results,
                    "charts": [r for r in execution.results if r.png],
                },
                "retry_count": 0,
                "current_step": "code_executor_success"
            }
```

#### 6.4.3 人机交互机制

```python
async def await_human_interaction(state: ResearchState) -> ResearchState:
    """等待人类确认的节点"""
    interaction_type = state["current_step"]

    # 将状态保存到Redis
    await redis.hset(
        f"session:{state['session_id']}:interaction",
        mapping={
            "type": interaction_type,
            "state": json.dumps(state),
            "timestamp": time.time(),
            "status": "awaiting"
        }
    )

    # 发送通知到前端（WebSocket）
    await websocket_manager.send_notification(
        state["session_id"],
        {
            "type": "interaction_required",
            "step": interaction_type,
            "data": extract_interaction_data(state, interaction_type)
        }
    )

    # 阻塞等待用户响应（实际实现中通过回调机制）
    feedback = await wait_for_human_feedback(state["session_id"])

    return {
        **state,
        "human_feedback": feedback,
        "current_step": f"{interaction_type}_completed"
    }

# 条件路由函数
def should_generate_ideas(state: ResearchState) -> str:
    """判断是否需要生成Idea"""
    requirements = state["requirements"]

    # 如果研究主题明确且具体，跳过Idea生成
    if requirements.get("topic_clarity") == "specific":
        return "skip_ideas"
    else:
        return "generate_ideas"

def check_execution_status(state: ResearchState) -> str:
    """检查代码执行状态"""
    if "execution_results" in state and state["execution_results"]:
        return "success"
    elif state.get("retry_count", 0) < 3:
        return "failed"
    else:
        return "manual_fix"

def check_review_score(state: ResearchState) -> str:
    """检查论文评审分数"""
    score = state["review_results"]["overall_score"]

    if score >= 8.5:
        return "accept"
    elif score >= 7.0:
        return "minor_revision"
    elif score >= 5.0:
        return "major_revision"
    else:
        return "reject"
```

#### 6.4.4 流式执行与监控

```python
async def execute_research_workflow(
    session_id: str,
    research_topic: str,
    paper_type: str
) -> AsyncGenerator[dict, None]:
    """流式执行研究工作流"""

    initial_state = ResearchState(
        session_id=session_id,
        research_topic=research_topic,
        paper_type=paper_type,
        current_step="init",
        retry_count=0,
        error_log=[],
        human_feedback={},
        hallucination_flags=[],
        quality_score=0.0
    )

    # 流式执行
    async for event in app.astream(initial_state):
        # 每个节点执行后产生事件
        node_name = event["node"]
        node_output = event["output"]

        # 保存到Redis
        await save_agent_output(session_id, node_name, node_output)

        # 流式返回给前端
        yield {
            "type": "agent_output",
            "agent": node_name,
            "data": node_output,
            "timestamp": time.time()
        }

    # 最终状态
    final_state = event["output"]
    yield {
        "type": "workflow_completed",
        "data": final_state,
        "paper": final_state.get("paper_draft")
    }
```

### 6.5 幻觉检测与质量保障机制

**设计目标**: 解决LLM固有的幻觉问题,确保生成内容的科学准确性和学术诚信。

#### 6.5.1 多层次幻觉检测

```python
class HallucinationDetector:
    """幻觉检测系统"""

    def __init__(self):
        self.citation_verifier = CitationVerifier()
        self.numerical_validator = NumericalValidator()
        self.claim_grounder = ClaimGrounder()

    async def detect(self, paper: Paper) -> HallucinationReport:
        """执行多层次幻觉检测"""

        flags = []

        # 1. 引用验证（必须存在且可访问）
        citation_issues = await self.citation_verifier.verify_all(
            paper.references
        )
        flags.extend(citation_issues)

        # 2. 数值一致性检查
        numerical_issues = await self.numerical_validator.validate(
            paper_content=paper,
            execution_results=paper.metadata.execution_results
        )
        flags.extend(numerical_issues)

        # 3. 声明基础化检查（每个声明必须有证据）
        claim_issues = await self.claim_grounder.check_grounding(
            paper.sections
        )
        flags.extend(claim_issues)

        return HallucinationReport(
            total_flags=len(flags),
            critical_flags=[f for f in flags if f.severity == "critical"],
            warnings=[f for f in flags if f.severity == "warning"],
            confidence_score=self._calculate_confidence(flags)
        )

class CitationVerifier:
    """引用验证器"""

    async def verify_all(self, references: list[Reference]) -> list[Flag]:
        """验证所有引用的真实性"""
        flags = []

        for ref in references:
            # 通过DOI或标题在Semantic Scholar验证
            exists = await self.check_paper_exists(ref)

            if not exists:
                flags.append(Flag(
                    type="non_existent_citation",
                    severity="critical",
                    location=ref.id,
                    message=f"引用不存在: {ref.title}",
                    suggestion="删除或替换为正确引用"
                ))

            # 验证引用上下文是否准确
            if exists:
                accurate = await self.verify_citation_context(ref)
                if not accurate:
                    flags.append(Flag(
                        type="misrepresented_citation",
                        severity="warning",
                        location=ref.id,
                        message=f"引用内容可能被误读: {ref.title}"
                    ))

        return flags

    async def check_paper_exists(self, ref: Reference) -> bool:
        """检查论文是否存在"""
        if ref.doi:
            # 通过DOI验证
            response = await semantic_scholar.get_paper(f"DOI:{ref.doi}")
            return response is not None
        else:
            # 通过标题搜索
            results = await semantic_scholar.search_paper(ref.title)
            return len(results) > 0

class NumericalValidator:
    """数值验证器"""

    async def validate(
        self,
        paper_content: Paper,
        execution_results: dict
    ) -> list[Flag]:
        """验证论文中的数值与实验结果一致"""
        flags = []

        # 提取论文中的所有数值
        paper_numbers = self.extract_numbers_from_paper(paper_content)

        # 提取实验输出的数值
        result_numbers = self.extract_numbers_from_results(execution_results)

        # 对比
        for paper_num in paper_numbers:
            matched = False
            for result_num in result_numbers:
                if abs(paper_num.value - result_num.value) < 0.01:  # 容差
                    matched = True
                    break

            if not matched:
                flags.append(Flag(
                    type="unverified_number",
                    severity="critical",
                    location=paper_num.location,
                    message=f"数值 {paper_num.value} 无法在实验结果中找到对应",
                    suggestion="核实数值来源或重新运行实验"
                ))

        return flags

class ClaimGrounder:
    """声明基础化检查器"""

    async def check_grounding(self, sections: list[PaperSection]) -> list[Flag]:
        """检查每个科学声明是否有文献或实验支持"""
        flags = []

        for section in sections:
            # 提取科学声明
            claims = self.extract_claims(section.content)

            for claim in claims:
                # 检查是否有引用支持
                has_citation = self.has_nearby_citation(claim, section.content)

                # 检查是否有实验数据支持
                has_experiment = self.has_experiment_support(claim)

                if not has_citation and not has_experiment:
                    flags.append(Flag(
                        type="ungrounded_claim",
                        severity="warning",
                        location=f"{section.name}:{claim.position}",
                        message=f"声明缺乏证据支持: {claim.text[:50]}...",
                        suggestion="添加引用或实验数据"
                    ))

        return flags
```

#### 6.5.2 对抗性评审机制

```python
class AdversarialReviewer:
    """对抗性评审智能体"""

    def __init__(self):
        self.reviewer_llm = ChatDeepSeek(
            model="deepseek-reasoner",  # 使用推理能力更强的模型
            temperature=0.1
        )

    async def review(self, paper: Paper) -> ReviewReport:
        """执行严格的同行评审"""

        prompt = ChatPromptTemplate.from_messages([
            ("system", """你是一位严格的学术审稿人。请从以下维度评审论文:

            1. **新颖性** (Novelty): 研究是否有创新点？是否重复前人工作？
            2. **正确性** (Soundness): 方法是否科学？逻辑是否严密？
            3. **清晰度** (Clarity): 表述是否清晰？结构是否合理？
            4. **完整性** (Completeness): 是否缺失关键信息？
            5. **可重复性** (Reproducibility): 实验能否被复现？

            对于每个可疑之处，请标记并说明理由。
            最后给出总分(1-10)和修改建议。"""),
            ("user", "论文内容:\n{paper_content}")
        ])

        chain = prompt | self.reviewer_llm

        response = await chain.ainvoke({
            "paper_content": paper.to_text()
        })

        review = parse_review_response(response.content)

        return ReviewReport(
            overall_score=review["overall_score"],
            novelty_score=review["novelty_score"],
            soundness_score=review["soundness_score"],
            clarity_score=review["clarity_score"],
            completeness_score=review["completeness_score"],
            reproducibility_score=review["reproducibility_score"],
            strengths=review["strengths"],
            weaknesses=review["weaknesses"],
            suggestions=review["suggestions"],
            decision=self._make_decision(review["overall_score"])
        )

    def _make_decision(self, score: float) -> str:
        """基于分数做出决策"""
        if score >= 8.5:
            return "accept"
        elif score >= 7.0:
            return "minor_revision"
        elif score >= 5.0:
            return "major_revision"
        else:
            return "reject"
```

### 6.6 Agentic Tree Search设计

**设计目标**: 借鉴Sakana AI V2,实现非线性的研究路径探索,提高创新性和成功率。

#### 6.6.1 树搜索架构

```python
from dataclasses import dataclass
from typing import List, Optional
import math

@dataclass
class SearchNode:
    """搜索树节点"""
    node_id: str
    parent_id: Optional[str]
    state: ResearchState
    action: str  # 执行的动作
    reward: float  # 奖励分数
    visit_count: int
    children: List['SearchNode']
    is_terminal: bool

class AgenticTreeSearch:
    """智能体树搜索"""

    def __init__(self, exploration_weight: float = 1.414):
        self.exploration_weight = exploration_weight
        self.nodes = {}

    async def search(
        self,
        initial_state: ResearchState,
        max_iterations: int = 100
    ) -> SearchNode:
        """执行MCTS搜索"""

        root = SearchNode(
            node_id="root",
            parent_id=None,
            state=initial_state,
            action="init",
            reward=0.0,
            visit_count=0,
            children=[],
            is_terminal=False
        )

        self.nodes["root"] = root

        for i in range(max_iterations):
            # 1. 选择 (Selection)
            node = self._select(root)

            # 2. 扩展 (Expansion)
            if not node.is_terminal:
                node = await self._expand(node)

            # 3. 模拟 (Simulation)
            reward = await self._simulate(node)

            # 4. 回传 (Backpropagation)
            self._backpropagate(node, reward)

        # 返回最佳路径
        return self._best_child(root)

    def _select(self, node: SearchNode) -> SearchNode:
        """选择最有前景的节点（UCT算法）"""
        while node.children:
            if len(node.children) < self._num_possible_actions(node):
                # 还有未探索的子节点
                return node
            else:
                # 选择UCB值最高的子节点
                node = max(node.children, key=self._ucb_score)
        return node

    def _ucb_score(self, node: SearchNode) -> float:
        """计算UCB分数"""
        if node.visit_count == 0:
            return float('inf')

        parent_visits = self.nodes[node.parent_id].visit_count

        exploitation = node.reward / node.visit_count
        exploration = self.exploration_weight * math.sqrt(
            math.log(parent_visits) / node.visit_count
        )

        return exploitation + exploration

    async def _expand(self, node: SearchNode) -> SearchNode:
        """扩展节点（生成新的研究分支）"""
        # 获取当前状态下可能的动作
        possible_actions = await self._get_possible_actions(node.state)

        # 选择一个未探索的动作
        unexplored_actions = [
            a for a in possible_actions
            if not any(child.action == a for child in node.children)
        ]

        if not unexplored_actions:
            return node

        action = unexplored_actions[0]

        # 执行动作,生成新状态
        new_state = await self._execute_action(node.state, action)

        # 创建子节点
        child = SearchNode(
            node_id=f"{node.node_id}_{len(node.children)}",
            parent_id=node.node_id,
            state=new_state,
            action=action,
            reward=0.0,
            visit_count=0,
            children=[],
            is_terminal=self._is_terminal(new_state)
        )

        node.children.append(child)
        self.nodes[child.node_id] = child

        return child

    async def _simulate(self, node: SearchNode) -> float:
        """模拟执行到终点并计算奖励"""
        state = node.state.copy()

        # 快速模拟（使用启发式策略）
        while not self._is_terminal(state):
            action = await self._heuristic_policy(state)
            state = await self._execute_action(state, action)

        # 计算最终奖励
        return self._evaluate_final_state(state)

    def _backpropagate(self, node: SearchNode, reward: float):
        """回传奖励值"""
        while node:
            node.visit_count += 1
            node.reward += reward
            node = self.nodes.get(node.parent_id)

    async def _get_possible_actions(self, state: ResearchState) -> List[str]:
        """生成可能的动作（研究分支）"""
        current_step = state["current_step"]

        if current_step == "idea_generator":
            # 可以选择不同的Idea
            return [f"select_idea_{i}" for i in range(len(state["ideas"]))]

        elif current_step == "experiment_designer":
            # 可以尝试不同的实验设计
            return ["design_baseline", "design_advanced", "design_hybrid"]

        elif current_step == "code_executor":
            # 可以尝试不同的参数配置
            return ["config_conservative", "config_aggressive", "config_balanced"]

        else:
            return ["continue"]

    async def _execute_action(
        self,
        state: ResearchState,
        action: str
    ) -> ResearchState:
        """执行动作并返回新状态"""
        # 这里调用实际的智能体执行
        # 简化示例
        new_state = state.copy()
        new_state["current_step"] = self._next_step(state["current_step"])
        return new_state

    def _evaluate_final_state(self, state: ResearchState) -> float:
        """评估最终状态的质量"""
        if "review_results" not in state:
            return 0.0

        review = state["review_results"]

        # 综合评分
        score = (
            review["overall_score"] * 0.4 +
            review["novelty_score"] * 0.3 +
            review["soundness_score"] * 0.3
        )

        return score / 10.0  # 归一化到0-1
```

#### 6.6.2 剪枝与回溯机制

```python
class TreePruner:
    """树剪枝器"""

    def prune(self, root: SearchNode, threshold: float = 0.3) -> SearchNode:
        """剪枝低价值分支"""

        def _prune_recursive(node: SearchNode):
            if not node.children:
                return

            # 计算平均奖励
            if node.visit_count > 0:
                avg_reward = node.reward / node.visit_count

                # 移除低于阈值的子节点
                node.children = [
                    child for child in node.children
                    if child.visit_count == 0 or
                       (child.reward / child.visit_count) >= avg_reward * threshold
                ]

            # 递归剪枝子节点
            for child in node.children:
                _prune_recursive(child)

        _prune_recursive(root)
        return root

class Backtracker:
    """回溯管理器"""

    async def backtrack_to(
        self,
        session_id: str,
        target_step: str
    ) -> ResearchState:
        """回溯到指定步骤"""

        # 从Redis获取历史状态
        history = await redis.lrange(
            f"session:{session_id}:state_history",
            0, -1
        )

        # 找到目标状态
        for state_json in reversed(history):
            state = json.loads(state_json)
            if state["current_step"] == target_step:
                # 恢复状态
                await restore_session_state(session_id, state)
                return state

        raise ValueError(f"Target step {target_step} not found in history")
```

### 6.7 自我进化与长期记忆系统

**设计目标**: 实现系统的自我学习能力,通过积累成功经验持续优化性能。

#### 6.7.1 技能树架构

```python
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct

class SkillTree:
    """技能树管理系统"""

    def __init__(self):
        self.qdrant = QdrantClient(url=os.getenv("QDRANT_URL"))
        self._init_collections()

    def _init_collections(self):
        """初始化向量数据库集合"""

        # 成功轨迹集合
        self.qdrant.recreate_collection(
            collection_name="successful_trajectories",
            vectors_config=VectorParams(
                size=1536,  # text-embedding-3-small维度
                distance=Distance.COSINE
            )
        )

        # 代码模板集合
        self.qdrant.recreate_collection(
            collection_name="code_templates",
            vectors_config=VectorParams(
                size=1536,
                distance=Distance.COSINE
            )
        )

        # 论文模板集合
        self.qdrant.recreate_collection(
            collection_name="paper_templates",
            vectors_config=VectorParams(
                size=1536,
                distance=Distance.COSINE
            )
        )

    async def save_successful_trajectory(
        self,
        session_id: str,
        trajectory: dict
    ):
        """保存成功的执行轨迹"""

        # 清洗轨迹（移除敏感信息）
        cleaned = self._clean_trajectory(trajectory)

        # 生成嵌入向量
        embedding = await self._embed_trajectory(cleaned)

        # 存储到Qdrant
        self.qdrant.upsert(
            collection_name="successful_trajectories",
            points=[
                PointStruct(
                    id=session_id,
                    vector=embedding,
                    payload={
                        "session_id": session_id,
                        "domain": trajectory["domain"],
                        "paper_type": trajectory["paper_type"],
                        "research_topic": trajectory["research_topic"],
                        "steps": trajectory["steps"],
                        "quality_score": trajectory["quality_score"],
                        "timestamp": time.time()
                    }
                )
            ]
        )

    async def retrieve_similar_trajectories(
        self,
        query: str,
        domain: str,
        limit: int = 5
    ) -> List[dict]:
        """检索相似的成功轨迹"""

        # 生成查询向量
        query_vector = await self._embed_text(query)

        # 向量检索
        results = self.qdrant.search(
            collection_name="successful_trajectories",
            query_vector=query_vector,
            query_filter={
                "must": [
                    {"key": "domain", "match": {"value": domain}}
                ]
            },
            limit=limit
        )

        return [hit.payload for hit in results]

    async def save_code_template(
        self,
        template_id: str,
        code: str,
        description: str,
        domain: str,
        tags: List[str]
    ):
        """保存代码模板"""

        embedding = await self._embed_text(f"{description}\n{code}")

        self.qdrant.upsert(
            collection_name="code_templates",
            points=[
                PointStruct(
                    id=template_id,
                    vector=embedding,
                    payload={
                        "code": code,
                        "description": description,
                        "domain": domain,
                        "tags": tags,
                        "usage_count": 0,
                        "success_rate": 0.0
                    }
                )
            ]
        )

    async def retrieve_code_templates(
        self,
        task_description: str,
        domain: str,
        limit: int = 3
    ) -> List[dict]:
        """检索代码模板"""

        query_vector = await self._embed_text(task_description)

        results = self.qdrant.search(
            collection_name="code_templates",
            query_vector=query_vector,
            query_filter={
                "must": [
                    {"key": "domain", "match": {"value": domain}}
                ]
            },
            limit=limit,
            score_threshold=0.7  # 相似度阈值
        )

        return [hit.payload for hit in results]
```

#### 6.7.2 实践-学习-提升循环

```python
class SelfEvolutionEngine:
    """自我进化引擎"""

    def __init__(self):
        self.skill_tree = SkillTree()
        self.metrics_tracker = MetricsTracker()

    async def learn_from_session(self, session_id: str):
        """从完成的会话中学习"""

        # 获取会话数据
        session_data = await get_session_data(session_id)

        # 判断是否成功
        if session_data["status"] == "completed":
            quality_score = session_data["review_results"]["overall_score"]

            if quality_score >= 7.5:  # 高质量阈值
                # 提取轨迹
                trajectory = self._extract_trajectory(session_data)

                # 保存成功轨迹
                await self.skill_tree.save_successful_trajectory(
                    session_id,
                    trajectory
                )

                # 提取并保存代码模板
                if "execution_results" in session_data:
                    await self._extract_code_templates(session_data)

                # 更新模板使用统计
                await self._update_template_metrics(session_data)

        # 无论成败都记录指标
        await self.metrics_tracker.record(session_id, session_data)

    async def _extract_code_templates(self, session_data: dict):
        """从成功案例中提取代码模板"""

        code = session_data["experiment_plan"]["code"]
        description = session_data["experiment_plan"]["description"]
        domain = session_data["domain"]

        # 抽象化代码（移除具体值）
        abstracted_code = self._abstract_code(code)

        # 生成模板ID
        template_id = hashlib.md5(abstracted_code.encode()).hexdigest()

        # 保存模板
        await self.skill_tree.save_code_template(
            template_id=template_id,
            code=abstracted_code,
            description=description,
            domain=domain,
            tags=self._extract_tags(code)
        )

    def _abstract_code(self, code: str) -> str:
        """抽象化代码（用占位符替换具体值）"""
        import re

        # 替换具体数值
        code = re.sub(r'\b\d+\.\d+\b', '{FLOAT_VALUE}', code)
        code = re.sub(r'\b\d+\b', '{INT_VALUE}', code)

        # 替换文件路径
        code = re.sub(r'"[^"]+\.(csv|json|txt)"', '"{DATA_FILE}"', code)

        # 替换变量名（保留结构）
        # ...更多抽象化逻辑

        return code
```

### 6.8 RAG策略设计

**设计目标**: 实现高精度的文献检索与信息提取,降低幻觉风险。

#### 6.8.1 迭代式RAG

```python
class IterativeRAG:
    """迭代式检索增强生成"""

    async def retrieve_iteratively(
        self,
        question: str,
        max_iterations: int = 3
    ) -> List[Document]:
        """迭代式检索"""

        all_documents = []
        current_query = question

        for i in range(max_iterations):
            # 执行检索
            docs = await self._retrieve(current_query)
            all_documents.extend(docs)

            # 如果文档足够相关,提前结束
            if self._is_sufficient(docs, question):
                break

            # 生成改进的查询
            current_query = await self._refine_query(
                question,
                docs,
                i + 1
            )

        # 去重和重排
        unique_docs = self._deduplicate(all_documents)
        reranked_docs = await self._rerank(unique_docs, question)

        return reranked_docs

    async def _refine_query(
        self,
        original_question: str,
        retrieved_docs: List[Document],
        iteration: int
    ) -> str:
        """根据检索结果优化查询"""

        prompt = f"""基于原始问题和已检索文档,生成更精确的搜索查询。

原始问题: {original_question}

已检索文档摘要:
{self._summarize_docs(retrieved_docs)}

第{iteration}轮检索。请生成新的搜索查询词,聚焦于:
1. 尚未覆盖的关键概念
2. 更专业的术语
3. 相关的子领域

只返回新的查询词,不要解释。"""

        response = await llm.ainvoke(prompt)
        return response.content.strip()
```

#### 6.8.2 GraphRAG实现

```python
import networkx as nx

class GraphRAG:
    """基于引文图的检索增强"""

    def __init__(self):
        self.citation_graph = nx.DiGraph()

    async def build_citation_graph(
        self,
        seed_papers: List[str]
    ) -> nx.DiGraph:
        """构建引文关系图"""

        # 获取种子论文的引用和被引
        for paper_id in seed_papers:
            paper_data = await semantic_scholar.get_paper(
                paper_id,
                fields="title,citations,references"
            )

            # 添加节点
            self.citation_graph.add_node(
                paper_id,
                title=paper_data["title"],
                year=paper_data.get("year", 0)
            )

            # 添加引用边
            for ref in paper_data.get("references", [])[:50]:  # 限制数量
                ref_id = ref["paperId"]
                self.citation_graph.add_node(ref_id, title=ref["title"])
                self.citation_graph.add_edge(paper_id, ref_id, type="cites")

            # 添加被引边
            for cit in paper_data.get("citations", [])[:50]:
                cit_id = cit["paperId"]
                self.citation_graph.add_node(cit_id, title=cit["title"])
                self.citation_graph.add_edge(cit_id, paper_id, type="cites")

        return self.citation_graph

    def find_influential_papers(
        self,
        top_k: int = 20
    ) -> List[str]:
        """找到最有影响力的论文（基于PageRank）"""

        pagerank_scores = nx.pagerank(self.citation_graph)

        # 按PageRank分数排序
        ranked_papers = sorted(
            pagerank_scores.items(),
            key=lambda x: x[1],
            reverse=True
        )

        return [paper_id for paper_id, score in ranked_papers[:top_k]]

    def find_research_frontier(
        self,
        seed_papers: List[str],
        depth: int = 2
    ) -> List[str]:
        """找到研究前沿（最新的相关论文）"""

        frontier_papers = set()

        for seed in seed_papers:
            # 获取被引论文（后续研究）
            descendants = nx.descendants(self.citation_graph, seed)

            # 过滤最近几年的论文
            current_year = 2025
            for paper_id in descendants:
                year = self.citation_graph.nodes[paper_id].get("year", 0)
                if current_year - year <= 3:  # 最近3年
                    frontier_papers.add(paper_id)

        return list(frontier_papers)

    def find_knowledge_gaps(self) -> List[dict]:
        """识别知识空白（低连接度的子图）"""

        # 找到连接稀疏的节点
        degrees = dict(self.citation_graph.degree())
        low_degree_nodes = [
            node for node, degree in degrees.items()
            if degree < 5
        ]

        # 分析这些节点代表的研究方向
        gaps = []
        for node in low_degree_nodes:
            gaps.append({
                "paper_id": node,
                "title": self.citation_graph.nodes[node]["title"],
                "degree": degrees[node],
                "potential": "under-explored area"
            })

        return gaps
```

---

## 7. 商业模式

### 7.1 定价策略

**阶段1: 免费Beta期 (0-3个月)**

- 目标: 积累种子用户,收集反馈,优化产品
- 策略: 完全免费,限制每月项目数(5个)
- 交换: 用户需填写详细反馈问卷

**阶段2: 基础收费期 (4-12个月)**

| 套餐 | 价格 | 权限 | 目标用户 |
|-----|------|------|---------|
| **免费版** | ¥0/月 | 3个项目/月,基础功能 | 体验用户 |
| **个人版** | ¥99/月 | 20个项目/月,全功能 | 研究生、青年教师 |
| **团队版** | ¥499/月 | 100个项目/月,5人协作 | 实验室、小团队 |
| **机构版** | 面议 | 无限项目,私有化部署 | 高校、企业研究院 |

**阶段3: 企业级服务 (12个月后)**

- 私有化部署: 一次性授权费 ¥50万 + 年度维护费20%
- 按项目付费: ¥500-5000/项目(根据文章类型和复杂度)
- 定制开发: 面议

### 7.2 成本结构

| 成本项 | 月度成本(预估) | 占比 | 说明 |
|-------|--------------|------|------|
| **DeepSeek API** | ¥30,000 | 33% | Chat模型为主,R1用于复杂推理 |
| **E2B Sandbox** | ¥12,000 | 13% | 代码执行环境,按使用量计费 |
| **Qdrant向量数据库** | ¥8,000 | 9% | 自我进化与技能树存储 |
| **Redis Cloud** | ¥5,000 | 5.5% | 会话管理和缓存 |
| **文献API** | ¥10,000 | 11% | Semantic Scholar API配额 |
| **AWS Lambda** | ¥6,000 | 6.5% | 长时任务处理 |
| **Vercel部署** | ¥3,000 | 3% | 前端托管和CDN |
| **运维与监控** | ¥6,000 | 6.5% | Sentry、日志、告警 |
| **营销与推广** | ¥12,000 | 13.5% | 内容营销、社区运营 |
| **总计** | **¥92,000** | 100% | |

**技术栈变化说明**:
- **新增成本**:
  - Qdrant向量数据库(¥8,000): 存储成功轨迹和代码模板
  - E2B Sandbox(¥12,000): 替代自建Docker,更安全便捷
  - AWS Lambda(¥6,000): 处理超长任务,避免Vercel超时
- **成本优化**:
  - DeepSeek替代GPT-4,每月节省约¥50,000
  - 使用Qdrant云服务替代自建向量数据库,节省运维成本

**盈亏平衡点** (更新):
- 假设平均客单价 ¥200/月
- 需要付费用户: ¥92,000 / ¥200 = 460人
- 考虑到免费用户,总注册用户目标: 4,000-6,000人
- 预计达到时间: v1.0发布后6-9个月

**成本弹性**:
- 月活<1000: 成本约¥50,000(基础设施)
- 月活1000-5000: 成本¥70,000-90,000
- 月活5000+: 成本¥100,000+,但收入可覆盖

### 7.3 获客策略

**内容营销**:

- 在知乎、B站发布产品演示视频
- 撰写"AI科研工具"系列文章
- 录制案例教学视频(如"如何用AI完成毕业论文")

**社区运营**:

- 建立微信/Discord用户群
- 定期举办线上研讨会
- 收集用户反馈并快速迭代

**学术合作**:

- 与高校实验室合作,提供免费试用
- 发表产品评测论文,提升学术影响力
- 参加学术会议进行展示

**SEO优化**:

- 针对"论文写作助手"、"文献综述工具"等关键词
- 在学术论坛(如ResearchGate)投放广告

---

## 8. 产品路线图

### 8.1 MVP版本 (v0.1 - Sprint 1-6, 3个月)

**目标**: 完成核心功能,可用性验证

**功能范围**:

- ✅ 9个智能体基础功能
- ✅ 4个人机交互点
- ✅ 支持1-2个学科领域(计算机科学、生物医学)
- ✅ 支持2种文章类型(会议论文、期刊论文)
- ✅ 基础的UI/UX
- ✅ Redis数据持久化
- ✅ Docker代码执行

**验收标准**:

- 端到端成功率 > 60%
- 10个种子用户完成完整流程
- 用户满意度 > 3.5/5.0

### 8.2 v1.0正式版 (Sprint 7-12, +3个月)

**目标**: 产品化,对外收费

**新增功能**:

- ✅ 支持5种文章类型
- ✅ 扩展至5个学科领域
- ✅ 项目管理功能(历史、搜索、标签)
- ✅ 导出多种格式(LaTeX、Markdown、PDF)
- ✅ 用户系统和订阅管理
- ✅ 文档和教程
- ✅ 幻觉检测增强

**验收标准**:

- 端到端成功率 > 75%
- 付费用户 > 100人
- 月活用户 > 1,000人

### 8.3 v2.0增强版 (6个月后)

**新增功能**:

- ✅ 多用户协作(共享项目、评论)
- ✅ 答辩助手(生成PPT、预测问题)
- ✅ 投稿助手(匹配期刊、格式调整)
- ✅ 引用增强(自动补充、多样性检查)
- ✅ 移动端查看

**目标**:

- 付费用户 > 500人
- 月活用户 > 5,000人
- ARR达到 ¥50万

### 8.4 v3.0企业版 (12个月后)

**新增功能**:

- ✅ 私有化部署
- ✅ 定制学科模板
- ✅ 与实验室现有系统集成
- ✅ 企业级SLA保障
- ✅ 审计日志

**目标**:

- 企业客户 > 10家
- ARR达到 ¥200万
- 建立行业影响力

---

## 9. 成功指标

### 9.1 北极星指标

**核心指标**: **月度完成论文数**

- 定义: 每月通过系统成功生成并导出的论文数量
- 目标:
  - MVP: 10篇/月
  - v1.0: 100篇/月
  - v2.0: 1,000篇/月

### 9.2 分阶段指标

**产品指标**:

| 指标 | MVP目标 | v1.0目标 | v2.0目标 |
|-----|---------|---------|---------|
| 端到端成功率 | >60% | >75% | >85% |
| 平均完成时间 | <8小时 | <4小时 | <2小时 |
| 幻觉检出率 | >90% | >95% | >98% |
| 用户满意度(NPS) | >30 | >40 | >50 |

**业务指标**:

| 指标 | MVP目标 | v1.0目标 | v2.0目标 |
|-----|---------|---------|---------|
| 注册用户 | 100人 | 5,000人 | 20,000人 |
| 月活用户 | 30人 | 1,000人 | 5,000人 |
| 付费转化率 | N/A | >5% | >8% |
| 月度收入 | ¥0 | ¥20,000 | ¥100,000 |
| 留存率(D7) | >30% | >40% | >50% |

**质量指标**:

| 指标 | 目标值 | 说明 |
|-----|-------|------|
| **基础质量** | | |
| 需求理解准确率 | >90% | 领域和文章类型识别正确率 |
| 文献检索召回率@10 | >85% | 前10篇包含高度相关论文 |
| 信息抽取F1值 | >85% | 论文结构化信息提取准确性 |
| Idea可行性评分准确率 | >75% | 与人类专家评估的一致性 |
| 代码执行成功率 | >75% | 对标Sakana V1的58%,提升17% |
| 引用验证准确率 | >98% | 避免幻觉引用 |
| **高级质量** | | |
| 幻觉检出率 | >95% | 三层检测(引用+数值+声明) |
| 幻觉误报率 | <10% | 避免过度保守 |
| 评审与专家相关性 | >0.6 | 对抗性评审的准确性 |
| GraphRAG核心论文识别 | >80% | PageRank识别最有影响力论文 |
| 迭代RAG提升率 | >20% | 相比单轮检索的召回提升 |
| **系统性能** | | |
| LangGraph节点成功率 | >90% | 各智能体节点执行成功率 |
| 自动修复成功率 | >50% | 代码执行失败后的修复率 |
| 平均重试次数 | <2次 | 代码执行的平均重试 |
| Tree Search剪枝准确率 | >70% | 正确识别低价值分支 |
| 技能树命中率 | >30% | 成功复用历史代码模板 |
| 向量检索相似度阈值 | >0.7 | Qdrant检索质量阈值 |

**新增技术指标解释**:
- **幻觉检出率**: 竞品分析报告强调的核心质量问题,我们的三层检测机制目标>95%
- **代码执行成功率**: 对标Sakana AI V1的58%,通过三层修复机制和技能树复用达到75%+
- **GraphRAG核心论文识别**: 通过引文图谱PageRank算法识别最有影响力论文的准确率
- **技能树命中率**: 向量数据库中检索到可复用代码模板的成功率,随使用时间增长
- **Tree Search剪枝准确率**: Agentic Tree Search中正确剪枝低价值研究分支的准确性

### 9.3 反馈机制

**用户反馈收集**:

1. **项目完成后**: 自动弹出满意度问卷(5个问题,1分钟完成)
2. **关键节点**: 在人机交互点询问"这次交互是否有帮助?"
3. **月度调研**: 活跃用户每月发送深度调研邮件
4. **用户访谈**: 每周深度访谈2-3位用户

**数据监控**:

- 用户行为埋点(Google Analytics + 自建)
- 错误日志监控(Sentry)
- 性能监控(Vercel Analytics)
- 业务数据看板(Metabase)

**迭代机制**:

- 双周Sprint,每次发布包含用户反馈驱动的改进
- 关键指标周报,团队同步
- 月度回顾,调整路线图

---

## 附录

### A. 专业术语表

| 术语 | 解释 |
|-----|------|
| **Multi-Agent System (MAS)** | 多智能体系统,多个AI智能体协作完成复杂任务 |
| **Human-in-the-Loop** | 人在回路,在AI系统关键节点引入人工决策 |
| **Hallucination** | 幻觉,大模型生成虚假但看似合理的内容 |
| **DTSU** | Discipline-aware Template-based Structured Understanding,学科感知的模板化结构化理解 |
| **RAG** | Retrieval Augmented Generation,检索增强生成 |
| **Tree of Thoughts** | 思维树,一种让AI模型多路径思考的技术 |
| **IMRaD** | Introduction, Methods, Results, and Discussion,标准论文结构 |

### B. 参考文档

1. **AGENTS.md**: 智能体架构详细设计
2. **CLAUDE.md**: 项目配置和代码规范
3. **AI科学家助手竞品分析报告.md**: 市场调研和竞品分析
4. **AI_for_Scientists_内部计划书.md**: 技术方案和评估标准

### C. 风险与应对

| 风险 | 可能性 | 影响 | 应对策略 |
|-----|-------|------|---------|
| **大模型价格波动** | 中 | 高 | 多模型备选方案(Clude、Qwen) |
| **学术伦理争议** | 高 | 高 | 强化人在回路,提供完整证据链,制定使用规范 |
| **大厂竞争** | 中 | 高 | 快速占领垂直市场,建立用户粘性 |
| **技术瓶颈** | 中 | 中 | 分阶段发布,核心功能优先 |
| **用户付费意愿低** | 高 | 高 | Freemium模式,提供不可替代的价值 |

---

**文档变更历史**:

| 版本 | 日期 | 作者 | 变更说明 |
|-----|------|------|---------|
| v1.0.0 | 2025-12-25 | 产品团队 | 初始版本发布 |

---

**审批记录**:

| 角色 | 姓名 | 日期 | 状态 |
|-----|------|------|------|
| 产品负责人 | | | 待审批 |
| 技术负责人 | | | 待审批 |
| 商业负责人 | | | 待审批 |
