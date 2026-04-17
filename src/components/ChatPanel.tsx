"use client";

import { Message, OptionPayload } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, Send, FileText, Sparkles, Zap } from "lucide-react";

interface ChatPanelProps {
  productDescription: string;
  setProductDescription: (value: string) => void;
  messages: Message[];
  selectedOptions: string[];
  setSelectedOptions: (value: string[]) => void;
  supplementText: string;
  setSupplementText: (value: string) => void;
  isChatLoading: boolean;
  showSpecButton: boolean;
  onStartChat: () => void;
  onSendResponse: () => void;
  onGenerateSpec: () => void;
  isSpecLoading: boolean;
  onAutoTest?: () => void;
  isAutoTesting?: boolean;
}

// 选项渲染组件
const OptionBlock = ({
  options,
  selectedOptions,
  setSelectedOptions,
}: {
  options: OptionPayload;
  selectedOptions: string[];
  setSelectedOptions: (value: string[]) => void;
}) => {
  const handleSingleSelect = (value: string) => {
    setSelectedOptions([value]);
  };

  const handleMultipleSelect = (value: string, checked: boolean) => {
    if (checked) {
      setSelectedOptions([...selectedOptions, value]);
    } else {
      setSelectedOptions(selectedOptions.filter((id) => id !== value));
    }
  };

  return (
    <div className="space-y-3 mt-4 p-4 bg-muted/50 rounded-lg">
      <div className="flex items-center gap-2">
        <h4 className="font-medium">{options.title}</h4>
        <span className="text-xs text-muted-foreground px-2 py-0.5 bg-secondary rounded">
          {options.mode === "single" ? "单选" : "多选"}
        </span>
      </div>

      {options.mode === "single" ? (
        <RadioGroup value={selectedOptions[0]} onValueChange={handleSingleSelect}>
          {options.options.map((option) => (
            <div key={option.id} className="flex items-start space-x-3 p-2 rounded hover:bg-background">
              <RadioGroupItem value={option.id} id={option.id} className="mt-0.5" />
              <div className="flex-1">
                <Label htmlFor={option.id} className="font-medium cursor-pointer">
                  {option.label}
                </Label>
                {option.description && (
                  <p className="text-sm text-muted-foreground mt-0.5">{option.description}</p>
                )}
              </div>
            </div>
          ))}
        </RadioGroup>
      ) : (
        <div className="space-y-2">
          {options.options.map((option) => (
            <div key={option.id} className="flex items-start space-x-3 p-2 rounded hover:bg-background">
              <Checkbox
                id={option.id}
                checked={selectedOptions.includes(option.id)}
                onCheckedChange={(checked) => handleMultipleSelect(option.id, checked as boolean)}
                className="mt-0.5"
              />
              <div className="flex-1">
                <Label htmlFor={option.id} className="font-medium cursor-pointer">
                  {option.label}
                </Label>
                {option.description && (
                  <p className="text-sm text-muted-foreground mt-0.5">{option.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 消息气泡组件
const MessageBubble = ({ message, isLast }: { message: Message; isLast: boolean }) => {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div
        className={`max-w-[90%] rounded-lg p-3 ${
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-card border"
        }`}
      >
        <div className="whitespace-pre-wrap text-sm">{message.text}</div>
      </div>
    </div>
  );
};

export default function ChatPanel({
  productDescription,
  setProductDescription,
  messages,
  selectedOptions,
  setSelectedOptions,
  supplementText,
  setSupplementText,
  isChatLoading,
  showSpecButton,
  onStartChat,
  onSendResponse,
  onGenerateSpec,
  isSpecLoading,
  onAutoTest,
  isAutoTesting,
}: ChatPanelProps) {
  const lastMessage = messages[messages.length - 1];
  const hasOptions = lastMessage?.options && lastMessage.role === "assistant";

  return (
    <Card className="h-full flex flex-col min-h-0">
      <CardContent className="flex-1 flex flex-col p-4 gap-4 min-h-0 overflow-hidden">
        {/* 产品描述输入 */}
        {messages.length === 0 && (
          <div className="space-y-3 flex-shrink-0">
            <label className="text-sm font-medium">一句话描述你的产品想法</label>
            <Textarea
              placeholder="例如：一个帮助用户管理日常待办事项的移动应用，支持语音输入和智能提醒"
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <Button
              onClick={onStartChat}
              disabled={isChatLoading || !productDescription.trim()}
              className="w-full"
            >
              {isChatLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  启动中...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  开始对话
                </>
              )}
            </Button>
          </div>
        )}

        {/* 对话消息列表 */}
        {messages.length > 0 && (
          <ScrollArea className="flex-1 -mx-4 px-4 min-h-0">
            <div className="space-y-2">
              {messages.map((message, index) => (
                <MessageBubble 
                  key={message.id} 
                  message={message} 
                  isLast={index === messages.length - 1}
                />
              ))}
              {(isChatLoading || isAutoTesting) && (
                <div className="flex justify-start mb-4">
                  <div className="bg-card border rounded-lg p-3 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {isAutoTesting ? "自动化测试中..." : "思考中..."}
                    </span>
                  </div>
                </div>
              )}
              
              {/* 选项区域 - 移到 ScrollArea 内部 */}
              {hasOptions && !isChatLoading && !isAutoTesting && (
                <div className="border-t pt-4 mt-4 space-y-3">
                  <OptionBlock
                    options={lastMessage.options!}
                    selectedOptions={selectedOptions}
                    setSelectedOptions={setSelectedOptions}
                  />

                  {/* 补充说明 */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">补充说明（可选）</label>
                    <Textarea
                      placeholder="如有额外想法，请在此输入..."
                      value={supplementText}
                      onChange={(e) => setSupplementText(e.target.value)}
                      rows={2}
                      className="resize-none"
                    />
                  </div>
                </div>
              )}
              
              {/* 生成 SPEC 按钮 - 移到 ScrollArea 内部 */}
              {showSpecButton && !hasOptions && messages.length > 2 && !isAutoTesting && (
                <div className="border-t pt-4 mt-4 space-y-2">
                  <Button
                    onClick={onGenerateSpec}
                    disabled={isSpecLoading}
                    variant="default"
                    className="w-full"
                  >
                    {isSpecLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        生成中...
                      </>
                    ) : (
                      <>
                        <FileText className="mr-2 h-4 w-4" />
                        生成初版 SPEC
                      </>
                    )}
                  </Button>
                  {onAutoTest && (
                    <Button
                      onClick={onAutoTest}
                      disabled={isAutoTesting}
                      variant="outline"
                      className="w-full"
                    >
                      {isAutoTesting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          自动化测试中...
                        </>
                      ) : (
                        <>
                          <Zap className="mr-2 h-4 w-4" />
                          自动化测试（快速生成）
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
        )}

        {/* 底部操作按钮 - 固定在底部 */}
        {hasOptions && !isChatLoading && !isAutoTesting && (
          <div className="flex gap-2 pt-2 flex-shrink-0">
            <Button
              onClick={onSendResponse}
              disabled={isChatLoading}
              className="flex-1"
            >
              <Send className="mr-2 h-4 w-4" />
              发送回应
            </Button>
            {onAutoTest && (
              <Button
                onClick={onAutoTest}
                disabled={isAutoTesting}
                variant="secondary"
                title="自动进行多轮问答并生成文档"
              >
                {isAutoTesting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
