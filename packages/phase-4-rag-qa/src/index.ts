/**
 * 阶段 4：RAG 知识库问答 — 统一入口
 *
 * 功能：
 *   1. 加载示例文档并分割
 *   2. 初始化向量存储（优先 Embedding，自动降级关键词匹配）
 *   3. CLI 交互式问答
 *
 * 使用方式：
 *   cd packages/phase-4-rag-qa
 *   pnpm dev
 *
 *   强制关键词模式：
 *   pnpm dev -- --keyword
 */

import * as readline from "readline";
import * as path from "path";
import { loadAndSplitDocument } from "./document-loader.js";
import { initializeVectorStore, getStoreMode, getEmbeddingProvider } from "./vector-store.js";
import { askQuestion } from "./qa-chain.js";

// ============================================================
// 配置
// ============================================================

/** 示例文档路径 */
const SAMPLE_DOC = path.join(__dirname, "../docs/sample.txt");

/** 是否强制使用关键词模式 */
const FORCE_KEYWORD = process.argv.includes("--keyword");

// ============================================================
// CLI 交互入口
// ============================================================

async function main() {
  console.log("=".repeat(50));
  console.log("📚 阶段 4：RAG 知识库问答");
  if (FORCE_KEYWORD) {
    console.log("   模式: 关键词匹配（强制）");
  }
  console.log("=".repeat(50));

  // 1. 加载并分割文档
  console.log("\n📄 步骤 1: 加载文档...");
  let docs;
  try {
    docs = await loadAndSplitDocument(SAMPLE_DOC);
  } catch (error: any) {
    console.error(`\n❌ 文档加载失败: ${error.message}`);
    console.log("请确保 docs/sample.txt 文件存在");
    process.exit(1);
  }

  // 2. 初始化向量存储（自动降级，不会失败）
  console.log("\n🗄️ 步骤 2: 初始化向量存储...");
  try {
    await initializeVectorStore(docs, FORCE_KEYWORD);
  } catch (error: any) {
    // 理论上不会走到这里（已内置降级），但保留兜底
    console.error(`\n❌ 存储初始化失败: ${error.message}`);
    process.exit(1);
  }

  const mode = getStoreMode();
  const provider = getEmbeddingProvider();
  const providerLabels: Record<string, string> = {
    zhipu: "智谱 GLM",
    openai: "OpenAI",
    keyword: "本地关键词",
  };
  const modeLabel =
    mode === "embedding"
      ? `🧠 向量检索 (${providerLabels[provider] || provider})`
      : "🔤 关键词匹配";

  // 3. CLI 问答循环
  console.log(`\n✅ 准备就绪！当前检索模式: ${modeLabel}`);
  console.log("   输入 'exit' 退出，输入 'docs' 查看文档信息");
  console.log("   输入 'help' 查看帮助\n");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestionCLI = (): Promise<string> =>
    new Promise((resolve) => {
      rl.question("👤 你: ", (answer) => resolve(answer));
    });

  while (true) {
    const input = await askQuestionCLI();

    // 退出命令
    if (input.toLowerCase() === "exit") {
      console.log("👋 再见！");
      break;
    }

    // 查看文档信息
    if (input.toLowerCase() === "docs") {
      console.log(`\n📄 已加载文档: ${SAMPLE_DOC}`);
      console.log(`   文档片段数: ${docs.length}`);
      console.log(`   片段大小: ~500 字符`);
      console.log(`   重叠大小: 50 字符`);
      console.log(`   检索模式: ${modeLabel}`);
      continue;
    }

    // 帮助命令
    if (input.toLowerCase() === "help") {
      console.log("\n📖 帮助信息:");
      console.log("   直接输入问题即可开始问答");
      console.log("   输入 'docs' 查看已加载的文档信息");
      console.log("   输入 'exit' 退出程序");
      console.log(`   当前检索模式: ${modeLabel}`);
      console.log("\n💡 示例问题:");
      console.log("   - 什么是 LangChain.js？");
      console.log("   - RAG 的工作原理是什么？");
      console.log("   - 如何选择合适的 LLM 模型？");
      console.log("   - 如何处理 API 限流？");
      continue;
    }

    // 空输入跳过
    if (!input.trim()) continue;

    // 执行问答
    try {
      await askQuestion(input);
    } catch (error: any) {
      console.error(`\n❌ 出错了: ${error.message}`);
      console.log("   请检查 API Key 配置或网络连接。");
    }
  }

  rl.close();
}

// ============================================================
// 启动
// ============================================================

main().catch((error) => {
  console.error("❌ 执行失败:", error instanceof Error ? error.message : error);
  console.log("请检查 API Key 配置和网络连接");
  process.exit(1);
});
