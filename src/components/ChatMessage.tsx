import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, RotateCcw, Check, Paperclip } from "lucide-react";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { useToast } from "@/hooks/use-toast";

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  file?: {
    name: string;
    url: string;
    size: number;
  };
}

interface ChatMessageProps {
  message: Message;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onRegenerate,
  isRegenerating = false,
}) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast({ title: "Copied", description: "Message copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({ 
        title: "Failed to copy", 
        description: "Could not copy to clipboard",
        variant: "destructive"
      });
    }
  };

  return (
    <div className={`py-4 ${message.type === 'assistant' ? 'bg-gray-50' : ''}`}>
      <div className="mx-auto flex max-w-4xl gap-4 px-4 group">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            message.type === 'user' 
              ? 'bg-blue-500 text-white' 
              : 'bg-gray-500 text-white'
          }`}>
            {message.type === 'user' ? 'U' : 'A'}
          </div>
        </div>

        {/* Message content */}
        <div className="flex-1 min-w-0">
          <div className="prose prose-sm max-w-none">
            {message.type === 'assistant' ? (
              <MarkdownMessage content={message.content} />
            ) : (
              <div className="whitespace-pre-wrap">{message.content}</div>
            )}

            {/* File attachment */}
            {message.file && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg border">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-blue-500" />
                  <a 
                    href={message.file.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline font-medium"
                  >
                    {message.file.name}
                  </a>
                  <span className="text-xs text-gray-500">
                    ({(message.file.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
              </div>
            )}

            {/* Action toolbar below message */}
            {message.type === 'assistant' && (
              <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="inline-flex gap-2 bg-white border rounded-lg shadow-sm p-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopy}
                    className="h-8 px-2"
                  >
                    {copied ? (
                      <><Check className="w-4 h-4 mr-1 text-green-600" /> Copied</>
                    ) : (
                      <><Copy className="w-4 h-4 mr-1" /> Copy</>
                    )}
                  </Button>
                  {onRegenerate && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={onRegenerate}
                      disabled={isRegenerating}
                      className="h-8 px-2"
                    >
                      <RotateCcw className={`w-4 h-4 mr-1 ${isRegenerating ? 'animate-spin' : ''}`} />
                      Regenerate
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Timestamp */}
            <div className="mt-2 text-xs text-gray-400">
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
