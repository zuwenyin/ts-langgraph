/**
 * 文档加载与分割模块
 *
 * 职责：
 *   1. 读取文本文件
 *   2. 使用 RecursiveCharacterTextSplitter 分割文档
 *   3. 返回分割后的文档块数组
 */

import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { Document } from "@langchain/core/documents";
import * as fs from "fs";
import * as path from "path";

// ============================================================
// 分割器配置
// ============================================================

const splitter = new RecursiveCharacterTextSplitter({
  // 每个片段最大 500 字符
  chunkSize: 500,
  // 相邻片段重叠 50 字符，保持语义连贯
  chunkOverlap: 50,
  // 中文友好的分隔符列表（按优先级排序）
  separators: ["\n\n", "\n", "。", "！", "？", "；", " ", ""],
});

// ============================================================
// 核心函数
// ============================================================

/**
 * 从文件路径加载并分割文档
 *
 * @param filePath 文档文件路径
 * @returns 分割后的文档片段数组
 *
 * @example
 * ```typescript
 * const docs = await loadAndSplitDocument("./docs/sample.txt");
 * console.log(`分割为 ${docs.length} 个片段`);
 * ```
 */
export async function loadAndSplitDocument(filePath: string): Promise<Document[]> {
  // 读取文件内容
  const absolutePath = path.resolve(filePath);
  const content = fs.readFileSync(absolutePath, "utf-8");

  // 创建 Document 对象（附带元数据）
  const doc = new Document({
    pageContent: content,
    metadata: { source: filePath },
  });

  // 使用分割器分割文档
  const docs = await splitter.splitDocuments([doc]);

  // 打印分割信息
  console.log(`📄 文档分割完成: ${filePath}`);
  console.log(`   原始长度: ${content.length} 字符`);
  console.log(`   分割为: ${docs.length} 个片段`);
  console.log(`   片段大小: ~${Math.round(content.length / docs.length)} 字符/片段`);

  return docs;
}

/**
 * 从文本内容直接分割（无需文件）
 *
 * @param text 文本内容
 * @param source 来源标识（可选，默认 "inline"）
 * @returns 分割后的文档片段数组
 *
 * @example
 * ```typescript
 * const docs = await splitText("这是一段测试文本...");
 * ```
 */
export async function splitText(text: string, source: string = "inline"): Promise<Document[]> {
  const doc = new Document({
    pageContent: text,
    metadata: { source },
  });

  return splitter.splitDocuments([doc]);
}
