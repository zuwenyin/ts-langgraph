/**
 * 工具统一导出
 *
 * 将所有工具导出为数组，供 ReAct Agent 直接使用。
 */

import { calculator } from "./calculator.js";
import { get_datetime } from "./datetime.js";
import { search_knowledge } from "./search.js";

/** 所有可用工具的数组 */
export const tools = [calculator, get_datetime, search_knowledge];

export { calculator } from "./calculator.js";
export { get_datetime } from "./datetime.js";
export { search_knowledge } from "./search.js";
