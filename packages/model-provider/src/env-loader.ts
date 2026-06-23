/**
 * 环境变量加载器
 *
 * 模型包统一负责加载项目根目录的 .env 文件。
 * 各阶段（1-6）无需各自配置，共享同一套环境变量。
 *
 * 加载策略：
 *   1. 从项目根目录（通过查找 pnpm-workspace.yaml 定位）加载 .env
 *   2. 不覆盖已存在的环境变量（dotenv 默认行为）
 *   3. 幂等：多次调用只执行一次
 */

import dotenv from "dotenv";
import { existsSync } from "fs";
import { dirname, resolve } from "path";

let loaded = false;

/**
 * 向上查找项目根目录（包含 pnpm-workspace.yaml 的目录）
 *
 * 从当前模块文件的位置向上遍历，直到找到 pnpm-workspace.yaml。
 * 不依赖 cwd，保证无论从哪个子目录运行都能定位到正确的 .env。
 */
function findProjectRoot(): string {
  // 从编译后的 dist 文件位置开始向上查找
  let dir = __dirname;

  for (let i = 0; i < 10; i++) {
    if (existsSync(resolve(dir, "pnpm-workspace.yaml"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) break; // 到达文件系统根目录
    dir = parent;
  }

  // 回退到 cwd
  return process.cwd();
}

/**
 * 加载环境变量（幂等，多次调用只执行一次）
 *
 * @returns 加载状态信息
 */
export function loadEnv(): { loaded: boolean; path?: string } {
  if (loaded) return { loaded: true };

  const root = findProjectRoot();
  const envPath = resolve(root, ".env");

  if (existsSync(envPath)) {
    const result = dotenv.config({ path: envPath, override: false });
    loaded = true;
    if (!result.error) {
      console.log(`📄 已加载环境变量: ${envPath}`);
      return { loaded: true, path: envPath };
    }
  }

  // 回退：让 dotenv 按默认行为从 cwd 查找
  const result = dotenv.config({ override: false });
  loaded = true;
  if (!result.error) {
    console.log("📄 已加载环境变量: .env（默认路径）");
    return { loaded: true };
  }

  console.warn("⚠️  未找到 .env 文件，将使用系统环境变量");
  return { loaded: true };
}

/**
 * 确保环境变量已加载
 * 由 index.ts 在模块初始化时调用
 */
export function ensureEnvLoaded(): void {
  loadEnv();
}
