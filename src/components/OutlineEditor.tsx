"use client";

import { useState, useRef, useEffect } from "react";
import { OutlineNode } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Plus,
  Loader2,
  X,
  ChevronsLeft,
  ChevronsRight,
  ChevronUp,
  ChevronDown as ChevronDownIcon,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface OutlineEditorProps {
  nodes: OutlineNode[];
  regeneratingNodeId: string | null;
  onUpdateNode: (nodeId: string, field: "title" | "content", value: string) => void;
  onAddSibling: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onIncreaseIndent: (nodeId: string) => void;
  onDecreaseIndent: (nodeId: string) => void;
  onMoveUp: (nodeId: string) => void;
  onMoveDown: (nodeId: string) => void;
  onRegenerateNode: (nodeId: string, feedback?: string) => void;
}

// 节点操作能力信息
interface NodeCapabilities {
  canIncreaseIndent: boolean;
  canDecreaseIndent: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canDelete: boolean;
}

// 统一计算所有节点的操作能力
function collectNodeCapabilities(
  nodes: OutlineNode[],
  result: Map<string, NodeCapabilities> = new Map()
): Map<string, NodeCapabilities> {
  
  const processNodes = (currentNodes: OutlineNode[], isTopLevel: boolean) => {
    currentNodes.forEach((node, index) => {
      result.set(node.id, {
        canIncreaseIndent: index > 0, // 不是第一个兄弟节点才能增加缩进
        canDecreaseIndent: !isTopLevel, // 不是顶层节点才能减少缩进
        canMoveUp: index > 0, // 不是第一个兄弟节点才能上移
        canMoveDown: index < currentNodes.length - 1, // 不是最后一个兄弟节点才能下移
        canDelete: true, // 所有节点都支持删除
      });
      
      if (node.children.length > 0) {
        processNodes(node.children, false);
      }
    });
  };
  
  processNodes(nodes, true);
  return result;
}

// 单个节点组件
function OutlineNodeItem({
  node,
  depth,
  isRegenerating,
  onUpdateNode,
  onAddSibling,
  onDeleteNode,
  onIncreaseIndent,
  onDecreaseIndent,
  onMoveUp,
  onMoveDown,
  onRegenerateNode,
  capabilities,
  onSelect,
}: {
  node: OutlineNode;
  depth: number;
  isRegenerating: boolean;
  onUpdateNode: (nodeId: string, field: "title" | "content", value: string) => void;
  onAddSibling: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onIncreaseIndent: (nodeId: string) => void;
  onDecreaseIndent: (nodeId: string) => void;
  onMoveUp: (nodeId: string) => void;
  onMoveDown: (nodeId: string) => void;
  onRegenerateNode: (nodeId: string, feedback?: string) => void;
  capabilities: NodeCapabilities;
  onSelect: (nodeId: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingContent, setIsEditingContent] = useState(false);
  const [showRegenerate, setShowRegenerate] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [editTitle, setEditTitle] = useState(node.title);
  const [editContent, setEditContent] = useState(node.content);
  
  const nodeRef = useRef<HTMLDivElement>(null);

  const hasChildren = node.children.length > 0;
  const hasContent = node.content.trim().length > 0;
  const isTopLevel = depth === 0;

  // 同步编辑内容
  useEffect(() => {
    setEditTitle(node.title);
    setEditContent(node.content);
  }, [node.title, node.content]);

  // 标题编辑
  const handleTitleBlur = () => {
    setIsEditingTitle(false);
    if (editTitle !== node.title) {
      onUpdateNode(node.id, "title", editTitle);
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleTitleBlur();
    }
    if (e.key === "Escape") {
      setEditTitle(node.title);
      setIsEditingTitle(false);
    }
  };

  // 内容编辑
  const handleContentBlur = () => {
    setIsEditingContent(false);
    if (editContent !== node.content) {
      onUpdateNode(node.id, "content", editContent);
    }
  };

  const handleContentKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setEditContent(node.content);
      setIsEditingContent(false);
    }
  };

  // 重新生成
  const handleRegenerate = () => {
    onRegenerateNode(node.id, feedback || undefined);
    setShowRegenerate(false);
    setFeedback("");
  };

  return (
    <div 
      ref={nodeRef} 
      className="group relative"
      onClick={() => onSelect(node.id)}
    >
      {/* 节点行 */}
      <div className="flex items-start gap-1 py-1 hover:bg-muted/30 rounded">
        {/* 展开/折叠按钮 */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
          className={cn(
            "flex-shrink-0 w-5 h-5 flex items-center justify-center rounded hover:bg-muted",
            !hasChildren && !hasContent && "invisible"
          )}
          tabIndex={-1}
        >
          {hasChildren || hasContent ? (
            isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            )
          ) : null}
        </button>

        {/* 标题区域 */}
        <div className="flex-1 min-w-0">
          {isEditingTitle ? (
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={handleTitleKeyDown}
              className={cn(
                "w-full bg-transparent border-none outline-none px-1 -mx-1 rounded",
                isTopLevel ? "text-base font-semibold" : "text-sm font-medium"
              )}
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div
              onClick={(e) => {
                e.stopPropagation();
                setIsEditingTitle(true);
              }}
              className={cn(
                "cursor-text px-1 -mx-1 rounded hover:bg-muted",
                isTopLevel ? "text-base font-semibold" : "text-sm font-medium"
              )}
            >
              {node.title || "未命名"}
            </div>
          )}

          {/* 内容区域（展开时显示） */}
          {isExpanded && hasContent && (
            <div className="mt-1 ml-1">
              {isEditingContent ? (
                <Textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  onBlur={handleContentBlur}
                  onKeyDown={handleContentKeyDown}
                  className="text-sm text-foreground/80 border-none shadow-none p-0 resize-none focus-visible:ring-0 bg-muted/30"
                  rows={Math.min(5, node.content.split("\n").length + 1)}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditingContent(true);
                  }}
                  className="text-sm text-foreground/80 cursor-text px-1 -mx-1 rounded hover:bg-muted whitespace-pre-wrap"
                >
                  {node.content}
                </div>
              )}
            </div>
          )}

          {/* 重新生成区域 */}
          {showRegenerate && (
            <div className="mt-2 ml-1 flex items-start gap-2" onClick={(e) => e.stopPropagation()}>
              <input
                type="text"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="修改建议（可选）"
                className="flex-1 text-sm bg-muted/50 border-none rounded px-2 py-1 outline-none focus:ring-1 focus:ring-primary"
              />
              <Button
                size="sm"
                onClick={handleRegenerate}
                disabled={isRegenerating}
                className="h-7"
              >
                {isRegenerating ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  "生成"
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setShowRegenerate(false);
                  setFeedback("");
                }}
                className="h-7"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>

        {/* 操作按钮（hover 时显示） */}
        <div className="flex-shrink-0 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {/* 上升 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onMoveUp(node.id);
            }}
            disabled={!capabilities.canMoveUp}
            className="h-6 w-6 p-0"
            title="上移 (↑)"
            tabIndex={-1}
          >
            <ChevronUp className="h-3 w-3 text-muted-foreground hover:text-primary" />
          </Button>
          {/* 下降 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onMoveDown(node.id);
            }}
            disabled={!capabilities.canMoveDown}
            className="h-6 w-6 p-0"
            title="下移 (↓)"
            tabIndex={-1}
          >
            <ChevronDownIcon className="h-3 w-3 text-muted-foreground hover:text-primary" />
          </Button>
          {/* 减少缩进 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onDecreaseIndent(node.id);
            }}
            disabled={!capabilities.canDecreaseIndent}
            className="h-6 w-6 p-0"
            title="减少缩进 (Shift+Tab)"
            tabIndex={-1}
          >
            <ChevronsLeft className="h-3 w-3 text-muted-foreground hover:text-primary" />
          </Button>
          {/* 增加缩进 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onIncreaseIndent(node.id);
            }}
            disabled={!capabilities.canIncreaseIndent}
            className="h-6 w-6 p-0"
            title="增加缩进 (Tab)"
            tabIndex={-1}
          >
            <ChevronsRight className="h-3 w-3 text-muted-foreground hover:text-primary" />
          </Button>
          {/* 重新生成 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setShowRegenerate(!showRegenerate);
            }}
            disabled={isRegenerating}
            className="h-6 w-6 p-0"
            title="AI 重新生成"
            tabIndex={-1}
          >
            {isRegenerating ? (
              <Loader2 className="h-3 w-3 animate-spin text-primary" />
            ) : (
              <RefreshCw className="h-3 w-3 text-muted-foreground hover:text-primary" />
            )}
          </Button>
          {/* 添加同辈节点 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onAddSibling(node.id);
            }}
            className="h-6 w-6 p-0"
            title="添加同辈节点"
            tabIndex={-1}
          >
            <Plus className="h-3 w-3 text-muted-foreground hover:text-primary" />
          </Button>
          {/* 删除节点 - 所有节点都支持删除 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNode(node.id);
            }}
            className="h-6 w-6 p-0"
            title="删除节点"
            tabIndex={-1}
          >
            <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
          </Button>
        </div>
      </div>

      {/* 子节点 */}
      {isExpanded && hasChildren && (
        <div className="border-l border-border/50 ml-2.5 pl-0.5">
          {node.children.map((child) => (
            <OutlineNodeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              isRegenerating={isRegenerating}
              onUpdateNode={onUpdateNode}
              onAddSibling={onAddSibling}
              onDeleteNode={onDeleteNode}
              onIncreaseIndent={onIncreaseIndent}
              onDecreaseIndent={onDecreaseIndent}
              onMoveUp={onMoveUp}
              onMoveDown={onMoveDown}
              onRegenerateNode={onRegenerateNode}
              capabilities={nodeCapabilitiesMap.get(child.id)!}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// 用于子节点渲染的全局 capabilities map
let nodeCapabilitiesMap: Map<string, NodeCapabilities>;

export default function OutlineEditor({
  nodes,
  regeneratingNodeId,
  onUpdateNode,
  onAddSibling,
  onDeleteNode,
  onIncreaseIndent,
  onDecreaseIndent,
  onMoveUp,
  onMoveDown,
  onRegenerateNode,
}: OutlineEditorProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 统一计算所有节点的操作能力
  nodeCapabilitiesMap = collectNodeCapabilities(nodes);

  // 全局键盘事件监听
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!selectedNodeId) return;
      
      // 如果正在编辑输入框或文本区域，不处理快捷键
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === "INPUT" || activeElement.tagName === "TEXTAREA")) {
        return;
      }
      
      const capabilities = nodeCapabilitiesMap.get(selectedNodeId);
      if (!capabilities) return;

      if (e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        
        if (e.shiftKey) {
          // Shift+Tab: 减少缩进
          if (capabilities.canDecreaseIndent) {
            onDecreaseIndent(selectedNodeId);
          }
        } else {
          // Tab: 增加缩进
          if (capabilities.canIncreaseIndent) {
            onIncreaseIndent(selectedNodeId);
          }
        }
      } else if (e.key === "ArrowUp" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        // 上箭头：上升
        e.preventDefault();
        if (capabilities.canMoveUp) {
          onMoveUp(selectedNodeId);
        }
      } else if (e.key === "ArrowDown" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        // 下箭头：下降
        e.preventDefault();
        if (capabilities.canMoveDown) {
          onMoveDown(selectedNodeId);
        }
      }
    };

    // 使用 capture 阶段确保事件能被捕获
    document.addEventListener("keydown", handleGlobalKeyDown, true);
    
    return () => {
      document.removeEventListener("keydown", handleGlobalKeyDown, true);
    };
  }, [selectedNodeId, nodeCapabilitiesMap, onIncreaseIndent, onDecreaseIndent, onMoveUp, onMoveDown]);

  // 点击外部取消选中
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSelectedNodeId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="space-y-2 outline-none" tabIndex={-1}>
      {nodes.map((node, index) => (
        <div key={node.id} className="relative">
          {/* 章节编号 */}
          <div className="absolute -left-8 top-1 text-xs text-muted-foreground font-mono">
            {index + 1}.
          </div>
          <OutlineNodeItem
            node={node}
            depth={0}
            isRegenerating={regeneratingNodeId === node.id}
            onUpdateNode={onUpdateNode}
            onAddSibling={onAddSibling}
            onDeleteNode={onDeleteNode}
            onIncreaseIndent={onIncreaseIndent}
            onDecreaseIndent={onDecreaseIndent}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onRegenerateNode={onRegenerateNode}
            capabilities={nodeCapabilitiesMap.get(node.id)!}
            onSelect={setSelectedNodeId}
          />
        </div>
      ))}
    </div>
  );
}
