# Agent 开发渐进式学习系统 — 开发计划

> **版本**：v2.0
> **日期**：2026-06-23
> **关联文档**：`PRD/agent-dev-roadmap-prd.md`
>
> **整体进度**：阶段 0-4 ✅ 已完成 | 阶段 5-6 ⬜ 待开发

---

## 1. 技术决策总结

### 1.1 已确认的技术选型

| 决策项 | 选择 | 理由 |
|--------|------|------|
| 包管理器 | **pnpm** | 原生 monorepo 支持、硬链接节省磁盘、严格模式防幽灵依赖 |
| TypeScript 模块 | `NodeNext` (ESM) | 与现代 Node.js 生态对齐，注意 import 需带 `.js` 扩展名 |
| 运行时 | `tsx` | 性能优于 ts-node，原生支持 ESM |
| 交互方式（阶段 1-5） | **CLI 命令行** | 最小摩擦，聚焦 Agent 逻辑，避免前端噪音 |
| 交互方式（阶段 6） | CLI + **Markdown 文件输出** | 交付物为 `.md` 周报文件 |
| 前端页面 | **暂不涉及** | PRD §2.2 已明确，所有阶段聚焦 Agent 后端逻辑 |
| 代码注释 | **生成适当的中文注释** | 面向中文开发者，关键逻辑、工具描述、Schema 描述均使用中文注释，降低理解门槛 |

### 1.2 共享模型配置包

`@agent-dev/model-provider` 统一管理所有 LLM 配置，内置 **5 个 Provider**：

| Provider | 厂商 | 默认模型 | 环境变量 Key |
|----------|------|----------|-------------|
| `deepseek` | DeepSeek | `deepseek-chat` | `DEEPSEEK_API_KEY` |
| `openai` | OpenAI / 兼容 | `gpt-4o-mini` | `OPENAI_API_KEY` |
| `qwen` | 通义千问（阿里） | `qwen-plus` | `QWEN_API_KEY` |
| `zhipu` | 智谱 GLM | `glm-4-flash` | `ZHIPU_API_KEY` |
| `moonshot` | Kimi（月之暗面） | `moonshot-v1-8k` | `MOONSHOT_API_KEY` |

**设计原则**：
- 模型包自动加载 `.env`，调用方无需手动 `dotenv.config()`
- 核心函数 `resolveProviderConfig(id, envMap)` 为纯函数，不依赖 `process.env`
- 通过 `MODEL_PROVIDER` 环境变量切换：`deepseek` / `openai` / `qwen` / `zhipu` / `moonshot`

---

## 2. 项目目录结构

```
ts+langgraph/
├── PRD/
│   ├── agent-dev-roadmap-prd.md       # PRD 主文档
│   └── dev-plan.md                    # 本文档（开发计划 + 技术设计）
├── packages/
│   ├── model-provider/                 # ✅ 共享模型配置包
│   │   └── src/
│   │       ├── index.ts               #   统一导出 + 自动加载 env
│   │       ├── env-loader.ts          #   .env 加载器（幂等）
│   │       ├── model-factory.ts       #   模型工厂
│   │       └── providers.ts           #   Provider 预设 + 纯函数
│   ├── phase-1-simple-chat/           # ✅ Day 1-3：简单对话 + 多模型
│   │   └── src/
│   │       └── index.ts               #   主入口（引用 @agent-dev/model-provider）
│   ├── phase-2-tool-agent/            # ✅ Day 4-6：工具调用 Agent
│   │   └── src/
│   │       ├── index.ts               #   ReAct 循环 + CLI 交互
│   │       ├── knowledge-base.ts      #   内置知识库（15 条）
│   │       └── tools/
│   │           ├── index.ts           #   工具统一导出
│   │           ├── calculator.ts      #   计算器工具
│   │           ├── datetime.ts        #   日期时间工具
│   │           └── search.ts          #   搜索模拟工具
│   ├── phase-3-state-graph/           # ✅ Day 7-10：LangGraph 状态图
│   │   └── src/
│   │       ├── index.ts               #   统一入口（参数路由）
│   │       ├── research-summary.ts    #   研究→总结 线性流程
│   │       └── review-cycle.ts        #   写稿→审核→重写 循环流程
│   ├── phase-4-rag-qa/                # ✅ Day 11-13：RAG 知识库问答
│   │   ├── src/
│   │   │   ├── index.ts               #   CLI 交互入口
│   │   │   ├── document-loader.ts     #   文档加载与分割
│   │   │   ├── vector-store.ts        #   向量存储管理（含自研 KeywordStore）
│   │   │   └── qa-chain.ts            #   RAG 问答链
│   │   └── docs/
│   │       └── sample.txt             #   示例文档
│   ├── phase-5-multi-agent/           # ⬜ Day 14-17：多 Agent 协作
│   └── phase-6-automation/            # ⬜ Day 18-22：实战自动化工作流
├── package.json                       # workspace root
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .env.example
└── .gitignore
```

---

## 3. 阶段 0：工程基础设施 ✅ 已完成

### 3.1 任务清单

- [x] 创建根 `package.json`（pnpm workspace 根）
- [x] 创建 `pnpm-workspace.yaml`
- [x] 创建 `tsconfig.base.json`
- [x] 创建 `.env.example`（含多模型配置）
- [x] 创建 `.gitignore`
- [x] 创建 `@agent-dev/model-provider` 共享模型配置包（4 个源文件）

### 3.2 `.env`（支持多模型）

```ini
# 可选值: deepseek | openai | qwen | zhipu | moonshot
MODEL_PROVIDER=deepseek

# --- DeepSeek ---
DEEPSEEK_API_KEY=sk-your-deepseek-key
DEEPSEEK_BASE_URL=https://api.deepseek.com

# --- OpenAI ---
OPENAI_API_KEY=sk-your-openai-key
OPENAI_BASE_URL=https://api.openai.com/v1

# --- 通义千问 ---
QWEN_API_KEY=sk-your-qwen-key

# --- 智谱 GLM ---
ZHIPU_API_KEY=your-zhipu-key

# --- Kimi（月之暗面）---
MOONSHOT_API_KEY=sk-your-moonshot-key
```

### 3.3 根 `package.json`

```json
{
  "name": "agent-dev-roadmap",
  "private": true,
  "scripts": {
    "dev": "pnpm -r dev",
    "build": "pnpm -r build"
  }
}
```

### 3.4 `pnpm-workspace.yaml`

```yaml
packages:
  - "packages/*"
```

---

## 4. 阶段 1：简单对话 + 多模型支持 ✅ 已完成

**工期**：2 天（已完成）
**核心概念**：ChatModel、消息格式、流式响应、多 Provider

### 4.0 共享模型配置包 ✅ 已实现

阶段 1 使用共享包 `@agent-dev/model-provider`：

该共享包提供：
- `createModel(options?)` — 统一模型工厂函数
- `getProviderConfig()` — 从 `process.env` 读取当前 Provider 配置
- `resolveProviderConfig(id, envMap)` — 纯函数，接受显式 env 映射
- `listProviders()` — 列出所有可用 Provider
- `loadEnv(path?)` — 加载 `.env` 文件（幂等），通过 `pnpm-workspace.yaml` 自动定位根目录

模型包入口自动调用 `ensureEnvLoaded()`，调用方直接 `import { createModel }` 即可。

### 4.1 实现概要

**`src/index.ts`**（~50 行）：
- 使用 `createModel()` 获取流式模型实例
- `readline` CLI 交互式多轮对话
- 消息历史管理：`HumanMessage` / `SystemMessage` / `AIMessage`
- 流式输出，逐字打印
- 输入 `exit` 退出

---

## 5. 阶段 2：工具调用 Agent ✅ 已完成

**工期**：3 天（已完成）
**核心概念**：Tool 定义、ReAct 模式、Agent 决策循环、多 Provider 复用

### 5.1 功能需求映射

| 需求 ID | 功能描述 | 验收标准 |
|---------|---------|---------|
| F2-01 | 计算器工具 | Agent 能准确计算用户给出的数学表达式 |
| F2-02 | 日期时间工具 | Agent 能返回当前日期、时间、星期 |
| F2-03 | 搜索模拟工具 | Agent 能查询内置知识库并返回结果 |
| F2-04 | 工具自动选择 | 用户提问后 Agent 自行判断调用哪个工具 |
| F2-05 | 多工具链式调用 | 一个问题可触发多个工具调用 |
| F2-06 | 工具错误处理 | 工具调用失败时给出友好错误提示 |
| F2-07 | ReAct 推理过程可见 | `verbose: true` 打印中间推理步骤 |

### 5.2 架构决策

#### 决策 1：手写 ReAct 循环（非 AgentExecutor）

**选择**：手写 ReAct 循环，不使用 LangChain 内置 `AgentExecutor`。

**理由**：
- LangChain.js `AgentExecutor` 在 v0.3+ 中 API 变动大，对中文支持不稳定
- 手写循环代码约 80-100 行，完全透明可控，符合"学习透明度"原则
- 阶段 3 将引入 LangGraph StateGraph，手写循环 → 状态图的过渡更自然
- 每一轮推理步骤可自定义打印，便于调试和理解

**ReAct 循环核心流程**：
```
用户输入 → model.bindTools(tools).invoke(messages)
  → 有 tool_calls? → 执行工具 → 追加 ToolMessage → 再次 invoke
  → 无 tool_calls? → 输出最终回复
```

**关键实现要点**：
- while 循环限制最大 10 轮，防止死循环
- 每轮打印 `🔧 [工具调用]` / `🤔 [推理]` / `💬 [最终回复]` 日志
- `bindTools()` 需要 `@langchain/core` 版本 >= 0.3.x

#### 决策 2：`tool()` 工厂函数 + Zod Schema

**选择**：使用 `tool()` 工厂函数定义工具，搭配 Zod 定义参数 Schema。

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";

const calculator = tool(
  async ({ expression }) => {
    // 安全计算逻辑
    return String(Function(`"use strict"; return (${expression})`)());
  },
  {
    name: "calculator",
    description: "计算数学表达式，支持 + - * / () 和基本数学函数",
    schema: z.object({
      expression: z.string().describe("数学表达式，如 '2 + 3 * 4'"),
    }),
  }
);
```

**理由**：
- 代码简洁（每个工具 ~20 行），类型安全
- Zod schema 自动转为 OpenAI function calling 的 JSON Schema
- 优于 `DynamicStructuredTool` 类的冗长写法

#### 决策 3：模型参数 `temperature: 0`

工具调用需要确定性行为，不需要创造性。所有阶段 2 的模型调用统一使用：
```typescript
const model = createModel({ temperature: 0 });
```

#### 决策 4：错误处理策略

工具错误返回**结构化提示**，而非直接抛异常，让模型能读懂并自我纠正：

```typescript
try {
  return computeResult(args);
} catch (error) {
  return JSON.stringify({
    error: true,
    message: `执行失败：${error.message}`,
    hint: "请确保参数格式正确。正确示例：'2 + 3 * (4 - 1)'",
  });
}
```

模型看到 ToolMessage 中的错误信息后，会自动调整参数重试。

### 5.3 三个工具详细设计

#### 5.3.1 计算器工具（`calculator.ts`）

| 属性 | 值 |
|------|-----|
| **名称** | `calculator` |
| **描述** | 计算数学表达式，支持四则运算、括号、幂运算、sqrt 等 |
| **参数** | `expression: string` — 数学表达式 |
| **安全策略** | `new Function()` 沙箱 + 正则白名单校验（只允许数字、运算符、Math 函数） |
| **错误处理** | 非法表达式 → 返回错误 JSON + 示例 |

```
示例调用：
  ✅ "计算 2 + 3 * 4" → 调用 calculator({ expression: "2 + 3 * 4" }) → "14"
  ❌ "计算 rm -rf /" → 正则拦截 → 返回错误提示
```

#### 5.3.2 日期时间工具（`datetime.ts`）

| 属性 | 值 |
|------|-----|
| **名称** | `get_datetime` |
| **描述** | 获取当前日期、时间、星期、时区信息 |
| **参数** | `query: string` — 查询类型，可选值：`"date"` / `"time"` / `"weekday"` / `"full"` |
| **返回** | JSON 包含 `date`、`time`、`weekday`、`timezone` 等字段 |

```
示例调用：
  ✅ "今天几号" → 调用 get_datetime({ query: "date" }) → { date: "2026-06-23", ... }
  ✅ "现在几点，星期几" → 调用 get_datetime({ query: "full" }) → { date, time, weekday }
```

#### 5.3.3 搜索模拟工具（`search.ts` + `knowledge-base.ts`）

| 属性 | 值 |
|------|-----|
| **名称** | `search_knowledge` |
| **描述** | 在技术知识库中搜索相关内容 |
| **参数** | `keyword: string` — 搜索关键词 |
| **数据源** | 内置 10-15 条技术概念 key-value 映射 |
| **搜索策略** | 关键词匹配 + 分词部分匹配，找不到时返回"未收录"提示 |

**知识库内容示例**（`knowledge-base.ts`）：
```typescript
export const KNOWLEDGE_BASE: Record<string, string> = {
  "langchain": "LangChain 是一个用于构建 LLM 应用的开源框架...",
  "langgraph": "LangGraph 是 LangChain 的扩展，用于构建有状态的 Agent 工作流...",
  "react pattern": "ReAct（Reasoning + Acting）是一种 AI 推理模式...",
  "function calling": "Function Calling 是 LLM 调用外部工具的能力...",
  // ... 10-15 条
};
```

### 5.4 文件结构

```
packages/phase-2-tool-agent/
├── package.json              # workspace 依赖
├── tsconfig.json             # 继承 base
├── src/
│   ├── index.ts              # 主入口（ReAct 循环 + CLI 交互）
│   ├── knowledge-base.ts     # 内置知识库数据
│   └── tools/
│       ├── index.ts          # 工具统一导出（tools 数组）
│       ├── calculator.ts     # 计算器工具
│       ├── datetime.ts       # 日期时间工具
│       └── search.ts         # 搜索模拟工具
```

### 5.5 文件说明

| 文件 | 行数估算 | 说明 |
|------|---------|------|
| `src/index.ts` | ~120 行 | CLI 交互 + ReAct 主循环 + verbose 日志 |
| `src/knowledge-base.ts` | ~40 行 | 技术知识库 key-value 数据 |
| `src/tools/calculator.ts` | ~35 行 | 计算器工具定义 + 安全校验 |
| `src/tools/datetime.ts` | ~30 行 | 日期时间工具定义 |
| `src/tools/search.ts` | ~40 行 | 搜索模拟工具定义 + 匹配逻辑 |
| `src/tools/index.ts` | ~10 行 | 统一导出 `tools` 数组 |

### 5.6 关键技术决策汇总

| 决策项 | 选择 | 理由 |
|--------|------|------|
| Agent 循环 | **手写 ReAct 循环** | 透明、可控、过渡到 LangGraph 更自然 |
| 工具定义 | **`tool()` 工厂函数 + Zod** | 代码简洁、类型安全 |
| 模型参数 | **`temperature: 0`** | 工具调用需要确定性 |
| 错误处理 | **结构化 JSON 错误 + 提示** | 模型能读懂并自我纠正 |
| 推理展示 | **`verbose: true` 日志** | 打印 tool_call 入参、工具返回 |
| 循环上限 | **最多 10 轮** | 防止无限循环 |
| 计算器安全 | **`new Function()` 沙箱 + 正则** | 白名单校验表达式 |

### 5.7 技术风险与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| 模型不调用工具 | 中 | 高 | System Prompt 明确写"你可以使用工具"；选择 function calling 能力强的模型（deepseek-chat、gpt-4o-mini） |
| 工具参数格式错误 | 中 | 中 | Zod schema 描述写清楚；错误时返回格式提示帮助自纠正 |
| 计算器安全问题 | 低 | 高 | `new Function()` + 正则白名单，拒绝非数学表达式 |
| 搜索匹配太弱 | 中 | 低 | 分词 + 部分匹配；找不到时诚实告知"暂未收录" |
| 循环死锁 | 低 | 中 | 硬限制最多 10 轮，超出强制退出 |

### 5.8 3 天实施计划

| 天 | 任务 | 产出 | 验收标准 |
|----|------|------|---------|
| **Day 1** | 搭建包结构 + 定义 3 个工具 | calculator / datetime / search 可独立测试 | 每个工具函数单元测试通过 |
| **Day 2** | 实现 ReAct 循环 + 自动选工具 + verbose 日志 | 完整 Agent 循环跑通 | 单问题触发正确的工具调用 |
| **Day 3** | 链式调用 + 错误处理 + 打磨 CLI 交互 | 全部 F2-01~F2-07 需求 | "今天几号 + 100*25 等于多少" 同时触发两个工具 |

### 5.9 CLI 交互设计

沿用阶段 1 的 `readline` 多轮对话模式，增强部分：

```
🤖 工具调用 Agent 已就绪
   可用工具：calculator, get_datetime, search_knowledge
   输入 'exit' 退出，输入 'tools' 查看工具详情

👤 你：今天星期几？帮我算一下 123 * 456
🔧 [工具调用] → get_datetime({ query: "weekday" })
📥 [工具返回] → { weekday: "星期二", date: "2026-06-23" }
🔧 [工具调用] → calculator({ expression: "123 * 456" })
📥 [工具返回] → "56088"
💬 [最终回复] 今天是 2026年6月23日星期二，123 × 456 = 56088。

👤 你：exit
👋 再见！
```

### 5.10 package.json 依赖

```json
{
  "name": "@agent-dev/phase-2-tool-agent",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts"
  },
  "dependencies": {
    "@agent-dev/model-provider": "workspace:*",
    "@langchain/core": "^0.3.0",
    "@langchain/openai": "^0.4.0",
    "langchain": "^0.3.0",
    "zod": "^3.23.0"
  }
}
```

---

## 6. 阶段 3：LangGraph 状态图 ✅ 已完成

**工期**：4 天（已完成）
**核心概念**：StateGraph、节点、边、条件分支、循环
**设计文档原始来源**：`PRD/phase-3-langgraph-design.md`（已合并至此处）

### 6.1 需求映射

| 需求 ID | 功能 | 验收标准 |
|---------|------|---------|
| F3-01 | 研究→总结 双节点流程 | 输入主题，先研究再总结，两个节点依次执行 |
| F3-02 | 状态在节点间正确传递 | research 输出 → summary 输入 |
| F3-03 | 写稿→审核→重写 循环 | 审核不通过时自动回到写稿节点 |
| F3-04 | 最大重试次数限制 | 重写 3 次后强制结束 |
| F3-05 | 条件路由 | 评分 >= 7 通过，< 7 重写 |
| F3-06 | CLI 参数选择流程 | `pnpm dev -- research` / `pnpm dev -- review` |

### 6.2 关键技术决策

| 决策项 | 选择 | 理由 |
|--------|------|------|
| 模型创建 | `createModel()` from `@agent-dev/model-provider` | 复用共享包，支持多 Provider 切换 |
| 环境变量 | 无需手动加载（model-provider 自动处理） | 简化代码 |
| 消息类型 | `@langchain/core/messages` | 新版 API |
| 图入口/出口 | `START` / `END` 常量 | LangGraph v1.x 推荐写法 |
| langgraph 版本 | `^1.0.0` | 使用最新稳定版 |
| 模块系统 | 纯 ESM，import 带 `.js` 后缀 | 与现有项目保持一致 |

### 6.3 两个流程的温度参数

| 流程 | 节点 | temperature | 理由 |
|------|------|------------|------|
| research-summary | research | 0.7 | 研究需要创造性 |
| research-summary | summary | 0.3 | 总结需要精准 |
| review-cycle | writeDraft | 0.7 | 写作需要创造性 |
| review-cycle | review | 0.2 | 审核需要一致性 |

不同节点使用不同温度参数，由每个节点函数内部各自调用 `createModel({ temperature: X })`。

### 6.4 项目结构

```
packages/phase-3-state-graph/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts               # 统一入口（CLI 参数路由）
│   ├── research-summary.ts    # 研究→总结 线性流程
│   └── review-cycle.ts        # 写稿→审核→重写 循环流程
```

### 6.5 流程 1：研究→总结（`research-summary.ts`）

#### 状态定义（`Annotation.Root`）

使用 `Annotation.Root()` 定义共享状态，每个字段声明 `reducer: (_, update) => update`（覆盖语义）：

| 字段 | 类型 | 说明 |
|------|------|------|
| `topic` | `string` | 输入：研究主题 |
| `researchResult` | `string` | 中间产物：研究结果 |
| `summary` | `string` | 最终产物：总结 |

#### 图结构（线性）

```
START → research → summary → END
```

纯线性，3 条普通边（`addEdge`），无条件分支。

#### 节点设计

| 节点 | 输入状态 | 输出状态 | 模型温度 |
|------|---------|---------|---------|
| `research` | `topic` | `researchResult` | 0.7 |
| `summary` | `researchResult` | `summary` | 0.3 |

- **research 节点**：System Prompt 研究员角色，生成 3-5 个关键要点
- **summary 节点**：System Prompt 总结专家角色，提炼 3 条核心要点

### 6.6 流程 2：写稿→审核→重写（`review-cycle.ts`）

#### 状态定义

| 字段 | 类型 | 作用 |
|------|------|------|
| `topic` | `string` | 输入主题 |
| `draft` | `string` | 当前草稿内容 |
| `score` | `number` | 审核评分 (1-10) |
| `feedback` | `string` | 审核意见/改进建议 |
| `retryCount` | `number` | 已重试次数 |

#### 图结构（条件循环）

```
START → writeDraft → review ─┬─ (score >= 7) ──→ END
                              ├─ (retry >= 3) ──→ END
                              └─ (否则) ────→ writeDraft (循环)
```

#### 节点设计

| 节点 | 输入状态 | 输出状态 | 模型温度 |
|------|---------|---------|---------|
| `writeDraft` | `topic`, `feedback`, `retryCount` | `draft`, `retryCount` | 0.7 |
| `review` | `draft` | `score`, `feedback` | 0.2 |

- **writeDraft 节点**：首次根据 `topic` 生成 200-300 字技术短文；重写时额外传入 `feedback` 修改
- **review 节点**：System Prompt 输出固定格式 `评分：X/10\n意见：...`，用正则 `/(\d+)\/10/` 提取评分

#### 条件路由函数

```typescript
function routeAfterReview(state: State): string {
  const MAX_RETRIES = 3;
  if (state.score >= 7) return END;           // 审核通过
  if (state.retryCount >= MAX_RETRIES) return END;  // 达上限，强制结束
  return "writeDraft";                         // 否则重写
}
```

### 6.7 统一入口（`index.ts`）

通过 CLI 参数切换流程：`pnpm dev -- research` 或 `pnpm dev -- review`。

### 6.8 关键技术要点

- 节点函数返回**部分状态对象**（只含更新的字段）
- 条件边路由函数返回节点名或 `END` 常量
- `typeof MyState.State` 获取 TypeScript 类型
- `compile().invoke(input)` 返回完整最终状态
- 在 `main()` 中统一 catch 异常

---

## 7. 阶段 4：RAG 知识库问答 ✅ 已完成

**工期**：3 天（已完成）
**核心概念**：文档分割、Embedding、向量存储、RAG Chain
**设计文档原始来源**：`PRD/phase-4-rag-qa-design.md`（已合并至此处）

### 7.1 需求映射

| 需求 ID | 功能 | 验收标准 |
|---------|------|---------|
| F4-01 | 文档分块（Chunking） | 长文本按语义分割为 500 字片段，50 字重叠 |
| F4-02 | 文本向量化 | 使用 `text-embedding-3-small` 生成 embedding |
| F4-03 | 内存向量存储 | 向量存储在内存中，支持相似度检索 |
| F4-04 | 基于文档的问答 | 问题命中知识库时，基于相关片段生成回答 |
| F4-05 | 未知问题降级 | 知识库无相关内容时明确回复"未找到相关信息" |
| F4-06 | 检索 Top-K 可配置 | 默认检索最相关的 3 个片段 |

### 7.2 核心流程

```
文档 → 分割(Chunking) → 向量化(Embedding) → 存储(VectorStore)
                                                    ↓
用户问题 → 向量化 → 相似度检索 → 相关片段 → LLM 生成回答
```

### 7.3 关键技术决策

| 决策项 | 选择 | 理由 |
|--------|------|------|
| Vector Store | `MemoryVectorStore` | 纯 Demo，无需外部依赖 |
| Embedding 模型 | `text-embedding-3-small`（OpenAI） | DeepSeek 不提供 Embedding API |
| 文档分割器 | `RecursiveCharacterTextSplitter` | 支持中文分隔符，语义分割效果好 |
| 对话模型 | `createModel()` from `@agent-dev/model-provider` | 复用共享包 |
| 降级方案 | 自研 `KeywordStore`（中文 unigram+bigram+英文分词） | Embedding API 不可用时自动降级 |

### 7.4 ⚠️ 多模型混合使用

**DeepSeek 不提供 Embedding API**，阶段 4 混合使用两个 Provider：

```typescript
// 对话模型用 DeepSeek（或其他 Provider）
const chatModel = createModel({ temperature: 0.3 });

// Embedding 模型必须用 OpenAI
const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
  configuration: { apiKey: process.env.OPENAI_API_KEY },
});
```

**教学点**：展示如何在同一项目中混合使用不同 Provider。

### 7.5 文档分割策略

| 参数 | 值 | 说明 |
|------|-----|------|
| chunkSize | 500 | 每个片段最大 500 字符 |
| chunkOverlap | 50 | 相邻片段重叠 50 字符，保持语义连贯 |
| 分隔符 | `["\n\n", "\n", "。", "！", "？", "；", " ", ""]` | 中文友好 |

### 7.6 检索策略

| 参数 | 默认值 | 说明 |
|------|--------|------|
| topK | 3 | 返回最相关的 3 个片段 |
| 相似度阈值 | 0.5 | 低于此分数视为不相关（可选降级） |

### 7.7 项目结构

```
packages/phase-4-rag-qa/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts               # 统一入口（CLI 交互）
│   ├── document-loader.ts     # 文档加载与分割
│   ├── vector-store.ts        # 向量存储管理（核心模块，~10KB）
│   └── qa-chain.ts            # RAG 问答链
└── docs/                      # 示例文档
    └── sample.txt
```

### 7.8 文件职责

| 文件 | 说明 |
|------|------|
| `src/index.ts` | CLI 交互入口：文档加载 → 向量存储初始化 → 问答循环 |
| `src/document-loader.ts` | `RecursiveCharacterTextSplitter` 分割；`loadAndSplitDocument()` + `splitText()` |
| `src/vector-store.ts` | **核心模块**：多 Provider Embedding（智谱/OpenAI 自动检测）+ 自研 `KeywordStore` 降级方案；`similaritySearch` + `similaritySearchWithScore` |
| `src/qa-chain.ts` | RAG 问答链：检索 → 格式化 → Prompt 模板 → LLM 生成；含 `askQuestion` + `askQuestionWithFallback`（带分数阈值降级） |

### 7.9 未知问题降级策略

```typescript
// 方案 1: 检查检索结果数量
if (relevantDocs.length === 0) return "未找到相关信息";

// 方案 2: 检查最高相似度分数（需启用 score 返回）
const results = await vectorStore.similaritySearchWithScore(query, topK);
if (maxScore < 0.5) return "未找到相关信息";
```

### 7.10 关键技术要点

- 文档分割粒度通过 `chunkSize`/`chunkOverlap` 控制
- Embedding 维度：`text-embedding-3-small` = 1536 维
- 自研 `KeywordStore` 零依赖关键词搜索引擎，支持中文 bigram 分词 + 得分算法
- 优雅降级：Embedding API 不可用时自动切换关键词匹配

---

## 8. 阶段 5：多 Agent 协作

**工期**：4 天
**核心概念**：SubGraph、Agent 通信、角色分工

### 8.1 文档修正

原实施计划中运行命令写为 `npm run dev`，需修正为 `pnpm dev`。

### 8.2 文件清单

| 文件 | 说明 |
|------|------|
| `src/index.ts` | 组装管道式流程 |
| `src/agents/types.ts` | 共享状态定义 |
| `src/agents/pm-agent.ts` | 产品经理 Agent |
| `src/agents/dev-agent.ts` | 开发者 Agent |
| `src/agents/reviewer-agent.ts` | 审查者 Agent |

---

## 9. 阶段 6：实战自动化工作流

**工期**：5 天
**核心概念**：全流程集成、持久化、错误处理、生产化

### 9.1 文件清单

| 文件 | 说明 |
|------|------|
| `src/index.ts` | 组装完整工作流 |
| `src/state.ts` | 全局状态定义 |
| `src/nodes/collector.ts` | 收集节点 |
| `src/nodes/analyzer.ts` | 分析节点 |
| `src/nodes/writer.ts` | 写作节点 |
| `src/nodes/reviewer.ts` | 审核节点 |
| `src/nodes/formatter.ts` | 格式化 + 文件持久化 |

### 9.2 错误处理增强

原 `formatterNode` 的 `fs.writeFileSync` 缺少 try-catch，需增强：

```typescript
try {
  fs.writeFileSync(filepath, finalReport, "utf-8");
  console.log(`✅ [格式化] 报告已保存: ${filepath}`);
} catch (error) {
  console.error(`❌ [格式化] 保存失败: ${error}`);
  // 降级：至少打印到控制台
  console.log("📄 报告内容:\n" + finalReport);
}
```

---

## 10. 里程碑与排期

| 里程碑 | 交付物 | 计划日期 | 状态 | 关键验收标准 |
|--------|--------|---------|------|-------------|
| M0 | 工程环境搭建 + 多模型框架 | Day 1 | ✅ 完成 | `pnpm install` 成功，多 Provider 切换正常 |
| M1 | 流式对话机器人 | Day 3 | ✅ 完成 | DeepSeek / OpenAI 下均能流式对话 |
| M2 | ReAct Agent 自主调用工具 | Day 6 | ✅ 完成 | 自动选择工具，多工具链式调用 |
| M3 | StateGraph 条件分支 + 循环 | Day 10 | ✅ 完成 | 研究→总结 和 审核循环 两个流程均跑通 |
| M4 | RAG 文档问答系统 | Day 13 | ✅ 完成 | 命中文档时基于文档回答，未命中时明确告知 |
| M5 | 多 Agent 协作 | Day 17 | ⬜ 待开发 | PM → Dev → Reviewer 管道输出 |
| M6 | 智能技术周报生成器 | Day 22 | ⬜ 待开发 | 5 步流程自动执行，产出 `.md` 文件 |

---

## 11. 风险与缓解

| 风险 | 缓解措施 |
|------|---------|
| DeepSeek API 偶发不可用 | 提供 OpenAI 兼容开关，`MODEL_PROVIDER=openai` 一键切 |
| RAG 阶段 DeepSeek 无 Embedding | 混合使用：对话用 DeepSeek，Embedding 用 OpenAI |
| pnpm 幽灵依赖误用 | 所有子包显式声明依赖，CI 可加 `pnpm --strict-peer-dependencies` |
| LangChain API 变动 | 锁定 `^` 版本范围，定期回归测试 |

---

> **下一步**：按此计划从阶段 0 开始逐阶段实施，每完成一个阶段提交 Git commit。
