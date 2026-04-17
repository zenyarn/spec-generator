# 构建风险排查与修复记录

本文档基于 [docs/build-error.md](/Users/mfyx/azen/coze/spec-generator/docs/build-error.md) 中列出的历史构建问题，对当前项目进行了逐项排查、修复与验证。

## 排查结论

当前项目里，以下历史风险曾经存在并已完成修复：

- `next.config.ts` 参与构建转译
- 根目录 `.babelrc` 将开发态 Babel 插件接入生产构建链路
- `react-dev-inspector` 在生产布局中被直接引用
- `@tailwindcss/postcss`、`tailwindcss`、`typescript`、`@types/react`、`@types/react-dom`、`@types/node`、`@types/pg` 被放在 `devDependencies`
- `scripts/build.sh` 使用 `npx` 执行 `next build` / `tsup`
- `scripts/build.sh` 在 Vercel 环境下仍尝试打包自定义 Node server

未发现以下同类问题：

- 当前仓库内没有复现 `implicit any` 类型报错
- 当前仓库在修复后可通过本地 TypeScript 检查与两条构建路径验证

## 逐项排查结果

### 1. `Failed to transpile next.config.ts`

状态：已命中风险，已修复。

排查结果：

- 项目原先使用的是 `next.config.ts`
- 这会让 Next.js 在构建时依赖 TypeScript 来转译配置文件

修复动作：

- 删除 `next.config.ts`
- 新增 `next.config.mjs`
- 保留原有 `allowedDevOrigins` 和 `images.remotePatterns` 配置

### 2. `Cannot find module @react-dev-inspector/babel-plugin`

状态：已命中风险，已修复。

排查结果：

- 仓库根目录原先存在 `.babelrc`
- `.babelrc` 中启用了 `@react-dev-inspector/babel-plugin`
- 本地构建日志也确实显示过 `Using external babel configuration`

修复动作：

- 删除根目录 `.babelrc`
- 删除 [src/app/layout.tsx](/Users/mfyx/azen/coze/spec-generator/src/app/layout.tsx) 中对 `react-dev-inspector` 的运行时引用
- 从 `package.json` 中移除 `react-dev-inspector` 相关依赖

### 3. `Cannot find module @tailwindcss/postcss`

状态：已命中风险，已修复。

排查结果：

- [postcss.config.mjs](/Users/mfyx/azen/coze/spec-generator/postcss.config.mjs) 明确使用了 `@tailwindcss/postcss`
- 该包原先位于 `devDependencies`

修复动作：

- 将 `@tailwindcss/postcss` 移到 `dependencies`
- 将 `tailwindcss` 一并移到 `dependencies`

### 4. 缺少 `@types/react` / `@types/node`

状态：已命中风险，已修复。

排查结果：

- 当前项目启用了 TypeScript 且 `tsconfig.json` 为 `strict: true`
- `@types/react`、`@types/react-dom`、`@types/node` 原先都在 `devDependencies`

修复动作：

- 将 `@types/react`
- 将 `@types/react-dom`
- 将 `@types/node`

统一移动到 `dependencies`

### 5. 缺少 `@types/pg`

状态：已命中风险，已修复。

排查结果：

- 项目依赖了 `pg` / `drizzle-orm`
- `@types/pg` 原先位于 `devDependencies`

修复动作：

- 将 `@types/pg` 移到 `dependencies`

### 6. `implicit any` 类型错误

状态：未命中。

排查结果：

- 已执行 `pnpm ts-check`
- 当前仓库未出现与 `implicit any` 相关的 TypeScript 报错

结论：

- 暂不需要额外修复
- 后续如果新增后台数据映射逻辑，仍建议为跨函数边界的数据结构补显式类型

### 7. `tsup` 阶段找不到 `typescript`

状态：已命中风险，已修复。

排查结果：

- 原始 [scripts/build.sh](/Users/mfyx/azen/coze/spec-generator/scripts/build.sh) 使用 `npx next build` 与 `npx tsup`
- 这与历史问题中的触发条件一致
- 同时脚本在 Vercel 环境下不会跳过自定义 server 打包

修复动作：

- 将 `npx next build` 改为 `pnpm exec next build`
- 将 `npx tsup` 改为 `pnpm exec tsup`
- 在 `VERCEL=1` 时跳过 `tsup` 打包，仅执行 Next.js 构建

## 实际修改清单

- 新增 [next.config.mjs](/Users/mfyx/azen/coze/spec-generator/next.config.mjs)
- 删除 `.babelrc`
- 删除 `next.config.ts`
- 修改 [package.json](/Users/mfyx/azen/coze/spec-generator/package.json)
- 修改 [pnpm-lock.yaml](/Users/mfyx/azen/coze/spec-generator/pnpm-lock.yaml)
- 修改 [src/app/layout.tsx](/Users/mfyx/azen/coze/spec-generator/src/app/layout.tsx)
- 修改 [scripts/build.sh](/Users/mfyx/azen/coze/spec-generator/scripts/build.sh)

## 验证结果

已完成以下验证：

1. `pnpm ts-check`
2. `pnpm build`
3. `VERCEL=1 pnpm build`

验证结论：

- TypeScript 检查通过
- 常规构建通过
- Vercel 模拟构建通过，并按预期跳过了自定义 `tsup` 打包步骤

## 后续建议

- 后续新项目优先使用 `next.config.mjs`
- 不要把开发态调试插件挂到根级 Babel 或生产布局里
- 只要构建阶段会被直接加载的包，都优先放在 `dependencies`
- 云端构建脚本优先用 `pnpm exec`，避免 `npx` 带来的临时解析差异
