import { ChatOpenAI } from "@langchain/openai";
import { getProviderConfig } from "./providers.js";

/**
 * 统一模型创建函数
 * 所有阶段统一使用此工厂创建模型实例
 */
export function createModel(options?: {
  temperature?: number;
  streaming?: boolean;
}) {
  const config = getProviderConfig();
    console.log('vconfig.model',config.model);

  return new ChatOpenAI({
    model: config.model,
    temperature: options?.temperature ?? 0.7,
    streaming: options?.streaming ?? false,
    configuration: {
      baseURL: config.baseURL,
      apiKey: config.apiKey,
    },
  });
}
