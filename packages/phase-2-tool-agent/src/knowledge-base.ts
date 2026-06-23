/**
 * 内置技术知识库
 *
 * 用于 search_knowledge 工具的数据源，
 * 包含 15 条常见技术概念的 key-value 映射。
 */

export const KNOWLEDGE_BASE: Record<string, string> = {
  langchain:
    "LangChain 是一个用于构建 LLM（大语言模型）应用的开源框架，提供了 Chains、Agents、Tools 等抽象。它支持 Python 和 JavaScript/TypeScript 两种语言，是目前最流行的 LLM 应用开发框架之一。",
  langgraph:
    "LangGraph 是 LangChain 团队推出的扩展库，用于构建有状态的、多步骤的 Agent 工作流。它基于图（Graph）的概念，支持节点（Node）、边（Edge）和条件分支（Conditional Edge），适合构建复杂的多 Agent 协作系统。",
  "react pattern":
    "ReAct（Reasoning + Acting）是一种 AI 推理模式，让模型交替进行「思考」和「行动」。模型先推理下一步该做什么，然后调用工具执行，再根据结果继续推理。这种模式让 Agent 能自主解决复杂问题。",
  "function calling":
    "Function Calling（函数调用）是 LLM 调用外部工具/API 的能力。通过定义函数名称、描述和参数 Schema，模型可以在需要时自动选择并调用合适的函数，从而突破纯文本生成的限制。",
  rag: "RAG（Retrieval-Augmented Generation，检索增强生成）是一种结合信息检索和文本生成的技术。先从知识库中检索相关文档片段，再将其作为上下文提供给 LLM 生成回答，有效减少幻觉问题。",
  embedding:
    "Embedding（向量嵌入）是将文本、图片等数据转换为固定长度的数值向量的技术。语义相近的文本在向量空间中距离更近，是实现语义搜索、聚类等任务的基础。",
  "vector store":
    "Vector Store（向量数据库）是专门存储和检索向量数据的数据库，支持基于向量相似度的快速搜索。常见的向量数据库包括 Pinecone、Milvus、Weaviate 和 Chroma。",
  typescript:
    "TypeScript 是 Microsoft 开发的 JavaScript 超集，添加了静态类型系统。它在前端开发和 Node.js 后端开发中广泛使用，是构建大型项目的主流选择。",
  nodejs:
    "Node.js 是一个基于 Chrome V8 引擎的 JavaScript 运行环境，让 JavaScript 可以在服务器端运行。它采用事件驱动、非阻塞 I/O 模型，适合构建高性能的网络应用。",
  react:
    "React 是 Meta（原 Facebook）开发的用于构建用户界面的 JavaScript 库。它采用组件化思想和虚拟 DOM 机制，是目前最流行的前端框架之一。",
  sse: "SSE（Server-Sent Events，服务器推送事件）是一种允许服务器向客户端推送实时数据的技术。与 WebSocket 不同，SSE 是单向通信（服务器→客户端），基于 HTTP 协议，实现更简单。",
  "agent executor":
    "AgentExecutor 是 LangChain 中用于运行 Agent 的组件。它管理 Agent 的「思考→行动→观察」循环，直到任务完成或达到最大步数。AgentExecutor 封装了工具调用、错误处理等复杂逻辑。",
  stateGraph:
    "StateGraph 是 LangGraph 的核心概念，用于定义有状态的工作流图。每个节点接收一个状态对象，处理后返回更新后的状态。边定义了节点间的流转关系，支持条件分支和循环。",
  monorepo:
    "Monorepo（单仓库）是一种将多个相关项目放在同一个代码仓库中管理的策略。配合 pnpm workspace 或 Turborepo 等工具，可以共享依赖、统一构建、简化协作。",
  "prompt engineering":
    "Prompt Engineering（提示工程）是设计和优化给 LLM 的输入提示（Prompt）的技术。好的 Prompt 能显著提升模型输出质量，包括角色设定、少样本示例（Few-shot）、思维链（Chain-of-Thought）等技巧。",
};

/**
 * 在知识库中搜索匹配的内容
 *
 * 匹配策略：
 *   1. 精确匹配 key
 *   2. 关键词包含匹配
 *   3. 分词后部分匹配
 *
 * @param keyword 搜索关键词
 * @returns 搜索结果，包含匹配到的条目和匹配方式
 */
export function searchKnowledge(keyword: string): {
  found: boolean;
  results: { key: string; value: string }[];
  message: string;
} {
  const lower = keyword.toLowerCase().trim();
  const results: { key: string; value: string }[] = [];

  // 策略 1：精确匹配
  if (KNOWLEDGE_BASE[lower]) {
    results.push({ key: lower, value: KNOWLEDGE_BASE[lower] });
  }

  // 策略 2：key 包含关键词（如搜索 "agent" 匹配 "agent executor"）
  for (const [key, value] of Object.entries(KNOWLEDGE_BASE)) {
    if (key !== lower && key.includes(lower)) {
      results.push({ key, value });
    }
  }

  // 策略 3：关键词包含在 key 中（如搜索 "react pattern" 匹配 "react"）
  // 拆词后匹配
  const tokens = lower.split(/\s+/);
  for (const [key, value] of Object.entries(KNOWLEDGE_BASE)) {
    const alreadyFound = results.some((r) => r.key === key);
    if (alreadyFound) continue;
    if (tokens.some((t) => key.includes(t))) {
      results.push({ key, value });
    }
  }

  if (results.length === 0) {
    return {
      found: false,
      results: [],
      message: `未找到与「${keyword}」相关的知识条目。当前知识库收录了以下主题：${Object.keys(KNOWLEDGE_BASE).join("、")}`,
    };
  }

  return {
    found: true,
    results,
    message: `找到 ${results.length} 条与「${keyword}」相关的知识条目。`,
  };
}
