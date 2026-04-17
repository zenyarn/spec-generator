"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Message, OutlineDraft, OutlineNode } from "@/lib/types";
import { updateNodeField, replaceNodeTree, findNodePath, addSiblingNode, deleteNode, increaseIndent, decreaseIndent, moveNodeUp, moveNodeDown, createMockDraft } from "@/lib/outline-utils";
import { exportToMarkdown, copyToClipboard, downloadMarkdown } from "@/lib/markdown-utils";
import ChatPanel from "@/components/ChatPanel";
import DocumentPanel from "@/components/DocumentPanel";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, Download, FileInput, Undo2 } from "lucide-react";

export default function Home() {
  // 状态管理
  const [productDescription, setProductDescription] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState<OutlineDraft | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [supplementText, setSupplementText] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isSpecLoading, setIsSpecLoading] = useState(false);
  const [regeneratingNodeId, setRegeneratingNodeId] = useState<string | null>(null);
  const [showSpecButton, setShowSpecButton] = useState(false);
  const [isAutoTesting, setIsAutoTesting] = useState(false);
  
  // 撤销历史记录（仅保存节点层面的修改）
  const historyRef = useRef<OutlineNode[][]>([]);
  const [canUndo, setCanUndo] = useState(false);

  // 保存历史记录
  const saveHistory = useCallback((nodes: OutlineNode[]) => {
    historyRef.current.push(JSON.parse(JSON.stringify(nodes)));
    // 限制历史记录数量，防止内存过大
    if (historyRef.current.length > 50) {
      historyRef.current.shift();
    }
    setCanUndo(true);
  }, []);

  // 撤销操作
  const handleUndo = useCallback(() => {
    if (historyRef.current.length === 0 || !draft) {
      return;
    }
    
    const previousNodes = historyRef.current.pop();
    if (previousNodes) {
      setDraft({
        ...draft,
        nodes: previousNodes,
      });
      toast.success("已撤销");
    }
    
    setCanUndo(historyRef.current.length > 0);
  }, [draft]);

  // 全局快捷键监听（撤销）
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Z 撤销
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        if (canUndo && draft) {
          e.preventDefault();
          handleUndo();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canUndo, draft, handleUndo]);

  // 验证产品描述
  const validateProductDescription = (text: string): { valid: boolean; error?: string } => {
    if (!text.trim()) {
      return { valid: false, error: "请输入产品描述" };
    }
    if (text.trim().length < 10) {
      return { valid: false, error: "产品描述过短，请提供更详细的描述" };
    }
    const invalidWords = ["你好", "test", "测试", "随便", "哈哈"];
    if (invalidWords.some((word) => text.toLowerCase().includes(word))) {
      return { valid: false, error: "请输入真实的产品需求描述" };
    }
    return { valid: true };
  };

  // 开始对话
  const handleStartChat = async () => {
    const validation = validateProductDescription(productDescription);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setIsChatLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription,
          messages: [],
        }),
      });

      if (!response.ok) {
        throw new Error("请求失败");
      }

      const data = await response.json();
      setMessages([data.reply]);
      setShowSpecButton(true);
    } catch (error) {
      toast.error("启动对话失败，请重试");
      console.error(error);
    } finally {
      setIsChatLoading(false);
    }
  };

  // 发送回应
  const handleSendResponse = async () => {
    const lastMessage = messages[messages.length - 1];
    
    // 验证选项
    if (lastMessage.options && selectedOptions.length === 0) {
      toast.error("请至少选择一个选项");
      return;
    }

    // 如果选择了"其他"，必须填写补充说明
    if (selectedOptions.includes("other") && !supplementText.trim()) {
      toast.error("选择'其他'时必须填写补充说明");
      return;
    }

    // 构建用户回复
    let userText = "";
    if (selectedOptions.length > 0) {
      const selectedLabels = selectedOptions.map((id) => {
        const option = lastMessage.options!.options.find((o) => o.id === id);
        return option ? option.label : "";
      }).filter(Boolean);
      userText = `选择：${selectedLabels.join("、")}`;
    }
    if (supplementText.trim()) {
      userText += userText ? `\n补充：${supplementText}` : supplementText;
    }

    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      role: "user",
      text: userText,
      createdAt: new Date().toISOString(),
    };

    setMessages([...messages, userMessage]);
    setSelectedOptions([]);
    setSupplementText("");
    setIsChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription,
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error("请求失败");
      }

      const data = await response.json();
      setMessages((prev) => [...prev, data.reply]);
    } catch (error) {
      toast.error("发送失败，请重试");
      console.error(error);
    } finally {
      setIsChatLoading(false);
    }
  };

  // 自动化测试 - 快速自问自答
  const handleAutoTest = async () => {
    if (messages.length === 0) {
      toast.error("请先开始对话");
      return;
    }

    setIsAutoTesting(true);
    const maxRounds = 5; // 最多进行5轮自动问答
    let currentMessages = [...messages];
    let round = 0;

    try {
      while (round < maxRounds) {
        const lastMessage = currentMessages[currentMessages.length - 1];
        
        // 如果没有选项了，说明对话结束
        if (!lastMessage.options) {
          break;
        }

        // 随机选择一个选项（优先选择非"other"选项）
        const availableOptions = lastMessage.options.options.filter(o => o.id !== "other");
        const selectedOption = availableOptions.length > 0 
          ? availableOptions[Math.floor(Math.random() * availableOptions.length)]
          : lastMessage.options.options[0];

        // 构建用户回复
        const userText = `选择：${selectedOption.label}`;
        const userMessage: Message = {
          id: `msg_${Date.now()}`,
          role: "user",
          text: userText,
          createdAt: new Date().toISOString(),
        };

        currentMessages = [...currentMessages, userMessage];
        setMessages(currentMessages);

        // 调用 AI 获取下一轮回复
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productDescription,
            messages: currentMessages.map((m) => ({
              role: m.role,
              text: m.text,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error("请求失败");
        }

        const data = await response.json();
        currentMessages = [...currentMessages, data.reply];
        setMessages(currentMessages);
        
        round++;
        
        // 短暂延迟，避免请求过快
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // 自动生成 SPEC
      await handleGenerateSpecWithMessages(currentMessages);
      
    } catch (error) {
      toast.error("自动化测试失败，请重试");
      console.error(error);
    } finally {
      setIsAutoTesting(false);
    }
  };

  // 使用指定消息生成 SPEC
  const handleGenerateSpecWithMessages = async (msgs: Message[]) => {
    setIsSpecLoading(true);
    try {
      const transcript = msgs
        .map((m) => `${m.role === "user" ? "用户" : "AI"}：${m.text}`)
        .join("\n\n");

      const response = await fetch("/api/spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription,
          transcript,
        }),
      });

      if (!response.ok) {
        throw new Error("请求失败");
      }

      const data = await response.json();
      // 清空历史记录
      historyRef.current = [];
      setCanUndo(false);
      setDraft({
        productDescription,
        nodes: data.nodes,
      });
      toast.success("SPEC 文档生成成功！");
    } catch (error) {
      toast.error("生成失败，请重试");
      console.error(error);
    } finally {
      setIsSpecLoading(false);
    }
  };

  // 生成初版 SPEC
  const handleGenerateSpec = async () => {
    setIsSpecLoading(true);
    try {
      // 构建对话文本
      const transcript = messages
        .map((m) => `${m.role === "user" ? "用户" : "AI"}：${m.text}`)
        .join("\n\n");

      const response = await fetch("/api/spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription,
          transcript,
        }),
      });

      if (!response.ok) {
        throw new Error("请求失败");
      }

      const data = await response.json();
      // 清空历史记录
      historyRef.current = [];
      setCanUndo(false);
      setDraft({
        productDescription,
        nodes: data.nodes,
      });
      toast.success("SPEC 文档生成成功！");
    } catch (error) {
      toast.error("生成失败，请重试");
      console.error(error);
    } finally {
      setIsSpecLoading(false);
    }
  };

  // 导入 Mock 数据
  const handleImportMockData = () => {
    const mockDraft = createMockDraft();
    // 清空历史记录
    historyRef.current = [];
    setCanUndo(false);
    setDraft(mockDraft);
    setProductDescription(mockDraft.productDescription);
    toast.success("已导入示例数据");
  };

  // 更新节点内容（不计入历史）
  const handleUpdateNode = useCallback((nodeId: string, field: "title" | "content", value: string) => {
    if (!draft) return;
    setDraft({
      ...draft,
      nodes: updateNodeField(draft.nodes, nodeId, field, value),
    });
  }, [draft]);

  // 添加同辈节点（计入历史）
  const handleAddSibling = useCallback((nodeId: string) => {
    if (!draft) return;
    saveHistory(draft.nodes);
    const newNode: OutlineNode = {
      id: `node_${Date.now()}`,
      title: "新章节",
      content: "",
      children: [],
    };
    setDraft({
      ...draft,
      nodes: addSiblingNode(draft.nodes, nodeId, newNode),
    });
  }, [draft, saveHistory]);

  // 删除节点（计入历史）
  const handleDeleteNode = useCallback((nodeId: string) => {
    if (!draft) return;
    saveHistory(draft.nodes);
    setDraft({
      ...draft,
      nodes: deleteNode(draft.nodes, nodeId),
    });
  }, [draft, saveHistory]);

  // 增加缩进（计入历史）
  const handleIncreaseIndent = useCallback((nodeId: string) => {
    if (!draft) return;
    saveHistory(draft.nodes);
    setDraft({
      ...draft,
      nodes: increaseIndent(draft.nodes, nodeId),
    });
  }, [draft, saveHistory]);

  // 减少缩进（计入历史）
  const handleDecreaseIndent = useCallback((nodeId: string) => {
    if (!draft) return;
    saveHistory(draft.nodes);
    setDraft({
      ...draft,
      nodes: decreaseIndent(draft.nodes, nodeId),
    });
  }, [draft, saveHistory]);

  // 节点上升（计入历史）
  const handleMoveUp = useCallback((nodeId: string) => {
    if (!draft) return;
    saveHistory(draft.nodes);
    setDraft({
      ...draft,
      nodes: moveNodeUp(draft.nodes, nodeId),
    });
  }, [draft, saveHistory]);

  // 节点下降（计入历史）
  const handleMoveDown = useCallback((nodeId: string) => {
    if (!draft) return;
    saveHistory(draft.nodes);
    setDraft({
      ...draft,
      nodes: moveNodeDown(draft.nodes, nodeId),
    });
  }, [draft, saveHistory]);

  // 重新生成节点（计入历史）
  const handleRegenerateNode = async (nodeId: string, feedback?: string) => {
    if (!draft) return;
    
    const targetPath = findNodePath(draft.nodes, nodeId);
    if (!targetPath) {
      toast.error("找不到目标节点");
      return;
    }

    setRegeneratingNodeId(nodeId);
    try {
      const response = await fetch("/api/regenerate-node", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription,
          draft,
          targetPath: targetPath.join(" > "),
          feedback,
        }),
      });

      if (!response.ok) {
        throw new Error("请求失败");
      }

      const data = await response.json();
      // 保存历史
      saveHistory(draft.nodes);
      setDraft({
        ...draft,
        nodes: replaceNodeTree(draft.nodes, nodeId, data.node),
      });
      toast.success("节点已重新生成");
    } catch (error) {
      toast.error("重新生成失败，请重试");
      console.error(error);
    } finally {
      setRegeneratingNodeId(null);
    }
  };

  // 复制 Markdown
  const handleCopyMarkdown = async () => {
    if (!draft) return;
    const markdown = exportToMarkdown(draft.productDescription, draft.nodes);
    const success = await copyToClipboard(markdown);
    if (success) {
      toast.success("已复制到剪贴板");
    } else {
      toast.error("复制失败");
    }
  };

  // 下载 Markdown
  const handleDownloadMarkdown = () => {
    if (!draft) return;
    const markdown = exportToMarkdown(draft.productDescription, draft.nodes);
    const filename = `spec-${new Date().toISOString().slice(0, 10)}.md`;
    downloadMarkdown(markdown, filename);
    toast.success("文档已下载");
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <Toaster position="top-center" />
      
      {/* 顶部标题区 */}
      <header className="border-b bg-card flex-shrink-0">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">SPEC 规范文档生成器</h1>
              <p className="text-muted-foreground text-sm mt-1">
                从一句话产品想法到结构完整的规格文档
              </p>
            </div>
            <div className="flex items-center gap-2">
              {/* 导入 Mock 数据按钮 - 仅在未对话时显示 */}
              {!draft && messages.length === 0 && (
                <Button onClick={handleImportMockData} variant="outline" size="sm">
                  <FileInput className="mr-2 h-4 w-4" />
                  导入示例数据
                </Button>
              )}
              {/* 复制/下载/撤销按钮 - 仅在有草稿时显示 */}
              {draft && (
                <>
                  <Button 
                    onClick={handleUndo} 
                    variant="outline" 
                    size="sm"
                    disabled={!canUndo}
                  >
                    <Undo2 className="mr-2 h-4 w-4" />
                    撤销
                  </Button>
                  <Button onClick={handleCopyMarkdown} variant="outline" size="sm">
                    <Copy className="mr-2 h-4 w-4" />
                    复制 Markdown
                  </Button>
                  <Button onClick={handleDownloadMarkdown} variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    下载 .md 文件
                  </Button>
                  <Button onClick={() => {
                    // 清空历史
                    historyRef.current = [];
                    setCanUndo(false);
                    setDraft(null);
                  }} variant="ghost" size="sm">
                    返回对话
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 主内容区 - 双栏布局 */}
      <main className="flex-1 container mx-auto px-4 py-6 overflow-hidden">
        {!draft ? (
          // 初始状态：对话界面
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
            {/* 左栏：AI 对话 */}
            <div className="lg:col-span-1 min-h-0">
              <ChatPanel
                productDescription={productDescription}
                setProductDescription={setProductDescription}
                messages={messages}
                selectedOptions={selectedOptions}
                setSelectedOptions={setSelectedOptions}
                supplementText={supplementText}
                setSupplementText={setSupplementText}
                isChatLoading={isChatLoading}
                showSpecButton={showSpecButton}
                onStartChat={handleStartChat}
                onSendResponse={handleSendResponse}
                onGenerateSpec={handleGenerateSpec}
                isSpecLoading={isSpecLoading}
                onAutoTest={handleAutoTest}
                isAutoTesting={isAutoTesting}
              />
            </div>

            {/* 右栏：说明区 */}
            <div className="lg:col-span-3 bg-card rounded-lg border min-h-0 overflow-auto">
              <div className="p-6 max-w-2xl mx-auto space-y-6">
                <div>
                  <h2 className="text-2xl font-semibold mb-4">如何使用</h2>
                  <ol className="space-y-3 text-muted-foreground">
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">1</span>
                      <span>在左侧输入一句话描述你的产品想法</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">2</span>
                      <span>通过 AI 的结构化问答逐步明确需求细节</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">3</span>
                      <span>点击"生成初版 SPEC"获得结构化文档</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">4</span>
                      <span>在文档编辑器中逐节点修改或让 AI 重新生成</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">5</span>
                      <span>复制或下载 Markdown 格式的最终文档</span>
                    </li>
                  </ol>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <span className="text-yellow-500">⚡</span>
                    快速测试
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    点击顶部"导入示例数据"按钮，直接加载示例大纲进行编辑测试。
                  </p>
                  <p className="text-sm text-muted-foreground">
                    或使用"自动化测试"按钮，系统将自动进行多轮问答并生成文档。
                  </p>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-3">快捷键</h3>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">Ctrl</kbd>+<kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">Z</kbd>
                      <span>撤销节点操作</span>
                    </li>
                  </ul>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-3">适用场景</h3>
                  <ul className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      编程小白梳理产品需求
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      产品经理快速产出 PRD
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      独立开发者规划 MVP
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      为 AI 编程工具准备输入
                    </li>
                  </ul>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-3">输出结构</h3>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">• 问题陈述</span>
                      <span>- 产品要解决的核心问题</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">• 方案描述</span>
                      <span>- 整体解决方案说明</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">• 技术约束</span>
                      <span>- 技术限制和要求</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">• 明确不做的事</span>
                      <span>- 当前版本范围控制</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">• 成功标准</span>
                      <span>- 项目成功的衡量标准</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // 文档编辑状态
          <DocumentPanel
            draft={draft}
            regeneratingNodeId={regeneratingNodeId}
            onUpdateNode={handleUpdateNode}
            onAddSibling={handleAddSibling}
            onDeleteNode={handleDeleteNode}
            onIncreaseIndent={handleIncreaseIndent}
            onDecreaseIndent={handleDecreaseIndent}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
            onRegenerateNode={handleRegenerateNode}
          />
        )}
      </main>
    </div>
  );
}
