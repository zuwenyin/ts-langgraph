import { HumanMessage, SystemMessage, AIMessage, BaseMessage } from "@langchain/core/messages";
import * as readline from "readline";
import { createModel } from "@agent-dev/model-provider";

async function interactiveChat() {
  const history: BaseMessage[] = [
    new SystemMessage("你是一个友好的编程助手，回答简洁明了。输入 'exit' 退出。"),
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

    // 流式输出
    const streamModel = createModel({ temperature: 0.7, streaming: true });
    process.stdout.write("🤖 AI: ");
    const stream = await streamModel.stream(history);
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
