---
name: extract-model-provider-package
overview: 将模型选择配置从 phase-1-simple-chat 抽取为独立共享包 @agent-dev/model-provider，并更新两个 PRD 文档（agent-dev-roadmap-prd.md 和 dev-plan.md）以反映架构变更。
todos:
  - id: create-shared-package
    content: 创建 @agent-dev/model-provider 共享包（package.json、tsconfig.json）
    status: completed
  - id: migrate-code
    content: 搬移 providers.ts 和 model-factory.ts 到共享包，创建 index.ts 统一导出
    status: completed
    dependencies:
      - create-shared-package
  - id: refactor-phase1
    content: 重构 phase-1-simple-chat 引用共享包，删除重复文件
    status: completed
    dependencies:
      - migrate-code
  - id: update-prd-roadmap
    content: 更新 PRD/agent-dev-roadmap-prd.md 架构图和阶段说明
    status: completed
    dependencies:
      - refactor-phase1
  - id: update-dev-plan
    content: 更新 PRD/dev-plan.md 目录结构和各阶段引用说明
    status: completed
    dependencies:
      - refactor-phase1
  - id: verify-build
    content: 验证 pnpm install 和 phase-1 正常运行
    status: completed
    dependencies:
      - update-prd-roadmap
      - update-dev-plan
---

## 用户需求

将大模型选择配置抽取为独立共享包 `@agent-dev/model-provider`，使用 pnpm workspace 多包引用，并同步更新两个 PRD 文档。

## 产品概述

当前阶段1的模型配置代码（`providers.ts`、`model-factory.ts`）直接放在 `phase-1-simple-chat/src/` 下，后续阶段2-6都需要复用模型配置逻辑。需要将这些共享代码抽取为独立包，使各阶段可以统一引用。

## 核心功能

- 创建共享包 `@agent-dev/model-provider`，提供模型工厂和 Provider 配置能力
- 重构 `phase-1-simple-chat` 引用共享包，删除重复代码
- 更新 `PRD/agent-dev-roadmap-prd.md` 架构图和阶段说明
- 更新 `PRD/dev-plan.md` 目录结构和各阶段引用说明

## 技术栈

- 包管理器：pnpm workspace（已有配置）
- TypeScript 模块：`NodeNext` (ESM)
- 运行时：Node.js
- 依赖：`@langchain/core`、`@langchain/openai`、`dotenv`

## 实施方案

### 系统架构

共享包作为基础设施层，被所有阶段包引用：

```mermaid
graph TD
    A[@agent-dev/model-provider] -->|提供| B[createModel]
    A -->|提供| C[getProviderConfig]
    D[phase-1-simple-chat] -->|引用| A
    E[phase-2-tool-agent] -->|引用| A
    F[phase-3-state-graph] -->|引用| A
    G[phase-4-rag-qa] -->|引用| A
    H[phase-5-multi-agent] -->|引用| A
    I[phase-6-automation] -->|引用| A
```

### 目录结构

```
ts+langgraph/
├── packages/
│   ├── model-provider/              # 新增共享包
│   │   ├── src/
│   │   │   ├── index.ts            # 统一导出
│   │   │   ├── providers.ts        # Provider 预设配置（从阶段1搬移）
│   │   │   └── model-factory.ts    # 模型工厂（从阶段1搬移）
│   │   ├── package.json            # name: @agent-dev/model-provider
│   │   └── tsconfig.json          # 继承 tsconfig.base.json
│   └── phase-1-simple-chat/       # 修改为引用共享包
│       └── src/
│           └── index.ts            # import { createModel } from "@agent-dev/model-provider"
```

### 关键代码结构设计

**packages/model-provider/package.json：**

```
{
  "name": "@agent-dev/model-provider",
  "version": "1.0.0",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "dependencies": {
    "@langchain/core": "^0.3.0",
    "@langchain/openai": "^0.4.0",
    "dotenv": "^16.4.0"
  }
}
```

**packages/model-provider/src/index.ts：**
导出 `createModel` 和 `getProviderConfig`，供各阶段引用。

### 实施细节

1. **共享包设计原则**：

- 只提供模型配置能力，不包含阶段特有逻辑
- 通过 `process.env` 读取环境变量，由各阶段自行调用 `dotenv.config()`
- 导出类型定义，便于各阶段类型安全使用

2. **重构阶段1**：

- 删除 `src/model-factory.ts` 和 `src/providers.ts`
- 更新 `import` 路径为 `@agent-dev/model-provider`
- 在 `package.json` 添加 `"@agent-dev/model-provider": "workspace:*"`

3. **PRD 文档更新**：

- `agent-dev-roadmap-prd.md`：更新 4.1 总体架构图，新增共享包条目
- `dev-plan.md`：更新 2. 项目目录结构，标注共享包

### 验收标准

- `pnpm install` 成功，共享包正确链接
- `cd packages/phase-1-simple-chat && pnpm dev` 正常运行
- 两个 PRD 文档与代码架构一致