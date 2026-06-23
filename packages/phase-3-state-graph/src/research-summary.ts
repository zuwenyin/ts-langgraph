import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { createModel } from "@agent-dev/model-provider";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";

// ============================================================
// 工具函数：安全提取消息文本内容
// ============================================================
function extractContent(response: { content: unknown }): string {
  const content = response.content;
  if (typeof content === "string") {
    return content;
  }
  // @langchain/core v1.x 可能返回内容块数组
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && typeof block === "object" && "text" in block) {
          return String((block as Record<string, unknown>).text);
        }
        return "";
      })
      .join("");
  }
  return String(content);
}

// ============================================================
// 状态定义：研究→总结 流程的共享状态
// ============================================================
export const ResearchSummaryState = Annotation.Root({
  // 输入：研究主题
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 中间产物：研究结果（3-5 个关键要点）
  researchResult: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 最终产物：提炼后的总结
  summary: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
});

type ResearchState = typeof ResearchSummaryState.State;

// ============================================================
// 节点 1：研究节点 — 生成 3-5 个关键要点
// ============================================================
async function researchNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  console.log(`\n🔍 [研究节点] 正在研究: "${state.topic}"`);
  console.log("   ⏳ 等待 LLM 响应中（通常需要 10-30 秒，请耐心等待）...");

  try {
    const model = createModel({ temperature: 0.7 });

    const messages = [
      new SystemMessage(
        "你是一个技术研究员。根据用户给出的主题，生成 3-5 个关键要点。\n" +
          "每个要点用一句话概括核心发现，要点之间用换行分隔。\n" +
          "要求：内容准确、信息密度高、用中文回答。"
      ),
      new HumanMessage(`请研究以下主题：${state.topic}`),
    ];

    const response = await model.invoke(messages as any);
    const result = extractContent(response);

    console.log(`📚 研究结果：\n${result}`);
    return { researchResult: result };
  } catch (error) {
    console.error("❌ [研究节点] 执行失败:", error instanceof Error ? error.message : error);
    // 返回错误信息作为研究结果，让流程继续
    return { researchResult: `研究失败：${error instanceof Error ? error.message : "未知错误"}` };
  }
}

// ============================================================
// 节点 2：总结节点 — 提炼 3 条核心要点
// ============================================================
async function summaryNode(
  state: ResearchState
): Promise<Partial<ResearchState>> {
  console.log(`\n📝 [总结节点] 正在总结研究结果...`);
  console.log("   ⏳ 等待 LLM 响应中（通常需要 10-30 秒，请耐心等待）...");

  try {
    const model = createModel({ temperature: 0.3 });

    const messages = [
      new SystemMessage(
        "你是一个总结专家。根据研究材料，提炼出 3 条最核心的要点。\n" +
          "要求：\n" +
          "1. 每条要点不超过 50 个字\n" +
          "2. 用「① ② ③」格式编号\n" +
          "3. 比原文更简洁、更精炼\n" +
          "4. 用中文回答"
      ),
      new HumanMessage(
        `请根据以下研究结果进行总结：\n\n${state.researchResult}`
      ),
    ];

    const response = await model.invoke(messages as any);
    const result = extractContent(response);

    console.log(`✅ 总结结果：\n${result}`);
    return { summary: result };
  } catch (error) {
    console.error("❌ [总结节点] 执行失败:", error instanceof Error ? error.message : error);
    return { summary: `总结失败：${error instanceof Error ? error.message : "未知错误"}` };
  }
}

// ============================================================
// 构建图：START → research → summary → END
// ============================================================
const researchSummaryGraph = new StateGraph(ResearchSummaryState)
  .addNode("research", researchNode)
  .addNode("summarize", summaryNode)
  .addEdge(START, "research")
  .addEdge("research", "summarize")
  .addEdge("summarize", END)
  .compile();

// ============================================================
// 对外入口函数
// ============================================================
export async function runResearchSummary(
  topic: string
): Promise<typeof ResearchSummaryState.State> {
  console.log("=" .repeat(50));
  console.log("📋 流程 1：研究 → 总结（线性流程）");
  console.log("=".repeat(50));

  const result = await researchSummaryGraph.invoke({ topic });

  console.log("\n" + "=".repeat(50));
  console.log("🎉 流程 1 完成！");
  console.log("=".repeat(50));

  return result;
}
