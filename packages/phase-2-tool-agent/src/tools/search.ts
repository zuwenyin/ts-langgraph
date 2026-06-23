import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchKnowledge } from "../knowledge-base.js";

/**
 * 知识库搜索工具
 *
 * 在技术知识库中搜索相关内容。
 * 当用户询问技术概念、框架、术语等问题时使用此工具。
 */
export const search_knowledge = tool(
  async ({ keyword }: { keyword: string }) => {
    const result = searchKnowledge(keyword);

    if (!result.found) {
      return JSON.stringify({
        found: false,
        message: result.message,
      });
    }

    // 返回匹配结果
    const items = result.results.map((r) => ({
      主题: r.key,
      内容: r.value,
    }));

    return JSON.stringify({
      found: true,
      keyword,
      count: items.length,
      results: items,
      message: result.message,
    });
  },
  {
    name: "search_knowledge",
    description:
      "在技术知识库中搜索相关内容。当用户询问技术概念（如 LangChain、RAG、Embedding 等）时使用此工具。请输入关键词进行搜索。",
    schema: z.object({
      keyword: z
        .string()
        .describe("搜索关键词，如 'langchain'、'rag'、'function calling' 等"),
    }),
  }
);
