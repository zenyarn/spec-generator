// 核心数据结构定义

// 大纲节点
export type OutlineNode = {
  id: string;
  title: string;
  content: string;
  children: OutlineNode[];
};

// 大纲草稿
export type OutlineDraft = {
  productDescription: string;
  nodes: OutlineNode[];
};

// AI 选项
export type Option = {
  id: string;
  label: string;
  description?: string;
};

// AI 选项负载
export type OptionPayload = {
  mode: "single" | "multiple";
  title: string;
  options: Option[];
};

// 聊天消息
export type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  options?: OptionPayload;
  createdAt: string;
};

// API 请求/响应类型
export type ChatRequest = {
  productDescription: string;
  messages: Array<{ role: "user" | "assistant"; text: string }>;
};

export type ChatResponse = {
  reply: Message;
};

export type SpecRequest = {
  productDescription: string;
  transcript: string;
};

export type SpecResponse = {
  nodes: OutlineNode[];
};

export type RegenerateNodeRequest = {
  productDescription: string;
  draft: OutlineDraft;
  targetPath: string;
  feedback?: string;
};

export type RegenerateNodeResponse = {
  node: OutlineNode;
};

// 前端状态类型
export type AppState = {
  productDescription: string;
  messages: Message[];
  draft: OutlineDraft | null;
  selectedOptions: string[];
  supplementText: string;
  error: string;
  info: string;
  isChatLoading: boolean;
  isSpecLoading: boolean;
  regeneratingNodeId: string | null;
};

// AI 返回的原始节点（没有 id）
export type RawOutlineNode = {
  title: string;
  content: string;
  children: RawOutlineNode[];
};
