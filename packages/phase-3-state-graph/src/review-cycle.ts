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
// 状态定义：写稿→审核→重写 循环流程的共享状态
// ============================================================
export const ReviewCycleState = Annotation.Root({
  // 输入：写作主题
  topic: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 当前草稿内容
  draft: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 审核评分（1-10）
  score: Annotation<number>({
    reducer: (_, update) => update,
    default: () => 0,
  }),
  // 审核意见/改进建议
  feedback: Annotation<string>({
    reducer: (_, update) => update,
    default: () => "",
  }),
  // 已重试次数
  retryCount: Annotation<number>({
    reducer: (_, update) => update,
    default: () => 0,
  }),
});

type ReviewState = typeof ReviewCycleState.State;

// ============================================================
// 最大重试次数
// ============================================================
const MAX_RETRIES = 3;

// ============================================================
// 节点 1：写稿节点 — 生成/重写草稿
// ============================================================
async function writeDraftNode(
  state: ReviewState
): Promise<Partial<ReviewState>> {
  const round = state.retryCount + 1;

  if (state.retryCount === 0) {
    // 首次写作
    console.log(`\n✍️ [写稿节点] 第 ${round} 轮写作...`);
  } else {
    // 重写：根据审核意见修改
    console.log(`\n✍️ [写稿节点] 第 ${round} 轮重写（根据审核意见修改）...`);
    console.log(`   上一轮审核意见：${state.feedback}`);
  }
  console.log("   ⏳ 等待 LLM 响应中（通常需要 10-30 秒）...");

  try {
    const model = createModel({ temperature: 0.7 });

  const systemPrompt = new SystemMessage(
    "你是一个技术写作者。请根据主题撰写一篇 200-300 字的技术短文。\n" +
      "要求：\n" +
      "1. 内容有深度、逻辑清晰\n" +
      "2. 使用中文撰写\n" +
      "3. 包含具体的例子或代码片段"
  );

  let userPrompt: HumanMessage;
  if (state.retryCount === 0) {
    userPrompt = new HumanMessage(
      `请就以下主题撰写技术短文：${state.topic}`
    );
  } else {
    // 重写时附带反馈
    userPrompt = new HumanMessage(
      `请根据以下审核意见修改文章：\n\n` +
        `【审核意见】\n${state.feedback}\n\n` +
        `【当前草稿】\n${state.draft}\n\n` +
        `请重新撰写一篇改进后的技术短文（200-300 字），主题仍是：${state.topic}`
    );
  }

    const response = await model.invoke([systemPrompt, userPrompt] as any);
    const draft = extractContent(response);

    console.log(`📄 草稿内容（约 ${draft.length} 字）：\n${draft.substring(0, 200)}...`);

    return {
      draft,
      retryCount: state.retryCount + 1,
    };
  } catch (error) {
    console.error("❌ [写稿节点] 执行失败:", error instanceof Error ? error.message : error);
    return {
      draft: `写作失败：${error instanceof Error ? error.message : "未知错误"}`,
      retryCount: state.retryCount + 1,
    };
  }
}

// ============================================================
// 节点 2：审核节点 — 评分并给出意见
// ============================================================
async function reviewNode(
  state: ReviewState
): Promise<Partial<ReviewState>> {
  console.log(`\n🔍 [审核节点] 正在审核第 ${state.retryCount} 轮草稿...`);
  console.log("   ⏳ 等待 LLM 响应中（通常需要 10-30 秒）...");

  try {
    const model = createModel({ temperature: 0.2 });

  const messages = [
    new SystemMessage(
      "你是一个严格的内容审核员。请审核以下技术短文，按以下格式输出：\n\n" +
        "评分：X/10\n" +
        "意见：（具体指出优点和不足，以及改进建议）\n\n" +
        "评分标准：\n" +
        "- 内容深度（3分）\n" +
        "- 逻辑清晰度（3分）\n" +
        "- 语言表达（2分）\n" +
        "- 实用性（2分）\n" +
        "- ≥7 分表示通过\n\n" +
        "注意：务必严格按照 「评分：X/10」 格式输出第一行。"
    ),
    new HumanMessage(`请审核以下技术短文：\n\n${state.draft}`),
  ];

  const response = await model.invoke(messages as any);
  const reviewText = extractContent(response);

  console.log(`📋 审核结果：\n${reviewText}`);

  // 从审核文本中提取评分
  let score = 0;
  // 尝试匹配「评分：X/10」格式
  const scoreMatch = reviewText.match(/评分[：:]\s*(\d+)\s*\/\s*10/);
  if (scoreMatch) {
    score = parseInt(scoreMatch[1], 10);
  } else {
    // 备选匹配：任何 X/10 格式
    const altMatch = reviewText.match(/(\d+)\s*\/\s*10/);
    if (altMatch) {
      score = parseInt(altMatch[1], 10);
    }
  }

  // 解析失败降级处理
  if (score === 0) {
    console.log("⚠️ 评分解析失败，默认评分为 0（将触发重写）");
  }

  // 提取意见部分（去掉评分行）
  let feedback = reviewText
    .replace(/评分[：:]\s*\d+\s*\/\s*10\s*\n?/, "")
    .trim();
  if (!feedback) {
    feedback = reviewText;
  }

  return { score, feedback };
  } catch (error) {
    console.error("❌ [审核节点] 执行失败:", error instanceof Error ? error.message : error);
    return {
      score: 0,
      feedback: `审核失败：${error instanceof Error ? error.message : "未知错误"}`,
    };
  }
}

// ============================================================
// 条件路由函数：根据评分和重试次数决定下一步
// ============================================================
function routeAfterReview(state: ReviewState): string {
  console.log(`\n🎯 当前评分：${state.score}/10 | 已重试：${state.retryCount}/${MAX_RETRIES}`);

  // 审核通过
  if (state.score >= 7) {
    console.log("✅ 审核通过！");
    return END;
  }

  // 已达最大重试次数
  if (state.retryCount >= MAX_RETRIES) {
    console.log(`⚠️ 已达最大重试次数(${MAX_RETRIES})，强制结束`);
    return END;
  }

  // 进入下一轮重写
  console.log(`🔄 评分 ${state.score}/10 < 7，进入第 ${state.retryCount + 1} 轮重写`);
  return "writeDraft";
}

// ============================================================
// 构建图：START → writeDraft → review ─┬─ (score >= 7) ──→ END
//                                      ├─ (retry >= 3) ──→ END
//                                      └─ (否则) ────→ writeDraft (循环)
// ============================================================
const reviewCycleGraph = new StateGraph(ReviewCycleState)
  .addNode("writeDraft", writeDraftNode)
  .addNode("review", reviewNode)
  .addEdge(START, "writeDraft")
  .addEdge("writeDraft", "review")
  .addConditionalEdges("review", routeAfterReview, {
    writeDraft: "writeDraft",
    [END]: END,
  })
  .compile();

// ============================================================
// 对外入口函数
// ============================================================
export async function runReviewCycle(
  topic: string
): Promise<typeof ReviewCycleState.State> {
  console.log("=".repeat(50));
  console.log("📋 流程 2：写稿 → 审核 → 重写（条件循环）");
  console.log("=".repeat(50));

  const result = await reviewCycleGraph.invoke({ topic });

  console.log("\n" + "=".repeat(50));
  console.log("🎉 流程 2 完成！");
  console.log(`   最终评分：${result.score}/10`);
  console.log(`   总轮次：${result.retryCount}`);
  console.log("=".repeat(50));

  return result;
}
