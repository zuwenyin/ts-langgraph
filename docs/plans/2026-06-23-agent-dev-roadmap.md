# Agent 开发渐进式学习路线 — 实施计划

> **适用对象**：前端开发者（TypeScript/React），零 Agent 经验
> **目标**：6 个阶段，从对话机器人到多 Agent 协作系统，每个阶段产出可运行的项目

**技术栈**：TypeScript + Node.js + LangChain.js + LangGraph.js + Vercel AI SDK

**架构思路**：每个阶段独立成子项目，渐进式引入新概念（Chat → Tool → StateGraph → RAG → Multi-Agent），项目间代码可复用，最终在阶段 6 集成所有能力完成实战应用。

---

## 总体目录结构

```
ts+langgraph/
├── packages/
│   ├── phase-1-simple-chat/       # 阶段 1：简单对话
│   ├── phase-2-tool-agent/        # 阶段 2：工具调用 Agent
│   ├── phase-3-state-graph/       # 阶段 3：LangGraph 状态图
│   ├── phase-4-rag-qa/            # 阶段 4：RAG 知识库问答
│   ├── phase-5-multi-agent/       # 阶段 5：多 Agent 协作
│   └── phase-6-automation/        # 阶段 6：实战自动化工作流
├── package.json                   # workspace root
└── tsconfig.base.json
```

---

## 阶段 0：环境初始化（前置任务）

### Task 0: 工程基础设施

**文件**：
- 创建：`package.json`
- 创建：`tsconfig.base.json`
- 创建：`.env.example`
- 创建：`.gitignore`

- [ ] **Step 1：创建根 package.json 和 pnpm-workspace.yaml**

```json
// package.json
{
  "name": "agent-dev-roadmap",
  "private": true,
  "scripts": {
    "dev": "pnpm -r dev",
    "build": "pnpm -r build"
  }
}
```

```yaml
# pnpm-workspace.yaml
packages:
  - "packages/*"
```

- [ ] **Step 2：创建基础 tsconfig**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true
  }
}
```

- [ ] **Step 3：创建 .env.example**

```ini
# OpenAI API Key（或其他兼容 API 提供商）
OPENAI_API_KEY=sk-your-key-here
# 可选：使用其他兼容 API
# OPENAI_BASE_URL=https://api.openai.com/v1
```

- [ ] **Step 4：创建 .gitignore**

```gitignore
node_modules/
dist/
.env
*.tsbuildinfo
```

- [ ] **Step 5：验证环境**

```bash
node --version    # 期望 >= 18
pnpm --version    # 期望 >= 9
# 如未安装 pnpm：npm install -g pnpm
```

---

## 阶段 1：简单对话机器人（~2 天）

> **目标**：跑通第一个 LLM 调用，理解 ChatModel、流式响应、消息格式
> **核心概念**：ChatOpenAI, HumanMessage, AIMessage, Streaming

### Task 1.1：初始化项目

**文件**：
- 创建：`packages/phase-1-simple-chat/package.json`
- 创建：`packages/phase-1-simple-chat/tsconfig.json`
- 创建：`packages/phase-1-simple-chat/src/index.ts`

- [ ] **Step 1：创建子包 package.json**

```json
{
  "name": "phase-1-simple-chat",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@langchain/openai": "^0.4.0",
    "langchain": "^0.3.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 2：创建 tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

- [ ] **Step 3：安装依赖**

```bash
cd packages/phase-1-simple-chat
pnpm install
```

### Task 1.2：实现基础对话

**文件**：
- 修改：`packages/phase-1-simple-chat/src/index.ts`

- [ ] **Step 4：写基础对话代码**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "langchain/schema";
import "dotenv/config";

async function main() {
  // 1. 初始化模型
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",    // 便宜快速，适合开发
    temperature: 0.7,
  });

  // 2. 构建消息
  const messages = [
    new SystemMessage("你是一个友好的编程助手，回答简洁明了。"),
    new HumanMessage("用一句话解释什么是 TypeScript？"),
  ];

  // 3. 调用模型
  const response = await model.invoke(messages);
  console.log("🤖 AI:", response.content);
}

main().catch(console.error);
```

- [ ] **Step 5：运行验证**

```bash
cd packages/phase-1-simple-chat
pnpm dev
```
```

期望输出：AI 用一句话解释了 TypeScript。

### Task 1.3：实现流式对话

**文件**：
- 修改：`packages/phase-1-simple-chat/src/index.ts`

- [ ] **Step 6：添加流式响应代码**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "langchain/schema";
import "dotenv/config";

async function chatStream() {
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.7,
    streaming: true,
  });

  const messages = [
    new SystemMessage("你是一个友好的编程助手。"),
    new HumanMessage("用 TypeScript 写一个快速排序函数，并解释思路。"),
  ];

  console.log("🤖 AI: ");
  const stream = await model.stream(messages);
  for await (const chunk of stream) {
    // 逐字输出，模拟打字效果
    process.stdout.write(chunk.content as string);
  }
  console.log("\n");
}

chatStream().catch(console.error);
```

- [ ] **Step 7：运行验证流式输出**

```bash
pnpm dev
```

期望：逐字打印 AI 回复内容。

### Task 1.4：实现交互式命令行对话

**文件**：
- 修改：`packages/phase-1-simple-chat/src/index.ts`

- [ ] **Step 8：添加交互循环**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage, AIMessage, BaseMessage } from "langchain/schema";
import * as readline from "readline";
import "dotenv/config";

async function interactiveChat() {
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.7,
  });

  const history: BaseMessage[] = [
    new SystemMessage("你是一个友好的编程助手，回答简洁。输入 'exit' 退出。"),
  ];

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (): Promise<string> => {
    return new Promise((resolve) => {
      rl.question("\n👤 你: ", (answer) => resolve(answer));
    });
  };

  console.log("💬 简单对话机器人已启动！输入 'exit' 退出。\n");

  while (true) {
    const userInput = await askQuestion();
    if (userInput.toLowerCase() === "exit") {
      console.log("👋 再见！");
      break;
    }

    history.push(new HumanMessage(userInput));

    process.stdout.write("🤖 AI: ");
    const stream = await model.stream(history);
    let fullResponse = "";
    for await (const chunk of stream) {
      const text = chunk.content as string;
      process.stdout.write(text);
      fullResponse += text;
    }

    history.push(new AIMessage(fullResponse));
    console.log();
  }

  rl.close();
}

interactiveChat().catch(console.error);
```

- [ ] **Step 9：运行交互式对话**

```bash
pnpm dev
```

- 输入：`什么是闭包？`
- 输入：`给我举个 TypeScript 的例子`
- 输入：`exit`

- [ ] **Step 10：Commit**

```bash
git add packages/phase-1-simple-chat/
git commit -m "feat(phase-1): simple chat with streaming and interactive mode"
```

---

## 阶段 2：带工具调用的 Agent（~3 天）

> **目标**：理解 Function Calling，让 Agent 能调用外部工具
> **核心概念**：Tool 定义, AgentExecutor, ReAct 模式, 工具链

### Task 2.1：初始化项目

**文件**：
- 创建：`packages/phase-2-tool-agent/package.json`
- 创建：`packages/phase-2-tool-agent/tsconfig.json`

- [ ] **Step 1：创建子包配置**

```json
{
  "name": "phase-2-tool-agent",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@langchain/openai": "^0.4.0",
    "@langchain/core": "^0.3.0",
    "langchain": "^0.3.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 2：安装依赖**

```bash
cd packages/phase-2-tool-agent && pnpm install
```

### Task 2.2：定义计算器工具

**文件**：
- 创建：`packages/phase-2-tool-agent/src/tools/calculator.ts`

- [ ] **Step 3：实现计算器工具**

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * 安全计算数学表达式
 * 这是一个简单的数学表达式求值工具
 */
export const calculatorTool = tool(
  async ({ expression }) => {
    try {
      // 使用 Function 构造器安全求值（生产环境用 mathjs 等库）
      const sanitized = expression.replace(/[^0-9+\-*/().%\s]/g, "");
      const result = Function(`"use strict"; return (${sanitized})`)();
      return `计算结果：${expression} = ${result}`;
    } catch (error) {
      return `计算错误：无法计算 "${expression}"，请检查表达式格式。`;
    }
  },
  {
    name: "calculator",
    description: "执行数学计算。输入一个数学表达式，如 '2 + 3 * 4' 或 '(15 / 3) * 2'。",
    schema: z.object({
      expression: z.string().describe("要计算的数学表达式，如 '2+3*4'"),
    }),
  }
);
```

### Task 2.3：定义日期时间工具

**文件**：
- 创建：`packages/phase-2-tool-agent/src/tools/datetime.ts`

- [ ] **Step 4：实现日期工具**

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const datetimeTool = tool(
  async ({ format }) => {
    const now = new Date();
    const tzOffset = 8; // 北京时间 UTC+8
    const localTime = new Date(now.getTime() + tzOffset * 60 * 60 * 1000);

    if (format === "date") {
      return `当前日期：${localTime.toISOString().split("T")[0]}`;
    }
    if (format === "time") {
      return `当前时间：${localTime.toISOString().split("T")[1].split(".")[0]}`;
    }
    if (format === "weekday") {
      const days = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
      return `今天是：${days[localTime.getUTCDay()]}`;
    }
    return `当前完整时间：${localTime.toISOString().replace("T", " ").split(".")[0]}`;
  },
  {
    name: "datetime",
    description: "获取当前日期、时间或星期几。",
    schema: z.object({
      format: z.enum(["date", "time", "weekday", "full"])
        .describe("返回格式：date(日期), time(时间), weekday(星期), full(完整)"),
    }),
  }
);
```

### Task 2.4：定义搜索模拟工具

**文件**：
- 创建：`packages/phase-2-tool-agent/src/tools/search.ts`

- [ ] **Step 5：实现搜索模拟工具**

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";

// 模拟知识库（实际生产接 SerpAPI / Tavily）
const knowledgeBase: Record<string, string> = {
  typescript: "TypeScript 是 JavaScript 的超集，添加了静态类型系统，由微软开发。最新版本 5.x，广泛应用于大型前端项目。",
  langgraph: "LangGraph 是 LangChain 推出的用于构建有状态、多步骤 AI Agent 的框架，支持循环和条件分支。基于图（Graph）的概念编排 Agent 流程。",
  react: "React 是 Meta 开发的 UI 库，用于构建用户界面。采用声明式、组件化的开发方式，通过虚拟 DOM 提升渲染性能。",
  nodejs: "Node.js 是一个基于 Chrome V8 引擎的 JavaScript 运行时，让 JS 可以在服务器端运行。使用事件驱动、非阻塞 I/O 模型。",
};

export const searchTool = tool(
  async ({ query }) => {
    const queryLower = query.toLowerCase();
    for (const [key, value] of Object.entries(knowledgeBase)) {
      if (queryLower.includes(key)) {
        return value;
      }
    }
    return `未找到关于 "${query}" 的信息。我当前只知道：${Object.keys(knowledgeBase).join(", ")}。`;
  },
  {
    name: "search",
    description: "搜索知识库获取技术信息。当用户询问技术概念、框架、语言等问题时使用此工具。",
    schema: z.object({
      query: z.string().describe("搜索关键词或问题"),
    }),
  }
);
```

- [ ] **Step 6：创建工具导出文件**

**文件**：创建 `packages/phase-2-tool-agent/src/tools/index.ts`

```typescript
export { calculatorTool } from "./calculator.js";
export { datetimeTool } from "./datetime.js";
export { searchTool } from "./search.js";
```

### Task 2.5：组装 ReAct Agent

**文件**：
- 创建：`packages/phase-2-tool-agent/src/index.ts`

- [ ] **Step 7：实现 ReAct Agent**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { calculatorTool, datetimeTool, searchTool } from "./tools/index.js";
import * as readline from "readline";
import "dotenv/config";

async function main() {
  // 1. 初始化模型
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0,
  });

  // 2. 注册工具
  const tools = [calculatorTool, datetimeTool, searchTool];

  // 3. 创建 Agent 提示词模板
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", `你是一个智能助手，可以使用工具来回答问题。
你有以下工具可用：
- calculator: 执行数学计算
- datetime: 获取当前日期时间
- search: 搜索技术知识库

当用户提问时：
1. 如果需要计算，使用 calculator
2. 如果问日期时间，使用 datetime
3. 如果问技术问题，使用 search
4. 综合工具结果给出最终回答`],
    ["placeholder", "{chat_history}"],
    ["human", "{input}"],
    ["placeholder", "{agent_scratchpad}"],
  ]);

  // 4. 创建 Agent
  const agent = createToolCallingAgent({ llm: model, tools, prompt });

  // 5. 创建执行器
  const agentExecutor = new AgentExecutor({
    agent,
    tools,
    verbose: true, // 打印中间推理过程，方便学习
  });

  // 6. 交互式命令行
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("🤖 工具调用 Agent 已就绪！试试问：");
  console.log("  - 计算 123 * 456 + 789");
  console.log("  - 今天是星期几？");
  console.log("  - TypeScript 是什么？");
  console.log("  - 输入 'exit' 退出\n");

  const askQuestion = (): Promise<string> =>
    new Promise((resolve) => rl.question("👤 你: ", resolve));

  while (true) {
    const input = await askQuestion();
    if (input.toLowerCase() === "exit") {
      console.log("👋 再见！");
      break;
    }

    try {
      const result = await agentExecutor.invoke({ input });
      console.log(`\n🤖 AI: ${result.output}\n`);
    } catch (error) {
      console.error("❌ 错误:", error);
    }
  }

  rl.close();
}

main().catch(console.error);
```

- [ ] **Step 8：运行测试**

```bash
cd packages/phase-2-tool-agent
pnpm dev
```

依次测试：
| 输入 | 期望调用工具 |
|------|-------------|
| `计算 123 * 456 + 789` | calculator |
| `今天是星期几？` | datetime |
| `TypeScript 是什么？` | search |
| `帮我算一下 100 / 3 等于多少，然后告诉我今天是几号` | calculator + datetime |

- [ ] **Step 9：Commit**

```bash
git add packages/phase-2-tool-agent/
git commit -m "feat(phase-2): tool-calling ReAct agent with calculator, datetime, search"
```

---

## 阶段 3：LangGraph 多步骤 Agent（~4 天）

> **目标**：掌握 LangGraph 状态图，实现条件分支、循环、多节点编排
> **核心概念**：StateGraph, Node, Edge, ConditionalEdge, State 管理

### Task 3.1：初始化项目

**文件**：
- 创建：`packages/phase-3-state-graph/package.json`
- 创建：`packages/phase-3-state-graph/tsconfig.json`

- [ ] **Step 1：创建子包配置**

```json
{
  "name": "phase-3-state-graph",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@langchain/openai": "^0.4.0",
    "@langchain/core": "^0.3.0",
    "@langchain/langgraph": "^0.2.0",
    "langchain": "^0.3.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 2：安装依赖**

```bash
cd packages/phase-3-state-graph && pnpm install
```

### Task 3.2：实现「研究 → 总结」双节点流程

**场景**：用户给一个主题 → Agent 先研究（生成资料）→ 再总结（提炼要点）

**文件**：
- 创建：`packages/phase-3-state-graph/src/research-summary.ts`

- [ ] **Step 3：定义状态类型**

```typescript
import { Annotation } from "@langchain/langgraph";
import { BaseMessage } from "langchain/schema";

/**
 * GraphState —— 图中各节点共享的状态
 */
export const GraphState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  researchResult: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  summary: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});
```

### Task 3.3：实现研究节点

**文件**：
- 修改：`packages/phase-3-state-graph/src/research-summary.ts`

- [ ] **Step 4：添加研究节点**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { Annotation, StateGraph, END } from "@langchain/langgraph";
import { HumanMessage, SystemMessage } from "langchain/schema";
import "dotenv/config";

// --- 状态定义（接上一步）---
export const GraphState = Annotation.Root({
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  researchResult: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  summary: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.7 });

/**
 * 研究节点：收集关于 topic 的详细资料
 */
async function researchNode(state: typeof GraphState.State) {
  console.log("🔍 [研究节点] 正在研究:", state.topic);

  const response = await model.invoke([
    new SystemMessage("你是一个研究员。针对给定的主题，提供 3-5 个关键要点，每个要点包含具体细节。用中文回答。"),
    new HumanMessage(`请研究以下主题并给出详细资料：${state.topic}`),
  ]);

  const result = response.content as string;
  console.log("✅ [研究节点] 研究完成\n");
  return { researchResult: result };
}

/**
 * 总结节点：将研究结果提炼为简洁摘要
 */
async function summaryNode(state: typeof GraphState.State) {
  console.log("📝 [总结节点] 正在总结...");

  const response = await model.invoke([
    new SystemMessage("你是一个总结专家。将给定的研究资料提炼成 3 条最核心的要点，每条不超过 50 字。用中文。"),
    new HumanMessage(`请总结以下研究资料：\n${state.researchResult}`),
  ]);

  const result = response.content as string;
  console.log("✅ [总结节点] 总结完成\n");
  return { summary: result };
}
```

### Task 3.4：组装并运行 Graph

**文件**：
- 修改：`packages/phase-3-state-graph/src/research-summary.ts`

- [ ] **Step 5：构建 StateGraph 并导出运行函数**

```typescript
/**
 * 构建研究 → 总结 工作流
 */
function buildResearchGraph() {
  const workflow = new StateGraph(GraphState)
    // 添加节点
    .addNode("research", researchNode)
    .addNode("summary", summaryNode)
    // 定义边：START → research → summary → END
    .addEdge("__start__", "research")
    .addEdge("research", "summary")
    .addEdge("summary", END);

  return workflow.compile();
}

/**
 * 运行研究-总结工作流
 */
export async function runResearchSummary(topic: string) {
  const graph = buildResearchGraph();
  console.log(`\n🚀 开始处理主题: "${topic}"\n`);

  const result = await graph.invoke({ topic });

  console.log("═══════════════════════════════════");
  console.log("📋 研究结果：");
  console.log(result.researchResult);
  console.log("\n📌 核心总结：");
  console.log(result.summary);
  console.log("═══════════════════════════════════\n");

  return result;
}
```

### Task 3.5：实现带条件分支的「审核流程」

**场景**：AI 生成内容 → 审核节点判断质量 → 合格则通过，不合格则重写

**文件**：
- 创建：`packages/phase-3-state-graph/src/review-cycle.ts`

- [ ] **Step 6：定义审核流程状态**

```typescript
import { Annotation, StateGraph, END } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "langchain/schema";
import "dotenv/config";

export const ReviewState = Annotation.Root({
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  draft: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  reviewFeedback: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  iterationCount: Annotation<number>({
    reducer: (_, update) => update,
    default: () => 0,
  }),
  approved: Annotation<boolean>({
    reducer: (_, update) => update,
    default: () => false,
  }),
});

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.7 });
```

- [ ] **Step 7：实现写稿、审核节点和路由**

```typescript
/**
 * 写稿节点：根据 topic 生成文章草稿
 */
async function writeDraft(state: typeof ReviewState.State) {
  const iter = state.iterationCount + 1;
  console.log(`✍️  [写稿节点] 第 ${iter} 轮写作...`);

  const feedbackHint = state.reviewFeedback
    ? `\n上一轮审核意见：${state.reviewFeedback}\n请根据意见修改。`
    : "";

  const response = await model.invoke([
    new SystemMessage("你是一个技术文章作者。写一篇 200-300 字的技术短文，结构清晰，包含引言、正文要点和小结。"),
    new HumanMessage(`请写一篇关于 "${state.topic}" 的技术短文。${feedbackHint}`),
  ]);

  const draft = response.content as string;
  console.log(`✅ [写稿节点] 草稿完成 (${draft.length} 字)`);
  return { draft, iterationCount: iter };
}

/**
 * 审核节点：评估草稿质量
 */
async function reviewDraft(state: typeof ReviewState.State) {
  console.log("🔍 [审核节点] 正在审核草稿...");

  const response = await model.invoke([
    new SystemMessage(`你是一个严格的内容审核员。评估以下文章并给出评分(1-10)。格式：
评分：X/10
意见：（一句话说明通过或需要改进的地方）
如果评分 >= 7 则为通过。`),
    new HumanMessage(`请审核以下文章：\n${state.draft}`),
  ]);

  const review = response.content as string;
  console.log(`📊 [审核节点] 审核结果:\n${review}\n`);

  // 解析评分
  const scoreMatch = review.match(/评分[：:]\s*(\d+)/);
  const score = scoreMatch ? parseInt(scoreMatch[1]) : 0;
  const approved = score >= 7;

  return { reviewFeedback: review, approved };
}

/**
 * 路由函数：决定下一步
 */
function routeAfterReview(state: typeof ReviewState.State): "writeDraft" | "__end__" {
  if (state.approved) {
    console.log("✅ 文章审核通过！");
    return "__end__";
  }
  if (state.iterationCount >= 3) {
    console.log("⚠️  已达最大重写次数(3次)，强制通过。");
    return "__end__";
  }
  console.log("🔄 需要重写，进入下一轮...");
  return "writeDraft";
}

/**
 * 构建审核循环 Graph
 */
function buildReviewGraph() {
  return new StateGraph(ReviewState)
    .addNode("writeDraft", writeDraft)
    .addNode("review", reviewDraft)
    .addEdge("__start__", "writeDraft")
    .addEdge("writeDraft", "review")
    .addConditionalEdges("review", routeAfterReview)
    .compile();
}

export async function runReviewCycle(topic: string) {
  const graph = buildReviewGraph();
  console.log(`\n🚀 开始写稿-审核流程，主题: "${topic}"\n`);

  const result = await graph.invoke({ topic });

  console.log("\n═══════════════════════════════════");
  console.log(`📄 最终稿件 (审核: ${result.approved ? "通过" : "强制结束"}, 迭代 ${result.iterationCount} 次):`);
  console.log(result.draft);
  console.log("═══════════════════════════════════\n");

  return result;
}
```

### Task 3.6：统一入口

**文件**：
- 创建：`packages/phase-3-state-graph/src/index.ts`

- [ ] **Step 8：创建主入口**

```typescript
import { runResearchSummary } from "./research-summary.js";
import { runReviewCycle } from "./review-cycle.js";

async function main() {
  const demo = process.argv[2] || "research";

  if (demo === "research") {
    await runResearchSummary("LangGraph 状态图的工作原理");
  } else if (demo === "review") {
    await runReviewCycle("TypeScript 装饰器的使用场景");
  } else {
    console.log("用法: pnpm dev -- [research|review]");
  }
}

main().catch(console.error);
```

- [ ] **Step 9：分别测试两个流程**

```bash
# 测试研究-总结流程
pnpm dev -- research

# 测试审核循环流程
pnpm dev -- review
```

- [ ] **Step 10：Commit**

```bash
git add packages/phase-3-state-graph/
git commit -m "feat(phase-3): LangGraph state graph with research-summary and review-cycle workflows"
```

---

## 阶段 4：RAG 知识库问答（~3 天）

> **目标**：掌握向量检索、文档分割、Embedding，实现基于文档的问答
> **核心概念**：Document Loader, Text Splitter, Vector Store, Retriever, RAG Chain

### Task 4.1：初始化项目

**文件**：
- 创建：`packages/phase-4-rag-qa/package.json`
- 创建：`packages/phase-4-rag-qa/tsconfig.json`

- [ ] **Step 1：创建子包配置**

```json
{
  "name": "phase-4-rag-qa",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@langchain/openai": "^0.4.0",
    "@langchain/core": "^0.3.0",
    "@langchain/community": "^0.3.0",
    "langchain": "^0.3.0",
    "hnswlib-node": "^3.0.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 2：安装依赖**

```bash
cd packages/phase-4-rag-qa && pnpm install
```

### Task 4.2：构建文档加载与分割管道

**文件**：
- 创建：`packages/phase-4-rag-qa/src/document-loader.ts`

- [ ] **Step 3：实现文档加载与分割**

```typescript
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";

/**
 * 从文本数组加载并分割文档
 * 支持自定义 chunk 大小和重叠
 */
export async function loadAndSplitDocuments(
  texts: string[],
  chunkSize = 500,
  chunkOverlap = 50
) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: ["\n\n", "\n", "。", "！", "？", "；", " ", ""],
  });

  const documents = texts.map((text, i) => ({
    pageContent: text,
    metadata: { source: `document-${i + 1}`, index: i },
  }));

  const chunks = await splitter.splitDocuments(documents);
  console.log(`📄 原始文档 ${texts.length} 篇 → ${chunks.length} 个片段`);
  return chunks;
}
```

### Task 4.3：构建向量存储与检索器

**文件**：
- 创建：`packages/phase-4-rag-qa/src/vector-store.ts`

- [ ] **Step 4：实现内存向量存储**

```typescript
import { OpenAIEmbeddings } from "@langchain/openai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { Document } from "langchain/document";

export async function createVectorStore(documents: Document[]) {
  console.log("🧮 正在向量化文档...");
  const embeddings = new OpenAIEmbeddings({
    model: "text-embedding-3-small",
  });

  const vectorStore = await MemoryVectorStore.fromDocuments(
    documents,
    embeddings
  );

  console.log(`✅ 向量存储就绪，共 ${documents.length} 个向量`);
  return vectorStore;
}
```

**文件**：
- 创建：`packages/phase-4-rag-qa/src/qa-chain.ts`

- [ ] **Step 5：实现 RAG 问答链**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { createStuffDocumentsChain } from "langchain/chains/combine_documents";
import { createRetrievalChain } from "langchain/chains/retrieval";
import { ChatPromptTemplate } from "@langchain/core/prompts";

export async function createQAChain(vectorStore: MemoryVectorStore) {
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.3,
  });

  // 提示词模板
  const prompt = ChatPromptTemplate.fromTemplate(`
你是一个基于知识库的问答助手。只根据提供的文档内容回答问题。
如果文档中没有相关信息，请直接说"文档中未找到相关信息"。

文档内容：
{context}

用户问题：{input}

回答：`);

  // 组合链：整合上下文 → 生成回答
  const combineDocsChain = await createStuffDocumentsChain({
    llm: model,
    prompt,
  });

  const retriever = vectorStore.asRetriever({ k: 3 });

  const retrievalChain = await createRetrievalChain({
    retriever,
    combineDocsChain,
  });

  return retrievalChain;
}
```

### Task 4.4：组装完整 Demo

**文件**：
- 创建：`packages/phase-4-rag-qa/src/index.ts`

- [ ] **Step 6：创建 Demo 数据与主入口**

```typescript
import { loadAndSplitDocuments } from "./document-loader.js";
import { createVectorStore } from "./vector-store.js";
import { createQAChain } from "./qa-chain.js";
import * as readline from "readline";
import "dotenv/config";

// 模拟知识库文档
const knowledgeBase = [
  `LangGraph 是一个用于构建有状态、多参与者应用程序的框架，基于 LangChain 构建。
它使用图（Graph）的概念来编排 Agent 的工作流程。图中的节点代表计算步骤，边代表数据流向。
LangGraph 支持条件分支、循环和并行执行，非常适合构建复杂的 Agent 系统。
核心概念包括：StateGraph（状态图）、Node（节点）、Edge（边）、ConditionalEdge（条件边）。
StateGraph 通过 Annotation 定义共享状态，reducer 函数控制状态如何更新。`,

  `TypeScript 是 JavaScript 的超集，由微软开发和维护。主要特性包括：
1. 静态类型检查：在编译时发现类型错误
2. 接口和泛型：强大的类型抽象能力
3. 装饰器：元编程支持（实验性特性）
4. 枚举类型：更好的常量管理
5. 命名空间和模块：代码组织方式
TypeScript 需要编译为 JavaScript 才能在浏览器或 Node.js 中运行。配置通过 tsconfig.json 管理。`,

  `RAG（Retrieval-Augmented Generation，检索增强生成）是一种将信息检索与文本生成结合的 AI 技术。
工作流程：用户提问 → 向量检索相关文档片段 → 将片段作为上下文注入 LLM → LLM 基于上下文生成回答。
关键组件：Embedding 模型（文本转向量）、Vector Store（向量存储与检索）、Retriever（检索器）。
优势：减少幻觉、基于真实数据回答、无需微调模型即可使用私有数据。`,

  `Function Calling 是 OpenAI 等大模型提供的一项能力，允许模型在对话中调用外部函数。
工作流程：
1. 定义函数签名（名称、描述、参数 schema）
2. 模型判断需要调用哪个函数，返回函数名和参数
3. 应用程序执行函数，获取结果
4. 将函数结果返回给模型，模型生成最终回答
在 LangChain 中，通过 tool() 函数定义工具，使用 Zod schema 定义参数类型。
AgentExecutor 负责自动管理：决策 → 调用工具 → 整合结果 的循环。`,
];

async function main() {
  // 1. 加载并分割文档
  console.log("📚 正在构建知识库...\n");
  const chunks = await loadAndSplitDocuments(knowledgeBase);

  // 2. 创建向量存储
  const vectorStore = await createVectorStore(chunks);

  // 3. 创建问答链
  const qaChain = await createQAChain(vectorStore);

  console.log("\n💬 RAG 问答系统就绪！试试问：");
  console.log("  - LangGraph 的核心概念是什么？");
  console.log("  - RAG 的工作流程是怎样的？");
  console.log("  - 输入 'exit' 退出\n");

  // 4. 交互式问答
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = (): Promise<string> =>
    new Promise((resolve) => rl.question("👤 你: ", resolve));

  while (true) {
    const question = await ask();
    if (question.toLowerCase() === "exit") break;

    const result = await qaChain.invoke({ input: question });
    console.log(`🤖 AI: ${result.answer}\n`);
  }

  rl.close();
}

main().catch(console.error);
```

- [ ] **Step 7：运行测试**

```bash
cd packages/phase-4-rag-qa
pnpm dev
```

依次测试：
- `LangGraph 的核心概念是什么？`（应命中文档 1）
- `RAG 和 Function Calling 有什么区别？`（应综合文档 3、4）
- `今天天气怎么样？`（应回答未找到）

- [ ] **Step 8：Commit**

```bash
git add packages/phase-4-rag-qa/
git commit -m "feat(phase-4): RAG knowledge base QA system with vector store"
```

---

## 阶段 5：多 Agent 协作系统（~4 天）

> **目标**：实现多个 Agent 各司其职、互相传递结果
> **核心概念**：SubGraph, Agent 间通信, 任务分解, 角色分工

### Task 5.1：初始化项目

**文件**：
- 创建：`packages/phase-5-multi-agent/package.json`
- 创建：`packages/phase-5-multi-agent/tsconfig.json`
- 创建：`packages/phase-5-multi-agent/src/agents/types.ts`

- [ ] **Step 1：定义 Agent 角色与通信协议**

```typescript
/**
 * 多 Agent 系统的共享状态
 */
import { Annotation } from "@langchain/langgraph";

export const TeamState = Annotation.Root({
  // 用户输入的任务
  task: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 需求分析结果
  requirement: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 技术方案
  techPlan: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 代码实现
  code: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 代码审查结果
  reviewResult: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 最终交付物
  finalOutput: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});
```

### Task 5.2：实现三个角色 Agent

**文件**：
- 创建：`packages/phase-5-multi-agent/src/agents/pm-agent.ts`（产品经理）
- 创建：`packages/phase-5-multi-agent/src/agents/dev-agent.ts`（开发者）
- 创建：`packages/phase-5-multi-agent/src/agents/reviewer-agent.ts`（审查者）

- [ ] **Step 2：产品经理 Agent —— 需求分析**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { TeamState } from "./types.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.7 });

export async function pmAgent(state: typeof TeamState.State) {
  console.log("📋 [产品经理] 正在分析需求...");

  const response = await model.invoke([
    {
      role: "system",
      content: `你是资深产品经理。根据用户任务，输出结构化的需求分析文档，包含：
1. 功能概述（一句话）
2. 核心功能点（3-5 条）
3. 用户场景（1-2 个）
4. 技术约束与注意事项
用中文回答，简洁专业。`,
    },
    { role: "user", content: `任务：${state.task}` },
  ]);

  const result = response.content as string;
  console.log("✅ [产品经理] 需求分析完成\n");
  return { requirement: result };
}
```

- [ ] **Step 3：开发者 Agent —— 代码实现**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { TeamState } from "./types.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.3 });

export async function devAgent(state: typeof TeamState.State) {
  console.log("💻 [开发者] 正在根据需求实现代码...");

  const response = await model.invoke([
    {
      role: "system",
      content: `你是高级前端开发工程师。根据需求分析和当前环境（TypeScript + React），
输出完整的代码实现，包含：
1. 组件代码（带 TypeScript 类型）
2. 关键逻辑说明
3. 使用示例
代码要可以直接运行。用中文注释说明关键逻辑。`,
    },
    {
      role: "user",
      content: `需求分析：\n${state.requirement}\n\n请实现对应的 TypeScript + React 代码。`,
    },
  ]);

  const result = response.content as string;
  console.log("✅ [开发者] 代码实现完成\n");
  return { code: result };
}
```

- [ ] **Step 4：审查者 Agent —— 代码审查**

```typescript
import { ChatOpenAI } from "@langchain/openai";
import { TeamState } from "./types.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.2 });

export async function reviewerAgent(state: typeof TeamState.State) {
  console.log("🔍 [审查者] 正在审查代码...");

  const response = await model.invoke([
    {
      role: "system",
      content: `你是严格的代码审查员。审查代码并输出报告，格式如下：
评分：X/10
问题清单：
- [严重/建议] 问题描述（如有）
改进建议：
- 建议 1
- 建议 2
整体评价：（一句话总结）
如果评分 >= 7，标记为"通过"。`,
    },
    {
      role: "user",
      content: `需求：\n${state.requirement}\n\n代码：\n${state.code}\n\n请审查。`,
    },
  ]);

  const result = response.content as string;
  console.log("✅ [审查者] 审查完成\n");
  return { reviewResult: result };
}
```

### Task 5.3：组装多 Agent 工作流

**文件**：
- 创建：`packages/phase-5-multi-agent/src/index.ts`

- [ ] **Step 5：构建管道式协作流程**

```typescript
import { StateGraph, END } from "@langchain/langgraph";
import { TeamState } from "./agents/types.js";
import { pmAgent } from "./agents/pm-agent.js";
import { devAgent } from "./agents/dev-agent.js";
import { reviewerAgent } from "./agents/reviewer-agent.js";
import "dotenv/config";

function buildTeamGraph() {
  return new StateGraph(TeamState)
    .addNode("pm", pmAgent)
    .addNode("dev", devAgent)
    .addNode("reviewer", reviewerAgent)
    // 管道式：PM → Dev → Reviewer → END
    .addEdge("__start__", "pm")
    .addEdge("pm", "dev")
    .addEdge("dev", "reviewer")
    .addEdge("reviewer", END)
    .compile();
}

async function main() {
  const task = process.argv[2] || "实现一个带搜索和过滤功能的 TODO 列表组件";
  const graph = buildTeamGraph();

  console.log(`\n🚀 启动多 Agent 团队，任务: "${task}"\n`);
  console.log("═══════════════════════════════════\n");

  const result = await graph.invoke({ task });

  console.log("\n═══════════════════════════════════");
  console.log("📋 需求分析：");
  console.log(result.requirement);
  console.log("\n💻 代码实现：");
  console.log(result.code);
  console.log("\n🔍 审查结果：");
  console.log(result.reviewResult);
  console.log("═══════════════════════════════════\n");
}

main().catch(console.error);
```

- [ ] **Step 6：运行测试**

```bash
cd packages/phase-5-multi-agent
pnpm dev
```

- [ ] **Step 7：Commit**

```bash
git add packages/phase-5-multi-agent/
git commit -m "feat(phase-5): multi-agent collaboration with PM, Dev, Reviewer roles"
```

---

## 阶段 6：实战 — 自动化工作流系统（~5 天）

> **目标**：综合前 5 阶段所有技能，构建完整的自动化工作流应用
> **核心概念**：全流程编排、持久化存储、错误处理、生产化

### Task 6.1：项目架构

**场景**：「智能技术周报生成器」—— 自动收集 → 分析 → 撰写 → 审核 → 输出周报

**文件结构**：
```
packages/phase-6-automation/
├── src/
│   ├── index.ts              # 入口
│   ├── state.ts              # 全局状态定义
│   ├── nodes/
│   │   ├── collector.ts      # 收集节点：搜索本周热门技术话题
│   │   ├── analyzer.ts       # 分析节点：筛选和排序
│   │   ├── writer.ts         # 写作节点：撰写周报
│   │   ├── reviewer.ts       # 审核节点：质量检查
│   │   └── formatter.ts      # 格式化节点：输出 Markdown
│   ├── tools/
│   │   ├── search.ts         # 搜索工具（真实 API 或模拟）
│   │   └── formatter.ts      # 格式化工具
│   └── utils/
│       └── logger.ts         # 日志工具
```

### Task 6.2：定义全局状态

**文件**：
- 创建：`packages/phase-6-automation/package.json`
- 创建：`packages/phase-6-automation/tsconfig.json`
- 创建：`packages/phase-6-automation/src/state.ts`

- [ ] **Step 1：创建子包并定义状态**

```json
{
  "name": "phase-6-automation",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc"
  },
  "dependencies": {
    "@langchain/openai": "^0.4.0",
    "@langchain/core": "^0.3.0",
    "@langchain/langgraph": "^0.2.0",
    "langchain": "^0.3.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.4.0"
  }
}
```

```typescript
// src/state.ts
import { Annotation } from "@langchain/langgraph";

export const WeeklyReportState = Annotation.Root({
  // 输入
  week: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  focusAreas: Annotation<string[]>({
    reducer: (_, update) => update,
    default: () => ["AI", "前端", "TypeScript", "开源"],
  }),

  // 中间产物
  collectedTopics: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  analyzedTopics: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  draft: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  reviewFeedback: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),

  // 控制
  retryCount: Annotation<number>({
    reducer: (_, update) => update,
    default: () => 0,
  }),
  approved: Annotation<boolean>({
    reducer: (_, update) => update,
    default: () => false,
  }),

  // 最终输出
  finalReport: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});
```

### Task 6.3：实现 5 个处理节点

**文件**：
- 创建：`packages/phase-6-automation/src/nodes/collector.ts`
- 创建：`packages/phase-6-automation/src/nodes/analyzer.ts`
- 创建：`packages/phase-6-automation/src/nodes/writer.ts`
- 创建：`packages/phase-6-automation/src/nodes/reviewer.ts`
- 创建：`packages/phase-6-automation/src/nodes/formatter.ts`

- [ ] **Step 2：收集节点**

```typescript
// src/nodes/collector.ts
import { ChatOpenAI } from "@langchain/openai";
import { WeeklyReportState } from "../state.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.7 });

export async function collectorNode(state: typeof WeeklyReportState.State) {
  console.log("🔍 [收集] 正在收集本周技术热点...");

  const response = await model.invoke([
    {
      role: "system",
      content: `你是技术资讯收集员。列出本周在以下领域的热门话题（每个领域 2-3 个），简短描述即可：
${state.focusAreas.map((a) => `- ${a}`).join("\n")}
格式：## 领域名\n- 话题：一句话描述`,
    },
    { role: "user", content: `请收集本周（${state.week}）的技术热点。` },
  ]);

  const result = response.content as string;
  console.log("✅ [收集] 收集完成\n");
  return { collectedTopics: result };
}
```

- [ ] **Step 3：分析节点**

```typescript
// src/nodes/analyzer.ts
import { ChatOpenAI } from "@langchain/openai";
import { WeeklyReportState } from "../state.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.5 });

export async function analyzerNode(state: typeof WeeklyReportState.State) {
  console.log("📊 [分析] 正在筛选和排序话题...");

  const response = await model.invoke([
    {
      role: "system",
      content: `你是技术分析师。从收集的资讯中：
1. 筛选出最具影响力的 5-8 个话题
2. 按重要性排序
3. 为每个话题标注"重点关注"或"值得关注"
4. 给出一句话的整体趋势判断`,
    },
    { role: "user", content: `资讯：\n${state.collectedTopics}\n\n请分析筛选。` },
  ]);

  const result = response.content as string;
  console.log("✅ [分析] 分析完成\n");
  return { analyzedTopics: result };
}
```

- [ ] **Step 4：写作节点**

```typescript
// src/nodes/writer.ts
import { ChatOpenAI } from "@langchain/openai";
import { WeeklyReportState } from "../state.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.7 });

export async function writerNode(state: typeof WeeklyReportState.State) {
  const retry = state.retryCount > 0;
  console.log(`✍️  [写作] 正在撰写周报${retry ? `(重写第 ${state.retryCount} 次)` : ""}...`);

  const feedbackHint = state.reviewFeedback
    ? `\n上一版反馈：${state.reviewFeedback}\n请改进。`
    : "";

  const response = await model.invoke([
    {
      role: "system",
      content: `你是技术周报编辑。根据分析结果撰写一篇 Markdown 格式的技术周报，结构如下：
# 技术周报 - {日期}
## 📌 本周趋势
{一句话趋势判断}
## 🔥 重点关注
{3-4 个重要话题，每个 2-3 句话说明}
## 📰 值得关注
{3-4 个话题，简短说明}
## 💡 推荐阅读
{2-3 个建议方向}
要求：专业、简洁、有洞察。所有内容中文。`,
    },
    {
      role: "user",
      content: `分析结果：\n${state.analyzedTopics}\n\n请撰写周报。${feedbackHint}`,
    },
  ]);

  const result = response.content as string;
  const finalDraft = result.replace("{日期}", state.week);
  console.log(`✅ [写作] 周报草稿完成 (${finalDraft.length} 字)\n`);
  return { draft: finalDraft };
}
```

- [ ] **Step 5：审核节点**

```typescript
// src/nodes/reviewer.ts
import { ChatOpenAI } from "@langchain/openai";
import { WeeklyReportState } from "../state.js";

const model = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0.2 });

export async function reviewerNode(state: typeof WeeklyReportState.State) {
  console.log("🔍 [审核] 正在审核周报质量...");

  const response = await model.invoke([
    {
      role: "system",
      content: `你是严格的内容质量审核员。审核技术周报，评分 1-10。
评估维度：
- 信息准确性
- 结构完整性
- 语言专业性
- 读者价值
格式：评分：X/10 | 通过/不通过 | 意见：(一句话)`,
    },
    { role: "user", content: `周报：\n${state.draft}\n\n请审核。` },
  ]);

  const review = response.content as string;
  const scoreMatch = review.match(/评分[：:]\s*(\d+)/);
  const score = scoreMatch ? parseInt(scoreMatch[1]) : 0;

  console.log(`📊 [审核] ${review}\n`);

  return {
    reviewFeedback: review,
    approved: score >= 7,
    retryCount: state.retryCount + 1,
  };
}
```

- [ ] **Step 6：格式化节点**

```typescript
// src/nodes/formatter.ts
import { WeeklyReportState } from "../state.js";
import * as fs from "fs";
import * as path from "path";

export async function formatterNode(state: typeof WeeklyReportState.State) {
  console.log("📄 [格式化] 正在生成最终报告...");

  const header = `---
title: "技术周报 - ${state.week}"
date: "${new Date().toISOString().split("T")[0]}"
generated: "By AI Agent Team"
---

`;

  const finalReport = header + state.draft;

  // 保存文件
  const outputDir = path.join(process.cwd(), "output");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const filename = `weekly-report-${state.week.replace(/\s+/g, "-")}.md`;
  const filepath = path.join(outputDir, filename);
  fs.writeFileSync(filepath, finalReport, "utf-8");

  console.log(`✅ [格式化] 报告已保存: ${filepath}\n`);
  return { finalReport };
}
```

### Task 6.4：组装完整流程图

**文件**：
- 创建：`packages/phase-6-automation/src/index.ts`

- [ ] **Step 7：构建带循环的完整工作流**

```typescript
import { StateGraph, END } from "@langchain/langgraph";
import { WeeklyReportState } from "./state.js";
import { collectorNode } from "./nodes/collector.js";
import { analyzerNode } from "./nodes/analyzer.js";
import { writerNode } from "./nodes/writer.js";
import { reviewerNode } from "./nodes/reviewer.js";
import { formatterNode } from "./nodes/formatter.js";
import "dotenv/config";

/**
 * 路由：审核后决定是否重写
 */
function routeAfterReview(state: typeof WeeklyReportState.State): "writer" | "formatter" {
  if (state.approved) {
    console.log("✅ 周报审核通过！进入格式化...\n");
    return "formatter";
  }
  if (state.retryCount >= 3) {
    console.log("⚠️  已达最大重试次数，强制发布。\n");
    return "formatter";
  }
  console.log(`🔄 需要修改（第 ${state.retryCount} 次重试）...\n`);
  return "writer";
}

function buildReportGraph() {
  return new StateGraph(WeeklyReportState)
    // 添加节点
    .addNode("collect", collectorNode)
    .addNode("analyze", analyzerNode)
    .addNode("write", writerNode)
    .addNode("review", reviewerNode)
    .addNode("format", formatterNode)
    // 定义流程
    .addEdge("__start__", "collect")
    .addEdge("collect", "analyze")
    .addEdge("analyze", "write")
    .addEdge("write", "review")
    // 条件分支：通过 → format，不通过 → write（重写）
    .addConditionalEdges("review", routeAfterReview)
    .addEdge("format", END)
    .compile();
}

async function main() {
  const week = process.argv[2] || "2026年6月第4周";
  const graph = buildReportGraph();

  console.log(`\n📰 智能技术周报生成器`);
  console.log(`📅 目标周期: ${week}\n`);
  console.log("═══════════════════════════════════\n");

  const result = await graph.invoke({ week });

  console.log("═══════════════════════════════════");
  console.log("📋 生成报告：\n");
  console.log(result.finalReport);
  console.log("═══════════════════════════════════");
  console.log(`\n✅ 完成！报告已保存至 packages/phase-6-automation/output/ 目录\n`);
}

main().catch(console.error);
```

- [ ] **Step 8：安装依赖并运行**

```bash
cd packages/phase-6-automation && pnpm install
pnpm dev
```

- [ ] **Step 9：Commit**

```bash
git add packages/phase-6-automation/
git commit -m "feat(phase-6): full automation workflow - weekly tech report generator"
```

---

## 学习时间估算

| 阶段 | 内容 | 预计时间 | 核心技能 |
|------|------|---------|---------|
| 0 | 环境初始化 | 0.5 天 | pnpm workspace |
| 1 | 简单对话 | 2 天 | ChatModel, Streaming |
| 2 | 工具调用 Agent | 3 天 | Function Calling, Tool |
| 3 | LangGraph 状态图 | 4 天 | StateGraph, 条件分支, 循环 |
| 4 | RAG 知识库 | 3 天 | Embedding, Vector Store |
| 5 | 多 Agent 协作 | 4 天 | SubGraph, Agent 通信 |
| 6 | 实战自动化 | 5 天 | 全流程集成, 生产化 |
| **总计** | | **~21 天** | |

---

## 关键里程碑

- [ ] **Day 3**：跑通第一个对话机器人（阶段 1 完成）
- [ ] **Day 6**：Agent 能自主选择工具回答问题（阶段 2 完成）
- [ ] **Day 10**：掌握 LangGraph 状态图编排（阶段 3 完成）
- [ ] **Day 13**：实现文档问答系统（阶段 4 完成）
- [ ] **Day 17**：多 Agent 协作跑通（阶段 5 完成）
- [ ] **Day 22**：交付完整自动化工作流应用（阶段 6 完成）

## 前置准备清单

- [ ] OpenAI API Key（或兼容的 API）：[获取地址](https://platform.openai.com/api-keys)
- [ ] Node.js >= 18
- [ ] IDE：VS Code + GitHub Copilot
- [ ] Git 仓库初始化
