/**
 * RAG 问答链模块
 *
 * 职责：
 *   1. 接收用户问题
 *   2. 检索相关文档片段
 *   3. 构建 Prompt
 *   4. 调用 LLM 生成回答
 *   5. 处理未知问题降级
 */

import { createModel } from "@agent-dev/model-provider";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { similaritySearch } from "./vector-store.js";
import { Document } from "@langchain/core/documents";

// ============================================================
// Prompt 模板
// ============================================================

/**
 * RAG 问答 Prompt 模板
 *
 * 包含上下文和问题，指导模型基于上下文回答
 * 如果上下文无相关信息，要求模型明确告知
 */
const QA_PROMPT = ChatPromptTemplate.fromTemplate(`
你是一个专业的技术文档助手。请根据以下上下文回答用户的问题。

重要规则：
1. 只根据提供的上下文回答，不要编造信息
2. 如果上下文中没有相关信息，请明确告知"未找到相关信息"
3. 回答要准确、简洁、有帮助
4. 使用中文回答

上下文：
{context}

问题：{question}

回答：
`);

// ============================================================
// 辅助函数
// ============================================================

/**
 * 格式化检索结果为上下文字符串
 *
 * @param docs 文档片段数组
 * @returns 格式化后的上下文字符串
 */
function formatDocs(docs: Document[]): string {
  return docs
    .map((doc, i) => `[片段 ${i + 1}]\n${doc.pageContent}`)
    .join("\n\n");
}

// ============================================================
// 核心函数
// ============================================================

/**
 * RAG 问答
 *
 * @param question 用户问题
 * @param topK 检索的片段数量（默认 3）
 * @returns 回答内容和参考片段
 *
 * @example
 * ```typescript
 * const { answer, sources } = await askQuestion("什么是 RAG？");
 * console.log(answer);
 * console.log(`参考了 ${sources.length} 个片段`);
 * ```
 */
export async function askQuestion(
  question: string,
  topK: number = 3
): Promise<{ answer: string; sources: Document[] }> {
  console.log(`\n❓ 问题: ${question}`);

  // 1. 检索相关文档
  const relevantDocs = await similaritySearch(question, topK);

  // 2. 检查是否有相关结果
  if (relevantDocs.length === 0) {
    const answer = "未找到相关信息。请尝试更换关键词或添加更多文档。";
    console.log(`\n💡 回答:\n${answer}`);
    return { answer, sources: [] };
  }

  // 3. 格式化上下文
  const context = formatDocs(relevantDocs);

  // 4. 构建 Prompt
  const prompt = await QA_PROMPT.format({
    context,
    question,
  });

  // 5. 调用 LLM 生成回答
  const model = createModel({ temperature: 0.3 });
  const response = await model.invoke(prompt);
  const answer = response.content as string;

  // 6. 输出结果
  console.log(`\n💡 回答:\n${answer}`);
  console.log(`\n📚 参考片段: ${relevantDocs.length} 个`);

  return {
    answer,
    sources: relevantDocs,
  };
}

/**
 * 带降级处理的 RAG 问答
 *
 * 如果检索结果相似度太低，自动降级为"未找到相关信息"
 *
 * @param question 用户问题
 * @param topK 检索的片段数量（默认 3）
 * @param similarityThreshold 相似度阈值（默认 0.5，低于此值视为不相关）
 * @returns 回答内容和参考片段
 */
export async function askQuestionWithFallback(
  question: string,
  topK: number = 3,
  similarityThreshold: number = 0.5
): Promise<{ answer: string; sources: Document[] }> {
  console.log(`\n❓ 问题: ${question}`);

  // 1. 使用带分数的检索
  const { similaritySearchWithScore } = await import("./vector-store.js");
  const results = await similaritySearchWithScore(question, topK);

  // 2. 过滤低相似度结果
  const filteredResults = results.filter(([_, score]) => score < similarityThreshold);

  if (filteredResults.length === 0) {
    const answer = "未找到与问题高度相关的信息。请尝试更换关键词。";
    console.log(`\n💡 回答:\n${answer}`);
    return { answer, sources: [] };
  }

  // 3. 提取文档
  const relevantDocs = filteredResults.map(([doc]) => doc);

  // 4. 格式化上下文
  const context = formatDocs(relevantDocs);

  // 5. 构建 Prompt
  const prompt = await QA_PROMPT.format({
    context,
    question,
  });

  // 6. 调用 LLM
  const model = createModel({ temperature: 0.3 });
  const response = await model.invoke(prompt);
  const answer = response.content as string;

  // 7. 输出结果
  console.log(`\n💡 回答:\n${answer}`);
  console.log(`\n📚 参考片段: ${relevantDocs.length} 个`);

  return {
    answer,
    sources: relevantDocs,
  };
}
