/**
 * 向量存储管理模块
 *
 * 职责：
 *   1. 多 Provider Embedding（智谱 / OpenAI / ...）
 *   2. 创建内存向量存储
 *   3. 添加文档到存储
 *   4. 相似度检索
 *   5. 关键词匹配降级方案（无需任何 API）
 *
 * Embedding Provider 优先级（自动检测已配置的 Key）：
 *   1. 智谱 GLM  — embedding-2（国内首选，OpenAI 兼容）
 *   2. OpenAI     — text-embedding-3-small
 *   3. 关键词匹配 — 本地计算，零依赖
 */

import { OpenAIEmbeddings } from "@langchain/openai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { Document } from "@langchain/core/documents";

// ============================================================
// 存储模式
// ============================================================

/** 当前存储模式 */
type StoreMode = "embedding" | "keyword";

/** Embedding Provider 标识 */
type EmbeddingProvider = "zhipu" | "openai" | "keyword";

/** 存储接口（MemoryVectorStore 和 KeywordStore 都实现此接口） */
interface StoreLike {
  similaritySearch(query: string, k?: number): Promise<Document[]>;
  similaritySearchWithScore(query: string, k?: number): Promise<[Document, number][]>;
}

// ============================================================
// 多 Provider Embedding 定义
// ============================================================

/** Embedding Provider 配置 */
interface EmbeddingProviderConfig {
  /** 显示名称 */
  label: string;
  /** 环境变量 Key 名 */
  apiKeyEnv: string;
  /** API 地址 */
  baseURL: string;
  /** 模型名 */
  model: string;
  /** 是否可用（已配置有效 Key + 网络可达） */
  isAvailable: () => boolean;
}

/**
 * 所有支持的 Embedding Provider 定义
 *
 * 智谱和 OpenAI 都是 OpenAI 兼容 API 格式，
 * 统一使用 @langchain/openai 的 OpenAIEmbeddings 类。
 */
const EMBEDDING_PROVIDERS: EmbeddingProviderConfig[] = [
  {
    label: "智谱 GLM (embedding-3)",
    apiKeyEnv: "ZHIPU_API_KEY",
    baseURL: "https://open.bigmodel.cn/api/paas/v4",
    model: "embedding-3",
    isAvailable() {
      const key = process.env[this.apiKeyEnv];
      return !!key && key !== "your-zhipu-key" && key.length > 10;
    },
  },
  {
    label: "OpenAI (text-embedding-3-small)",
    apiKeyEnv: "OPENAI_API_KEY",
    baseURL: "https://api.openai.com/v1",
    model: "text-embedding-3-small",
    isAvailable() {
      const key = process.env[this.apiKeyEnv];
      return !!key && key !== "sk-your-openai-key" && key.startsWith("sk-");
    },
  },
];

// ============================================================
// Embedding 工厂函数
// ============================================================

/**
 * 按优先级尝试创建 Embedding 模型
 *
 * 遍历 EMBEDDING_PROVIDERS，找到第一个已配置可用 Key 的 Provider 并尝试创建。
 * 成功则返回 embeddings + provider 信息，全部失败则抛错。
 *
 * @throws 所有 Provider 都不可用时抛出错误
 */
function createEmbeddings(): { embeddings: OpenAIEmbeddings; provider: EmbeddingProviderConfig } {
  for (const provider of EMBEDDING_PROVIDERS) {
    if (!provider.isAvailable()) {
      continue;
    }

    try {
      const embeddings = new OpenAIEmbeddings({
        model: provider.model,
        configuration: {
          apiKey: process.env[provider.apiKeyEnv],
          baseURL: provider.baseURL,
        },
      });

      console.log(`🧠 使用 Embedding Provider: ${provider.label}`);
      return { embeddings, provider };
    } catch {
      // 当前 Provider 构造失败，继续尝试下一个
      continue;
    }
  }

  throw new Error("未找到可用的 Embedding Provider，将使用关键词匹配模式");
}

// ============================================================
// 关键词匹配存储（零依赖降级方案）
// ============================================================

/**
 * 基于关键词匹配的内存存储
 *
 * 使用中文 unigram + bigram + 英文分词进行简单关键词匹配。
 * 无需任何外部 API，纯本地计算，适合 Demo 和离线场景。
 */
class KeywordStore implements StoreLike {
  private docs: Document[] = [];

  addDocuments(docs: Document[]): void {
    this.docs.push(...docs);
  }

  get docCount(): number {
    return this.docs.length;
  }

  /**
   * 分词：中文 unigram + bigram，英文按空格分词
   */
  private tokenize(text: string): Map<string, number> {
    const tokens = new Map<string, number>();

    const add = (token: string) => {
      if (token.length < 1) return;
      tokens.set(token, (tokens.get(token) || 0) + 1);
    };

    const segments = text.toLowerCase().split(/[\s，。！？；：、""''（）\(\)\[\]【】\{\}\-——…·\n\r\t]+/);

    for (const seg of segments) {
      if (!seg) continue;
      if (/[\u4e00-\u9fff]/.test(seg)) {
        const chars = seg.replace(/[^\u4e00-\u9fff]/g, "");
        for (let i = 0; i < chars.length; i++) {
          add(chars[i]);
          if (i < chars.length - 1) add(chars.substring(i, i + 2));
        }
      } else if (seg.length >= 2) {
        add(seg);
      }
    }

    return tokens;
  }

  /**
   * 得分 = 命中查询词数 / 查询词总数
   */
  private computeScore(queryTokens: Map<string, number>, docTokens: Map<string, number>): number {
    let hits = 0;
    let total = 0;

    for (const [token, queryCount] of queryTokens) {
      total += queryCount;
      hits += Math.min(queryCount, docTokens.get(token) || 0);
    }

    return total === 0 ? 0 : hits / total;
  }

  async similaritySearch(query: string, topK: number = 3): Promise<Document[]> {
    return (await this.similaritySearchWithScore(query, topK)).map(([doc]) => doc);
  }

  async similaritySearchWithScore(query: string, topK: number = 3): Promise<[Document, number][]> {
    const queryTokens = this.tokenize(query);

    const scored = this.docs
      .map((doc) => ({ doc, score: this.computeScore(queryTokens, this.tokenize(doc.pageContent)) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, topK).map((item) => [item.doc, item.score]);
  }
}

// ============================================================
// 全局状态
// ============================================================

let store: StoreLike | null = null;
let storeMode: StoreMode = "keyword";
let activeProvider: EmbeddingProvider = "keyword";

// ============================================================
// 核心函数
// ============================================================

/**
 * 初始化向量存储
 *
 * 优先级：智谱 GLM > OpenAI > 关键词匹配
 * 自动检测已配置的有效 API Key，按顺序尝试。
 *
 * @param docs 文档片段数组
 * @param forceKeyword 强制使用关键词模式
 *
 * @example
 * ```typescript
 * await initializeVectorStore(docs);           // 自动选择
 * await initializeVectorStore(docs, true);     // 强制关键词
 * ```
 */
export async function initializeVectorStore(
  docs: Document[],
  forceKeyword: boolean = false
): Promise<StoreLike> {
  // ===== 强制关键词模式 =====
  if (forceKeyword) {
    return initKeywordMode(docs);
  }

  // ===== 显示可用 Provider 信息 =====
  console.log("🗄️ 正在初始化向量存储...");
  printProviderStatus();

  // ===== 尝试 Embedding Provider =====
  try {
    const { embeddings, provider } = createEmbeddings();
    store = await MemoryVectorStore.fromDocuments(docs, embeddings);
    storeMode = "embedding";
    activeProvider = provider.apiKeyEnv.startsWith("ZHIPU") ? "zhipu" : "openai";

    console.log(`✅ 向量存储初始化完成`);
    console.log(`   已存储: ${docs.length} 个文档片段`);
    console.log(`   Provider: ${provider.label}`);
    return store;
  } catch (error: any) {
    // 可能是所有 Key 都不可用，或网络连接失败
    const errorMsg = error?.message || String(error);
    if (errorMsg.includes("Connection") || errorMsg.includes("ENOTFOUND") || errorMsg.includes("ETIMEDOUT")) {
      console.warn("⚠️ Embedding API 网络不可达");
    } else {
      console.warn(`⚠️ 无可用 Embedding Provider`);
    }
    console.warn("   自动降级为关键词匹配模式...\n");
    return initKeywordMode(docs);
  }
}

/**
 * 打印各 Provider 的可用状态
 */
function printProviderStatus(): void {
  console.log("   Embedding Provider 状态:");
  for (const p of EMBEDDING_PROVIDERS) {
    const status = p.isAvailable() ? "✅ 已配置" : "❌ 未配置";
    console.log(`   ${status}  ${p.label}`);
  }

  const availableCount = EMBEDDING_PROVIDERS.filter((p) => p.isAvailable()).length;
  if (availableCount === 0) {
    console.log("   💡 配置任一 Provider 的 API Key 即可启用向量检索:");
    console.log("      智谱: 在 .env 中设置 ZHIPU_API_KEY");
    console.log("      OpenAI: 在 .env 中设置 OPENAI_API_KEY");
  }
}

/**
 * 初始化关键词匹配模式
 */
function initKeywordMode(docs: Document[]): KeywordStore {
  const ks = new KeywordStore();
  ks.addDocuments(docs);
  store = ks;
  storeMode = "keyword";
  activeProvider = "keyword";

  console.log(`✅ 关键词匹配存储初始化完成`);
  console.log(`   已存储: ${docs.length} 个文档片段`);
  console.log(`   模式: 本地关键词匹配（中文 bigram + 英文分词）`);
  return ks;
}

/**
 * 相似度检索
 *
 * @param query 查询文本
 * @param topK  返回最相似的 K 个结果（默认 3）
 */
export async function similaritySearch(query: string, topK: number = 3): Promise<Document[]> {
  if (!store) {
    throw new Error("存储未初始化，请先调用 initializeVectorStore");
  }

  const modeLabel = storeMode === "keyword" ? "关键词匹配" : "向量检索";
  console.log(`\n🔍 检索 (${modeLabel}): "${query}"`);

  const results = await store.similaritySearch(query, topK);
  console.log(`   找到 ${results.length} 个相关片段`);
  return results;
}

/**
 * 带分数的相似度检索（用于降级判断）
 *
 * @returns [文档, 分数] 数组
 *   - Embedding 模式：分数越低越相似（距离值）
 *   - 关键词模式：分数越高越相似（匹配率 0~1）
 */
export async function similaritySearchWithScore(
  query: string,
  topK: number = 3
): Promise<[Document, number][]> {
  if (!store) {
    throw new Error("存储未初始化，请先调用 initializeVectorStore");
  }
  return store.similaritySearchWithScore(query, topK);
}

/**
 * 获取当前存储模式
 */
export function getStoreMode(): StoreMode {
  return storeMode;
}

/**
 * 获取当前 Embedding Provider
 */
export function getEmbeddingProvider(): EmbeddingProvider {
  return activeProvider;
}

/**
 * 获取存储实例
 */
export function getStore(): StoreLike | null {
  return store;
}
