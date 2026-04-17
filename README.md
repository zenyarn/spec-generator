# Spec Generator

一个面向产品需求梳理的 AI SPEC 生成器。

用户先用一句话描述产品想法，系统通过多轮问答逐步澄清目标用户、核心场景和约束条件，再生成一份可继续编辑的产品规格大纲。生成后的文档支持节点级修改、局部重生成、导出 Markdown 和复制下载，适合在需求探索早期快速产出结构化 SPEC 初稿。

## 核心能力

- 对话式需求澄清：通过结构化单选 / 多选问题逐步补全需求上下文
- 自动生成初版 SPEC：基于对话记录输出标准化产品规格大纲
- 树状大纲编辑：支持标题、内容、缩进、排序、增删节点
- 节点局部重生成：仅针对某一节内容重新调用 AI，不必整份重做
- Markdown 导出：支持复制到剪贴板或下载为 `.md`
- 自动化自测：内置快速自问自答流程，便于验证对话链路

## 技术栈

- Next.js 16（App Router）
- React 19
- TypeScript 5
- Tailwind CSS 4
- shadcn/ui
- `coze-coding-dev-sdk`

## 主要流程

1. 用户输入产品描述
2. `/api/chat` 发起多轮澄清问答
3. 用户完成问答后，通过 `/api/spec` 生成初版大纲
4. 用户在编辑区手动调整节点结构和内容
5. 如需细化某一节，通过 `/api/regenerate-node` 做局部重生成
6. 最终导出为 Markdown

## 本地开发

### 安装依赖

```bash
pnpm install
```

### 启动开发环境

```bash
pnpm dev
```

开发脚本默认从 `5000` 端口开始启动；如果端口已被占用，会自动尝试下一个可用端口。

### 类型检查

```bash
pnpm ts-check
```

### 生产构建

```bash
pnpm build
```

### 启动生产服务

```bash
pnpm start
```

## 目录结构

```text
.
├── docs/                   # 项目说明与排查文档
├── public/                 # 静态资源
├── scripts/                # 构建、开发、启动脚本
├── src/
│   ├── app/                # 页面路由与 API Route
│   ├── components/         # 业务组件与 shadcn/ui 组件
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/                # 类型、导出与大纲处理工具
│   └── server.ts           # 自定义 Node 服务入口
├── next.config.mjs         # Next.js 配置
└── package.json
```

## 关键模块

- [src/app/page.tsx](/Users/mfyx/azen/coze/spec-generator/src/app/page.tsx)：首页状态编排，串联聊天、生成、编辑、导出流程
- [src/components/ChatPanel.tsx](/Users/mfyx/azen/coze/spec-generator/src/components/ChatPanel.tsx)：产品描述输入、多轮问答与自动化测试入口
- [src/components/DocumentPanel.tsx](/Users/mfyx/azen/coze/spec-generator/src/components/DocumentPanel.tsx)：文档工具栏与大纲编辑区
- [src/components/OutlineEditor.tsx](/Users/mfyx/azen/coze/spec-generator/src/components/OutlineEditor.tsx)：节点编辑、缩进、排序、局部重生成
- [src/app/api/chat/route.ts](/Users/mfyx/azen/coze/spec-generator/src/app/api/chat/route.ts)：需求澄清问答接口
- [src/app/api/spec/route.ts](/Users/mfyx/azen/coze/spec-generator/src/app/api/spec/route.ts)：整份 SPEC 生成接口
- [src/app/api/regenerate-node/route.ts](/Users/mfyx/azen/coze/spec-generator/src/app/api/regenerate-node/route.ts)：单节点重生成接口

## 构建与部署注意事项

项目已经处理过一轮构建稳定性问题，当前建议如下：

- 优先使用 `next.config.mjs`，避免构建阶段额外转译 `next.config.ts`
- 不要把开发态调试插件挂到生产构建链路中
- 构建期必需依赖应放在 `dependencies`
- 构建脚本优先使用 `pnpm exec`，避免 `npx` 在云环境中的解析差异

详细排查记录见 [docs/build-risk-audit.md](/Users/mfyx/azen/coze/spec-generator/docs/build-risk-audit.md)。

## 适用场景

- 产品经理快速整理需求初稿
- 设计 / 开发启动前对需求进行结构化对齐
- 用 AI 辅助沉淀功能范围、技术约束和成功标准
- 将零散想法整理成可继续加工的 SPEC 文档
