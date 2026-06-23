/**
 * 阶段 2：工具调用 Agent（ReAct 模式）
 *
 * 核心概念：Tool 定义、ReAct 循环、Agent 决策
 *
 * 手写 ReAct 循环（不使用 AgentExecutor）：
 *   用户输入 → model.bindTools(tools).invoke(messages)
 *     → 有 tool_calls? → 执行工具 → 追加 ToolMessage → 再次 invoke
 *     → 无 tool_calls? → 输出最终回复
 *
 * 使用方式：
 *   cd packages/phase-2-tool-agent
 *   pnpm dev
 */

import {
  AIMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import * as readline from "readline";
import { createModel } from "@agent-dev/model-provider";
import { tools } from "./tools/index.js";

// ============================================================
// 常量配置
// ============================================================

/** ReAct 循环最大轮数，防止无限循环 */
const MAX_ROUNDS = 10;

/** System Prompt：引导模型使用工具 */
const SYSTEM_PROMPT = `你是一个助手，可以调用工具来完成用户的请求。
当需要计算、查询日期时间或搜索技术知识时，请使用对应的工具。
收到工具返回的结果后，用自然语言向用户清晰地解释结果。
如果工具返回了错误，请尝试修正参数后重新调用，或向用户说明问题。`;

// ============================================================
// 工具映射：名称 → 工具实例
// ============================================================

const toolMap = new Map(tools.map((t) => [t.name, t]));

// ============================================================
// ReAct 循环核心逻辑
// ============================================================

/**
 * 运行 ReAct Agent 循环
 *
 * @param messages 当前对话消息列表（含 System、历史、用户输入）
 * @returns LLM 的最终文本回复
 */
async function runReActLoop(messages: BaseMessage[]): Promise<string> {
  // 创建绑定了工具的模型（temperature=0 确保确定性行为）
  const model = createModel({ temperature: 0 });
  const modelWithTools = model.bindTools(tools);

  for (let round = 1; round <= MAX_ROUNDS; round++) {
    // 调用模型
    const response = await modelWithTools.invoke(messages);

    // 检查是否有工具调用
    const toolCalls = (response as AIMessage).tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      console.log(`\n🔧 [第 ${round} 轮·工具调用] 共 ${toolCalls.length} 个`);

      // 将模型的 AIMessage 加入消息历史
      messages.push(response);

      // 依次执行每个工具调用
      for (const tc of toolCalls) {
        console.log(`   📤 调用: ${tc.name}(${JSON.stringify(tc.args)})`);

        const tool = toolMap.get(tc.name);
        let result: string;

        if (!tool) {
          result = JSON.stringify({
            error: true,
            message: `未找到工具: ${tc.name}，可用工具: ${[...toolMap.keys()].join(", ")}`,
          });
        } else {
          try {
            result = await tool.invoke(tc.args);
            console.log(`   📥 返回: ${result.slice(0, 150)}${result.length > 150 ? "..." : ""}`);
          } catch (error: any) {
            result = JSON.stringify({
              error: true,
              message: `工具执行异常: ${error.message}`,
            });
            console.log(`   ❌ 错误: ${error.message}`);
          }
        }

        // 追加 ToolMessage（带 tool_call_id 关联）
        messages.push(
          new ToolMessage({
            tool_call_id: tc.id!,
            content: result,
          })
        );
      }
    } else {
      // 没有工具调用，返回最终文本回复
      const content =
        typeof response.content === "string"
          ? response.content
          : JSON.stringify(response.content);
      return content;
    }
  }

  // 超出最大轮数，返回提示
  return "⚠️ Agent 已达到最大推理轮数（10 轮），请简化您的问题后重试。";
}

// ============================================================
// CLI 交互入口
// ============================================================

async function interactiveAgent() {
  // 对话历史（持久化，多轮对话共享上下文）
  const history: BaseMessage[] = [
    new SystemMessage(SYSTEM_PROMPT),
  ];

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (): Promise<string> =>
    new Promise((resolve) => {
      rl.question("\n👤 你: ", (answer) => resolve(answer));
    });

  // 启动信息
  console.log("=".repeat(50));
  console.log("🤖 工具调用 Agent 已就绪（ReAct 模式）");
  console.log(`   可用工具: ${tools.map((t) => t.name).join(", ")}`);
  console.log("   输入 'exit' 退出，输入 'tools' 查看工具详情");
  console.log("=".repeat(50));

  while (true) {
    const userInput = await askQuestion();

    // 退出命令
    if (userInput.toLowerCase() === "exit") {
      console.log("👋 再见！");
      break;
    }

    // 查看工具详情
    if (userInput.toLowerCase() === "tools") {
      console.log("\n📋 可用工具详情:");
      for (const t of tools) {
        console.log(`   • ${t.name}: ${t.description.slice(0, 80)}...`);
      }
      continue;
    }

    // 空输入跳过
    if (!userInput.trim()) continue;

    // 构建本轮消息副本（SystemPrompt + 历史 + 最新用户输入）
    const messagesForThisTurn: BaseMessage[] = [
      ...history,
      new HumanMessage(userInput),
    ];

    try {
      const finalReply = await runReActLoop(messagesForThisTurn);

      // 输出最终回复
      console.log(`\n💬 [最终回复] ${finalReply}`);

      // 更新持久化历史
      history.push(new HumanMessage(userInput));
      history.push(new AIMessage(finalReply));

      // 限制历史长度，保留最近 20 条消息（10 轮对话）
      // SystemPrompt 始终保留在 index 0
      if (history.length > 21) {
        const system = history[0];
        history.splice(1, history.length - 20);
        history.unshift(system);
      }
    } catch (error: any) {
      console.error(`\n❌ 出错了: ${error.message}`);
      console.log("   请检查 API Key 配置或网络连接。");
    }
  }

  rl.close();
}

// 启动
interactiveAgent().catch(console.error);
