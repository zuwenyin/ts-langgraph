/**
 * @agent-dev/model-provider — 统一模型配置管理
 *
 * 职责：
 *   1. 自动加载 .env（调用方无需手动 dotenv.config）
 *   2. 管理多 Provider 预设配置
 *   3. 提供模型工厂函数
 *
 * 使用：
 *   import { createModel } from "@agent-dev/model-provider";
 *   const model = createModel({ temperature: 0.7, streaming: true });
 */

// 模块初始化：自动加载环境变量
import { ensureEnvLoaded } from "./env-loader.js";
ensureEnvLoaded();

// 类型导出
export type { ProviderConfig } from "./providers.js";

// 函数导出
export {
  getProviderConfig,
  resolveProviderConfig,
  listProviders,
  PROVIDER_ENV_KEYS,
} from "./providers.js";
export { createModel } from "./model-factory.js";
export { loadEnv } from "./env-loader.js";
