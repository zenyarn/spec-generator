import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";
import { SpecRequest } from "@/lib/types";
import { normalizeNodeTree } from "@/lib/outline-utils";

// SPEC 生成系统提示词
const SPEC_SYSTEM_PROMPT = `你是一位资深的产品经理和技术架构师。你的任务是根据用户的对话记录，生成一份结构完整的产品规格文档。

重要规则：
1. 仅输出 JSON 格式，不要包含任何其他文字说明
2. 根节点必须严格包含以下五大章节（顺序固定）：
   - 问题陈述
   - 方案描述
   - 技术约束
   - 明确不做的事
   - 成功标准
3. 每个节点必须包含 title、content、children 三个字段
4. content 字段支持 Markdown 格式
5. children 可以为空数组，也可以包含子节点
6. 根据对话内容，为每个章节补充详细内容
7. 可以在根章节下创建子节点来组织更详细的信息

【重要】Content 格式规范：
- 如果需要列举多个要点，每个要点必须换行，使用换行符 \\n 分隔
- 示例正确格式：
  "content": "这是第一点内容。\\n这是第二点内容。\\n这是第三点内容。"
- 或者使用 Markdown 列表格式：
  "content": "1. 第一点内容\\n2. 第二点内容\\n3. 第三点内容"
- 禁止将多个要点挤在一行中

输出格式要求（必须严格遵守）：
[[SPEC_JSON]]
[
  {
    "title": "问题陈述",
    "content": "描述产品要解决的核心问题...",
    "children": [
      {
        "title": "目标用户",
        "content": "目标用户群体描述...",
        "children": []
      }
    ]
  },
  {
    "title": "方案描述",
    "content": "整体解决方案说明...",
    "children": []
  },
  {
    "title": "技术约束",
    "content": "技术限制和要求...",
    "children": []
  },
  {
    "title": "明确不做的事",
    "content": "当前版本明确不做的功能...",
    "children": []
  },
  {
    "title": "成功标准",
    "content": "项目成功的衡量标准...",
    "children": []
  }
]
[[/SPEC_JSON]]

注意：
- JSON 必须是有效的数组格式
- 每个节点必须有 title、content、children 字段
- content 应该是有意义的描述，不能为空
- 可以根据需要添加子节点，但根节点必须是上述五个`;

export async function POST(request: NextRequest) {
  try {
    const body: SpecRequest = await request.json();
    const { productDescription, transcript } = body;

    // 验证输入
    if (!productDescription || !transcript) {
      return NextResponse.json(
        { error: "缺少必要参数" },
        { status: 400 }
      );
    }

    // 初始化 LLM 客户端
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 构建请求
    const messages = [
      { role: "system" as const, content: SPEC_SYSTEM_PROMPT },
      {
        role: "user" as const,
        content: `产品描述：${productDescription}

对话记录：
${transcript}

请根据以上信息生成产品规格文档。`,
      },
    ];

    // 调用 AI
    const response = await client.invoke(messages, {
      temperature: 0.7,
    });

    // 提取 JSON
    const jsonMatch = response.content.match(/\[\[SPEC_JSON\]\]([\s\S]*?)\[\[\/SPEC_JSON\]\]/);
    
    if (!jsonMatch) {
      return NextResponse.json(
        { error: "AI 返回格式错误，无法解析 SPEC 文档" },
        { status: 500 }
      );
    }

    try {
      const rawNodes = JSON.parse(jsonMatch[1].trim());
      
      // 标准化节点（添加 id）
      const nodes = normalizeNodeTree(rawNodes);
      
      return NextResponse.json({ nodes });
    } catch (parseError) {
      console.error("JSON 解析错误:", parseError);
      return NextResponse.json(
        { error: "JSON 解析失败" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Spec API 错误:", error);
    return NextResponse.json(
      { error: "AI 服务暂时不可用，请稍后重试" },
      { status: 500 }
    );
  }
}
