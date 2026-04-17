import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";
import { ChatRequest, OptionPayload } from "@/lib/types";

// 定义对话消息类型
type ConversationMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

// 生成消息 ID
const generateMessageId = (): string => {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// 从 AI 回复中提取选项
const extractOptions = (text: string): { plainText: string; options?: OptionPayload } => {
  const optionsMatch = text.match(/\[\[OPTIONS\]\]([\s\S]*?)\[\[\/OPTIONS\]\]/);
  
  if (!optionsMatch) {
    return { plainText: text };
  }
  
  try {
    const optionsJson = JSON.parse(optionsMatch[1].trim());
    const plainText = text.replace(optionsMatch[0], "").trim();
    
    return {
      plainText,
      options: optionsJson as OptionPayload,
    };
  } catch (error) {
    console.error("解析选项失败:", error);
    return { plainText: text };
  }
};

// 问答系统提示词
const CHAT_SYSTEM_PROMPT = `你是一位专业的产品经理和需求分析师。你的任务是通过苏格拉底式追问，帮助用户逐步明确产品需求。

重要规则：
1. 不要写代码
2. 一次只问一个问题
3. 每次都必须提供带编号的结构化选项
4. 明确标注是单选还是多选
5. 最后一个选项必须是"其他（自行输入要求）"
6. 可以在选项区块外输出简短的引导文字

选项格式要求（必须严格遵守）：
在回复的最后，必须用以下格式包裹选项：
[[OPTIONS]]
{
  "mode": "single" 或 "multiple",
  "title": "问题标题",
  "options": [
    { "id": "1", "label": "选项标题", "description": "简短解释" },
    { "id": "2", "label": "选项标题", "description": "简短解释" },
    { "id": "other", "label": "其他（自行输入要求）", "description": "需要用户自行补充" }
  ]
}
[[/OPTIONS]]

注意：
- 选项 id 必须是字符串
- 每个选项必须包含 id、label 和可选的 description
- mode 必须是 "single" 或 "multiple"
- 必须包含 "other" 选项作为最后一个选项`;

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { productDescription, messages } = body;

    // 验证输入
    if (!productDescription || productDescription.trim().length < 10) {
      return NextResponse.json(
        { error: "产品描述过短，请提供更详细的描述" },
        { status: 400 }
      );
    }

    // 初始化 LLM 客户端
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 构建对话历史
    const conversationHistory: ConversationMessage[] = [
      { role: "system", content: CHAT_SYSTEM_PROMPT },
      {
        role: "user",
        content: `我想开发一个产品：${productDescription}

请通过提问帮我明确需求。第一个问题请围绕"目标用户"或"核心场景"展开。`,
      },
    ];

    // 添加历史对话
    messages.forEach((msg) => {
      conversationHistory.push({
        role: msg.role,
        content: msg.text,
      });
    });

    // 调用 AI
    const response = await client.invoke(conversationHistory as any, {
      temperature: 0.7,
    });

    // 提取选项
    const { plainText, options } = extractOptions(response.content);

    // 构建返回消息
    const replyMessage = {
      id: generateMessageId(),
      role: "assistant" as const,
      text: plainText,
      options,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ reply: replyMessage });
  } catch (error) {
    console.error("Chat API 错误:", error);
    return NextResponse.json(
      { error: "AI 服务暂时不可用，请稍后重试" },
      { status: 500 }
    );
  }
}
