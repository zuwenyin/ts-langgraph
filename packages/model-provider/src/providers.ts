/**
 * 模型 Provider 预设配置
 * 通过 MODEL_PROVIDER 环境变量切换
 *
 * 支持 Provider：
 *   deepseek  — DeepSeek（默认）
 *   openai     — OpenAI / 任意 OpenAI 兼容 API
 *   qwen       — 通义千问（阿里 DashScope）
 *   zhipu      — 智谱 GLM（BigModel）
 *   moonshot   — Kimi（月之暗面）
 *
 * 最佳实践：
 *   核心函数 resolveProviderConfig(id, envMap) 不依赖 process.env，
 *   接受显式 env 映射作为参数 —— 可测试、可组合、无副作用。
 *   getProviderConfig() 是面向 CLI / 脚本的便捷包装。
 */

export interface ProviderConfig {
  model: string;
  baseURL: string;
  apiKey: string;
}

// ---- 静态默认值（不碰 process.env） ----

interface ProviderDefaults {
  label: string;
  model: string;
  baseURL: string;
}

const defaults: Record<string, ProviderDefaults> = {
  deepseek: {
    label: "DeepSeek",
    model: "deepseek-v4-flash",
    baseURL: "https://api.deepseek.com/v1",
  },
  openai: {
    label: "OpenAI",
    model: "gpt-4o-mini",
    baseURL: "https://api.openai.com/v1",
  },
  qwen: {
    label: "通义千问",
    model: "qwen-plus",
    baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  },
  zhipu: {
    label: "智谱 GLM",
    model: "glm-4-flash",
    baseURL: "https://open.bigmodel.cn/api/paas/v4",
  },
  moonshot: {
    label: "Kimi (月之暗面)",
    model: "moonshot-v1-8k",
    baseURL: "https://api.moonshot.cn/v1",
  },
};

/** 每个 Provider 映射的环境变量 key（也用于校验） */
export const PROVIDER_ENV_KEYS: Record<string, string> = {
  deepseek: "DEEPSEEK_API_KEY",
  openai: "OPENAI_API_KEY",
  qwen: "QWEN_API_KEY",
  zhipu: "ZHIPU_API_KEY",
  moonshot: "MOONSHOT_API_KEY",
};

// ---- 核心：纯函数，不依赖 process.env ----

/**
 * 根据 Provider id + 显式 env 映射解析配置
 *
 * 这是核心纯函数，不碰 process.env，可测试、可组合。
 * 单元测试只需传不同 envMap 即可覆盖所有分支。
 *
 * @param provider  Provider id，如 "deepseek"
 * @param envMap    环境变量映射，通常传 process.env 或测试 mock
 */
export function resolveProviderConfig(
  provider: string,
  envMap: Record<string, string | undefined> = {}
): ProviderConfig {
  const def = defaults[provider];

  if (!def) {
    const available = Object.keys(defaults).join(", ");
    throw new Error(
      `未知的 MODEL_PROVIDER: ${provider}，可选值: ${available}`
    );
  }

  const apiKeyEnv = PROVIDER_ENV_KEYS[provider];
  const apiKey = envMap[apiKeyEnv];

  if (!apiKey) {
    throw new Error(
      `缺少环境变量: ${apiKeyEnv}（${def.label} API Key 未配置）`
    );
  }

  const model =
    envMap[`${provider.toUpperCase()}_MODEL`] || def.model;
  const baseURL =
    envMap[`${provider.toUpperCase()}_BASE_URL`] || def.baseURL;

  return { model, baseURL, apiKey };
}

// ---- 便捷包装（面向 CLI / 脚本） ----

/**
 * 从 process.env 读取并解析 Provider 配置
 *
 * 这是面向终端用户的便捷函数，封装了 process.env 依赖。
 * 所有内部逻辑委托给纯函数 resolveProviderConfig。
 */
export function getProviderConfig(): ProviderConfig {
  const provider = process.env.MODEL_PROVIDER || "deepseek";
  const config = resolveProviderConfig(provider, process.env);

  const def = defaults[provider];
  console.log(`🔧 使用模型: ${def.label} / ${config.model}`);
  return config;
}

/** 列出所有可用 Provider 的 id 和名称 */
export function listProviders(): { id: string; label: string }[] {
  return Object.entries(defaults).map(([id, { label }]) => ({ id, label }));
}
