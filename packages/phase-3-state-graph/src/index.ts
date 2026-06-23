/**
 * 阶段 3：LangGraph 状态图 — 统一入口
 *
 * 支持两种流程：
 *   pnpm dev -- research   → 研究→总结 线性流程
 *   pnpm dev -- review     → 写稿→审核→重写 循环流程
 */
import { runResearchSummary } from "./research-summary.js";
import { runReviewCycle } from "./review-cycle.js";

async function main() {
  const mode = process.argv[2];

  switch (mode) {
    case "research": {
      const result = await runResearchSummary(
        "LangGraph 状态图的工作原理"
      );
      // 可选：打印关键信息摘要
      console.log(`\n📊 主题：${result.topic}`);
      console.log(`📊 总结要点：${result.summary.substring(0, 100)}...`);
      break;
    }

    case "review": {
      const result = await runReviewCycle(
        "TypeScript 装饰器的使用场景"
      );
      console.log(`\n📊 最终评分：${result.score}/10`);
      console.log(`📊 最终草稿（前 300 字）：\n${result.draft.substring(0, 300)}...`);
      break;
    }

    default:
      console.log("╔══════════════════════════════════════════════╗");
      console.log("║  阶段 3：LangGraph 状态图                    ║");
      console.log("╠══════════════════════════════════════════════╣");
      console.log("║  用法:                                      ║");
      console.log("║    pnpm dev -- research  研究→总结 线性流程  ║");
      console.log("║    pnpm dev -- review    写稿→审核→重写 循环 ║");
      console.log("╚══════════════════════════════════════════════╝");
  }
}

main().catch((error) => {
  console.error("❌ 执行失败:", error instanceof Error ? error.message : error);
  console.log("请检查 API Key 配置和网络连接");
  process.exit(1);
});
