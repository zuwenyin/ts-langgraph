import { tool } from "@langchain/core/tools";
import { z } from "zod";

/** 中文星期映射 */
const WEEKDAY_CN = [
  "星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六",
];

/**
 * 日期时间工具
 *
 * 返回当前日期、时间、星期和时区信息。
 * 支持按 query 参数筛选返回内容。
 */
export const get_datetime = tool(
  async ({ query }: { query: string }) => {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    const weekday = WEEKDAY_CN[now.getDay()];

    const base = {
      date: `${year}-${month}-${day}`,
      time: `${hours}:${minutes}:${seconds}`,
      weekday,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };

    switch (query) {
      case "date":
        return JSON.stringify({ date: base.date, weekday: base.weekday });
      case "time":
        return JSON.stringify({ time: base.time, timezone: base.timezone });
      case "weekday":
        return JSON.stringify({ date: base.date, weekday: base.weekday });
      case "full":
        return JSON.stringify(base);
      default:
        return JSON.stringify(base);
    }
  },
  {
    name: "get_datetime",
    description:
      "获取当前日期、时间、星期、时区信息。当用户询问「今天几号」「现在几点」「星期几」等问题时使用此工具。",
    schema: z.object({
      query: z
        .enum(["date", "time", "weekday", "full"])
        .describe(
          "查询类型：'date' 日期、'time' 时间、'weekday' 星期、'full' 全部信息"
        ),
    }),
  }
);
