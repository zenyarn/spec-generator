"use client";

import { OutlineDraft } from "@/lib/types";
import OutlineEditor from "./OutlineEditor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DocumentPanelProps {
  draft: OutlineDraft;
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

export default function DocumentPanel({
  draft,
  regeneratingNodeId,
  onUpdateNode,
  onAddSibling,
  onDeleteNode,
  onIncreaseIndent,
  onDecreaseIndent,
  onMoveUp,
  onMoveDown,
  onRegenerateNode,
}: DocumentPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full min-h-0">
      {/* 左侧：工具栏 */}
      <Card className="lg:col-span-1 flex flex-col min-h-0">
        <CardHeader className="border-b flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">工具栏</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex-1 p-4 overflow-auto min-h-0">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2 text-muted-foreground">产品描述</h4>
              <p className="text-sm">{draft.productDescription}</p>
            </div>
            
            <div className="border-t pt-4">
              <h4 className="text-sm font-medium mb-3 text-muted-foreground">操作指南</h4>
              <ul className="text-xs text-muted-foreground space-y-2">
                <li>• 点击标题或内容直接编辑</li>
                <li>• 点击 <span className="text-primary">+</span> 添加同辈节点</li>
                <li>• 点击 <span className="text-primary">🗑</span> 删除节点</li>
                <li>• 点击 <span className="text-primary">↻</span> AI 重新生成</li>
                <li>• 点击 <span className="text-primary">▲/▼</span> 上下移动节点</li>
                <li>• 点击 <span className="text-primary">◀/▶</span> 调整缩进</li>
                <li>• 点击 <span className="text-primary">▶/▼</span> 展开/折叠</li>
              </ul>
            </div>
            
            <div className="border-t pt-4">
              <h4 className="text-sm font-medium mb-3 text-muted-foreground">快捷键</h4>
              <ul className="text-xs text-muted-foreground space-y-2">
                <li>• <kbd className="px-1 py-0.5 bg-muted rounded text-xs">↑</kbd> / <kbd className="px-1 py-0.5 bg-muted rounded text-xs">↓</kbd> 上下移动节点</li>
                <li>• <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Tab</kbd> 增加缩进</li>
                <li>• <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Shift</kbd>+<kbd className="px-1 py-0.5 bg-muted rounded text-xs">Tab</kbd> 减少缩进</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 右侧：大纲编辑器 */}
      <Card className="lg:col-span-3 flex flex-col min-h-0">
        <CardHeader className="border-b py-3 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">大纲编辑</CardTitle>
            <span className="text-xs text-muted-foreground">
              点击编辑 · Tab/↑↓ 调整
            </span>
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto p-6 min-h-0">
          <OutlineEditor
            nodes={draft.nodes}
            regeneratingNodeId={regeneratingNodeId}
            onUpdateNode={onUpdateNode}
            onAddSibling={onAddSibling}
            onDeleteNode={onDeleteNode}
            onIncreaseIndent={onIncreaseIndent}
            onDecreaseIndent={onDecreaseIndent}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onRegenerateNode={onRegenerateNode}
          />
        </CardContent>
      </Card>
    </div>
  );
}
