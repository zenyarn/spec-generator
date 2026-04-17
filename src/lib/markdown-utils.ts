// Markdown 导出工具函数
import { OutlineNode } from "./types";

// 将大纲节点渲染为 Markdown
const renderNodeToMarkdown = (
  node: OutlineNode,
  level: number = 0
): string => {
  const lines: string[] = [];
  const indent = "  ".repeat(level);

  // 根节点使用二级标题，子节点使用无序列表
  if (level === 0) {
    lines.push(`## ${node.title}`);
  } else {
    lines.push(`${indent}- **${node.title}**`);
  }

  // 添加内容
  if (node.content.trim()) {
    const contentLines = node.content.split("\n");
    if (level === 0) {
      lines.push("");
      lines.push(...contentLines);
    } else {
      lines.push(`${indent}  ${contentLines.join(`\n${indent}  `)}`);
    }
  }

  // 递归渲染子节点
  if (node.children.length > 0) {
    lines.push("");
    node.children.forEach((child) => {
      lines.push(renderNodeToMarkdown(child, level + 1));
    });
  }

  return lines.join("\n");
};

// 将整份大纲导出为 Markdown
export const exportToMarkdown = (
  productDescription: string,
  nodes: OutlineNode[]
): string => {
  const lines: string[] = [];

  // 添加文档标题
  lines.push("# 产品规格文档");
  lines.push("");
  lines.push(`**产品描述**: ${productDescription}`);
  lines.push("");
  lines.push("---");
  lines.push("");

  // 渲染每个根节点
  nodes.forEach((node, index) => {
    if (index > 0) {
      lines.push("");
      lines.push("---");
      lines.push("");
    }
    lines.push(renderNodeToMarkdown(node, 0));
  });

  return lines.join("\n");
};

// 复制文本到剪贴板
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error("复制失败:", err);
    // 降级方案
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      return true;
    } catch (fallbackErr) {
      console.error("降级复制也失败:", fallbackErr);
      return false;
    }
  }
};

// 下载 Markdown 文件
export const downloadMarkdown = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
