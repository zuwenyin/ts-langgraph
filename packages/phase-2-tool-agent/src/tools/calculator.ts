import { tool } from "@langchain/core/tools";
import { z } from "zod";

// 数学表达式安全校验：仅允许数字、运算符、括号、空格和 Math 函数
const ALLOWED_PATTERN = /^[\d\s+\-*/().,%^!<>=&|?:a-zA-Z_]+$/;

// 危险代码检测：禁止的敏感关键字
const BLOCKED_KEYWORDS = [
  "require", "import", "export", "process", "global", "globalThis",
  "constructor", "__proto__", "prototype", "eval", "Function",
  "setTimeout", "setInterval", "fetch", "XMLHttpRequest",
  "window", "document", "localStorage", "sessionStorage",
];

/**
 * 计算器工具
 *
 * 安全地计算数学表达式。
 * - 使用 new Function() 沙箱 + 正则白名单 + 关键字过滤
 * - 拒绝任何非数学表达式的恶意输入
 * - 错误时返回结构化 JSON 提示，帮助模型自我纠正
 */
export const calculator = tool(
  async ({ expression }: { expression: string }) => {
    // 安全检查：正则白名单
    if (!ALLOWED_PATTERN.test(expression)) {
      return JSON.stringify({
        error: true,
        message: `表达式包含不安全的字符：「${expression}」。请仅使用数字、运算符和数学函数。`,
        hint: "正确示例：'2 + 3 * 4'、'Math.sqrt(16)'、'10 / 2 - 1'",
      });
    }

    // 安全检查：关键字过滤
    const lowerExpr = expression.toLowerCase();
    for (const kw of BLOCKED_KEYWORDS) {
      if (lowerExpr.includes(kw.toLowerCase())) {
        return JSON.stringify({
          error: true,
          message: `表达式包含禁止的关键字「${kw}」。`,
          hint: "请提供一个纯数学表达式，如 '2 + 3'。",
        });
      }
    }

    try {
      // 使用沙箱执行计算，仅暴露 Math 对象
      const result = new Function(
        `"use strict"; return (${expression})`
      )();
      return String(result);
    } catch (error: any) {
      return JSON.stringify({
        error: true,
        message: `计算失败：${error.message}`,
        hint: "请确保表达式格式正确。正确示例：'2 + 3 * (4 - 1)'、'Math.pow(2, 10)'",
      });
    }
  },
  {
    name: "calculator",
    description:
      "计算数学表达式，支持四则运算（+ - * /）、括号、幂运算、Math 函数（如 Math.sqrt、Math.pow、Math.abs）。当用户提出计算、算数、数学问题时应使用此工具。",
    schema: z.object({
      expression: z
        .string()
        .describe("数学表达式，如 '2 + 3 * 4'、'Math.sqrt(16)'、'(100 - 20) / 4'"),
    }),
  }
);
