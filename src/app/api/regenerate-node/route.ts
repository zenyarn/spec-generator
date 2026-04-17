import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";
import { RegenerateNodeRequest } from "@/lib/types";
import { normalizeNode, stripNodeIds } from "@/lib/outline-utils";

// 节点重生成系统提示词
const REGENERATE_SYSTEM_PROMPT = `你是一位资深的产品经理和技术架构师。你的任务是重新生成产品规格文档中的某个特定章节。

重要规则：
1. 仅输出单个节点的 JSON 格式，不要包含任何其他文字说明
2. 输出的节点将替换原有节点及其所有子节点
3. 可以自由重建子节点结构，但要保持与整体文档的一致性
4. content 字段支持 Markdown 格式
5. 不要偏离产品的核心范围和目标

输出格式要求（必须严格遵守）：
[[NODE_JSON]]
{
  "title": "节点标题",
  "content": "节点的详细内容...",
  "children": [
    {
      "title": "子节点标题",
      "content": "子节点内容...",
      "children": []
    }
  ]
}
[[/NODE_JSON]]

注意：
- JSON 必须是单个对象，不是数组
- 必须包含 title、content、children 字段
- children 可以为空数组`;

export async function POST(request: NextRequest) {
  try {
    const body: RegenerateNodeRequest = await request.json();
    const { productDescription, draft, targetPath, feedback } = body;

    // 验证输入
    if (!productDescription || !draft || !targetPath) {
      return NextResponse.json(
        { error: "缺少必要参数" },
        { status: 400 }
      );
    }

    // 初始化 LLM 客户端
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 将当前大纲转为无 id 的 JSON
    const currentOutline = stripNodeIds(draft.nodes);

    // 构建请求
    const userPrompt = `产品描述：${productDescription}

当前完整大纲：
${JSON.stringify(currentOutline, null, 2)}

需要重新生成的节点路径：${targetPath}

${feedback ? `用户的修改建议：${feedback}` : ""}

请重新生成该节点及其子节点的内容。`;

    const messages = [
      { role: "system" as const, content: REGENERATE_SYSTEM_PROMPT },
      { role: "user" as const, content: userPrompt },
    ];

    // 调用 AI
    const response = await client.invoke(messages, {
      temperature: 0.7,
    });

    // 提取 JSON
    const jsonMatch = response.content.match(/\[\[NODE_JSON\]\]([\s\S]*?)\[\[\/NODE_JSON\]\]/);
    
    if (!jsonMatch) {
      return NextResponse.json(
        { error: "AI 返回格式错误，无法解析节点内容" },
        { status: 500 }
      );
    }

    try {
      const rawNode = JSON.parse(jsonMatch[1].trim());
      
      // 标准化节点（添加 id）
      const node = normalizeNode(rawNode);
      
      return NextResponse.json({ node });
    } catch (parseError) {
      console.error("JSON 解析错误:", parseError);
      return NextResponse.json(
        { error: "JSON 解析失败" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Regenerate API 错误:", error);
    return NextResponse.json(
      { error: "AI 服务暂时不可用，请稍后重试" },
      { status: 500 }
    );
  }
}
