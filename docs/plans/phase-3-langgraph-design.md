# 阶段 3：LangGraph 状态图 — 技术设计文档

> **版本**：v1.0
> **日期**：2026-06-23
> **状态**：设计中
> **前置依赖**：阶段 0、1、2 已完成；`@agent-dev/model-provider` 已可用

---

## 1. 目标与范围

### 1.1 核心目标

掌握 LangGraph.js 状态图编排，实现**线性流程**和**条件循环**两种模式。

### 1.2 需求映射（来自 PRD §5.4）

| 需求 ID | 功能 | 验收标准 |
|---------|------|---------|
| F3-01 | 研究→总结 双节点流程 | 输入主题，先研究再总结，两个节点依次执行 |
| F3-02 | 状态在节点间正确传递 | research 输出 → summary 输入 |
| F3-03 | 写稿→审核→重写 循环 | 审核不通过时自动回到写稿节点 |
| F3-04 | 最大重试次数限制 | 重写 3 次后强制结束 |
| F3-05 | 条件路由 | 评分 >= 7 通过，< 7 重写 |
| F3-06 | CLI 参数选择流程 | `pnpm dev -- research` / `pnpm dev -- review` |

### 1.3 核心概念

```
StateGraph → 定义节点 → 连接边（普通边 + 条件边）→ 编译 → invoke
```

---

## 2. 技术决策

### 2.1 与旧版计划的关键差异

| 项目 | 旧版计划 | 本次设计 | 理由 |
|------|---------|---------|------|
| 模型创建 | `new ChatOpenAI(...)` 硬编码 | `createModel()` from `@agent-dev/model-provider` | 复用共享包，支持多 Provider 切换 |
| 环境变量 | `import "dotenv/config"` 手动加载 | 无需手动加载（model-provider 自动处理） | 简化代码 |
| 消息类型 | `langchain/schema` | `@langchain/core/messages` | 新版 API，旧版已废弃 |
| 图入口/出口 | `"__start__"` / `END` 字符串 | `START` / `END` 常量 | LangGraph v1.x 推荐写法 |
| langgraph 版本 | `^0.2.0` | `^1.0.0` | 使用最新稳定版 |
| 模块系统 | 混合 CJS/ESM | 纯 ESM，import 带 `.js` 后缀 | 与现有项目保持一致 |

### 2.2 两个流程的温度参数

| 流程 | 节点 | temperature | 理由 |
|------|------|------------|------|
| research-summary | research | 0.7 | 研究需要创造性 |
| research-summary | summary | 0.3 | 总结需要精准 |
| review-cycle | writeDraft | 0.7 | 写作需要创造性 |
| review-cycle | review | 0.2 | 审核需要一致性 |

**要点**：不同节点可使用不同温度参数，由每个节点函数内部各自调用 `createModel({ temperature: X })`。

### 2.3 Annotation 设计模式

使用 `Annotation.Root()` 定义共享状态，每个字段使用 `Annotation<T>()` 声明：

```typescript
// 无 reducer（直接覆盖）
fieldName: Annotation<string>

// 有默认值
fieldName: Annotation<string>({
  reducer: (_, update) => update,
  default: () => "",
})
```

**重要**：即使是覆盖语义，也必须显式声明 `reducer`，否则 LangGraph 可能使用默认 reducer 导致非预期行为。

### 2.4 条件边路由

```typescript
.addConditionalEdges("review", routeAfterReview)
```

路由函数签名：`(state: StateType) => string`，返回下一个节点名或 `END`。

---

## 3. 项目结构

```
packages/phase-3-state-graph/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts               # 统一入口（CLI 参数路由）
│   ├── research-summary.ts    # 研究→总结 线性流程
│   └── review-cycle.ts        # 写稿→审核→重写 循环流程
```

---

## 4. 文件详细设计

### 4.1 `package.json`

```json
{
  "name": "@agent-dev/phase-3-state-graph",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@agent-dev/model-provider": "workspace:*",
    "@langchain/core": "^0.3.0",
    "@langchain/langgraph": "^1.0.0",
    "@langchain/openai": "^0.4.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.4.0"
  }
}
```

### 4.2 `tsconfig.json`

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

---

### 4.3 流程 1：研究→总结（`research-summary.ts`）

#### 状态定义

```typescript
import { Annotation } from "@langchain/langgraph";

export const ResearchSummaryState = Annotation.Root({
  // 输入：研究主题
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 中间产物：研究结果
  researchResult: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 最终产物：总结
  summary: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});
```

#### 节点设计

| 节点 | 输入状态 | 输出状态 | 模型温度 |
|------|---------|---------|---------|
| `research` | `topic` | `researchResult` | 0.7 |
| `summary` | `researchResult` | `summary` | 0.3 |

**research 节点**：
- System Prompt：研究员角色，生成 3-5 个关键要点
- 输入：`state.topic`
- 输出：`{ researchResult: string }`

**summary 节点**：
- System Prompt：总结专家角色，提炼 3 条核心要点
- 输入：`state.researchResult`
- 输出：`{ summary: string }`

#### 图结构

```
START → research → summary → END
```

纯线性，3 条普通边（`addEdge`），无条件分支。

#### 导出函数

```typescript
export async function runResearchSummary(topic: string): Promise<typeof ResearchSummaryState.State>
```

---

### 4.4 流程 2：写稿→审核→重写（`review-cycle.ts`）

#### 状态定义

```typescript
import { Annotation } from "@langchain/langgraph";

export const ReviewCycleState = Annotation.Root({
  // 输入：写作主题
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 当前草稿
  draft: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 审核评分
  score: Annotation<number>({
    reducer: (_, update) => update,
    default: () => 0,
  }),
  // 审核意见
  feedback: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 重试计数
  retryCount: Annotation<number>({
    reducer: (_, update) => update,
    default: () => 0,
  }),
});
```

**字段说明**：

| 字段 | 类型 | 作用 |
|------|------|------|
| `topic` | `string` | 输入主题 |
| `draft` | `string` | 当前草稿内容 |
| `score` | `number` | 审核评分 (1-10) |
| `feedback` | `string` | 审核意见/改进建议 |
| `retryCount` | `number` | 已重试次数 |

#### 节点设计

| 节点 | 输入状态 | 输出状态 | 模型温度 |
|------|---------|---------|---------|
| `writeDraft` | `topic`, `feedback`, `retryCount` | `draft`, `retryCount` | 0.7 |
| `review` | `draft` | `score`, `feedback` | 0.2 |

**writeDraft 节点**：
- 首次：根据 `topic` 生成 200-300 字技术短文
- 重写时：额外传入上一轮 `feedback`，根据意见修改
- 轮次递增：`retryCount = state.retryCount + 1`
- 输出：`{ draft, retryCount }`

**review 节点**：
- System Prompt 要求输出固定格式：`评分：X/10\n意见：...`
- 用正则 `/(\d+)\/10/` 提取评分
- 输出：`{ score, feedback }`

#### 条件路由函数

```typescript
function routeAfterReview(state: typeof ReviewCycleState.State): string {
  const MAX_RETRIES = 3;

  if (state.score >= 7) {
    console.log("✅ 审核通过！");
    return END;  // 或 "__end__"
  }

  if (state.retryCount >= MAX_RETRIES) {
    console.log(`⚠️ 已达最大重试次数(${MAX_RETRIES})，强制结束`);
    return END;
  }

  console.log(`🔄 评分 ${state.score}/10，进入第 ${state.retryCount + 1} 轮重写`);
  return "writeDraft";
}
```

#### 图结构

```
START → writeDraft → review ─┬─ (score >= 7) ──→ END
                              ├─ (retry >= 3) ──→ END
                              └─ (否则) ────→ writeDraft (循环)
```

#### 导出函数

```typescript
export async function runReviewCycle(topic: string): Promise<typeof ReviewCycleState.State>
```

---

### 4.5 统一入口（`index.ts`）

```typescript
import { runResearchSummary } from "./research-summary.js";
import { runReviewCycle } from "./review-cycle.js";

async function main() {
  const mode = process.argv[2];

  switch (mode) {
    case "research":
      await runResearchSummary("LangGraph 状态图的工作原理");
      break;
    case "review":
      await runReviewCycle("TypeScript 装饰器的使用场景");
      break;
    default:
      console.log("用法: pnpm dev -- research | review");
      console.log("  research - 运行研究→总结流程");
      console.log("  review   - 运行写稿→审核→重写循环");
  }
}

main().catch(console.error);
```

---

## 5. 关键技术要点

### 5.1 节点函数返回值

每个节点函数必须返回一个**部分状态对象**（Partial State），只包含需要更新的字段：

```typescript
// ✅ 正确：只返回需要更新的字段
async function researchNode(state: State) {
  // ...
  return { researchResult: result };
}

// ❌ 错误：不需要返回不变字段
async function researchNode(state: State) {
  return { topic: state.topic, researchResult: result }; // topic 未变，多余
}
```

### 5.2 条件边的返回值

条件边路由函数必须返回节点名或 `END`/`"__end__"`：

- LangGraph v1.x 推荐使用从 `@langchain/langgraph` 导入的 `END` 常量
- `"__end__"` 字符串也兼容
- 返回值必须精确匹配已注册的节点名

### 5.3 状态类型获取

通过 `typeof MyState.State` 获取 TypeScript 类型：

```typescript
const MyState = Annotation.Root({ ... });
type MyStateType = typeof MyState.State;
```

### 5.4 invoke 返回值

`compile().invoke(input)` 返回完整的最终状态对象，包含所有字段：

```typescript
const result = await graph.invoke({ topic: "test" });
// result: { topic: "test", researchResult: "...", summary: "..." }
```

### 5.5 错误处理

在 `main()` 中统一 catch，打印友好错误信息：

```typescript
main().catch((error) => {
  console.error("❌ 执行失败:", error.message);
  console.log("请检查 API Key 配置和网络连接");
  process.exit(1);
});
```

---

## 6. 当前项目适配检查清单

与旧版计划相比，本次实现需修正以下要点：

- [x] 使用 `@agent-dev/model-provider` 的 `createModel()` 替代 `new ChatOpenAI()`
- [x] 无需 `import "dotenv/config"`（model-provider 自动加载）
- [x] 消息导入路径改为 `@langchain/core/messages`
- [x] 不同节点使用不同 `temperature`（各自调用 `createModel({ temperature })`）
- [x] 使用 `START`/`END` 常量替代 `"__start__"` 字符串
- [x] import 带 `.js` 扩展名（ESM 规范）
- [x] `@langchain/langgraph` 版本更新为 `^1.0.0`
- [x] 文件使用中文注释（与现有代码风格一致）

---

## 7. 实施计划（2 天）

| 天 | 任务 | 产出 |
|----|------|------|
| **Day 1** | 1. 创建 `phase-3-state-graph` 子包<br>2. 实现 `research-summary.ts`（状态 + 双节点 + 线性图）<br>3. 实现 `review-cycle.ts`（状态 + 写稿/审核节点 + 条件路由） | 两个流程独立可运行 |
| **Day 2** | 1. 实现 `index.ts` 统一入口<br>2. 端到端测试两个流程<br>3. 边界情况处理（空输入、API 异常、评分解析失败） | 全部 F3-01 ~ F3-06 验收通过 |

---

## 8. 验收测试用例

### 流程 1：研究→总结

```bash
cd packages/phase-3-state-graph
pnpm dev -- research
```

**预期行为**：
1. `🔍 [研究节点] 正在研究: LangGraph 状态图的工作原理`
2. 输出 3-5 个研究要点
3. `📝 [总结节点] 正在总结...`
4. 输出 3 条核心总结
5. 研究结果 ≠ 总结结果（总结更简洁）
6. 无报错

### 流程 2：审核循环

```bash
pnpm dev -- review
```

**预期行为**：
1. `✍️ [写稿节点] 第 1 轮写作...`
2. 输出 200-300 字草稿
3. `🔍 [审核节点] 正在审核...`
4. 输出评分和意见
5. 若评分 < 7 且 < 3 次 → `🔄 进入第 2 轮重写`
6. 若评分 >= 7 → `✅ 审核通过！`
7. 若 3 次后仍 < 7 → `⚠️ 强制结束`
8. 最终输出草稿内容

---

## 9. 风险与缓解

| 风险 | 概率 | 缓解措施 |
|------|------|---------|
| 评分解析失败（模型输出格式不一致） | 中 | 正则提取容错：尝试多种格式；解析失败默认 score=0 |
| 条件边路由名拼写错误 | 低 | 路由返回值与 `addNode` 名称保持一致，TypeScript 类型辅助 |
| LangGraph v1.x API 与文档不兼容 | 低 | 锁定版本 `^1.0.0`，参考官方 API 参考 |
| 审核陷入死循环 | 低 | `retryCount` 硬限制 3 次，路由函数中优先级最高 |

---

## 10. 下一步

确认此设计文档后，进入开发实施阶段。完成后进入阶段 4（RAG 知识库问答）。
