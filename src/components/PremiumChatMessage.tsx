import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Copy, Check, RefreshCw, ThumbsUp, ThumbsDown, User, Bot, Paperclip } from "lucide-react";
import { MarkdownMessage } from "./MarkdownMessage";
import { useToast } from "@/hooks/use-toast";

interface PremiumChatMessageProps {
  content: string;
  isUser: boolean;
  timestamp: Date;
  isLoading?: boolean;
  attachedFile?: File;
  onRegenerate?: () => void;
}

export const PremiumChatMessage = ({ 
  content, 
  isUser, 
  timestamp, 
  isLoading = false,
  attachedFile,
  onRegenerate 
}: PremiumChatMessageProps) => {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast({
        title: "Copied to clipboard",
        description: "Message content has been copied",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleFeedback = (type: 'up' | 'down') => {
    setFeedback(type);
    toast({
      title: "Feedback received",
      description: `Thank you for your ${type === 'up' ? 'positive' : 'negative'} feedback!`,
    });
  };

  if (isUser) {
    return (
      <div className="flex justify-end mb-4 md:mb-6 animate-fade-in">
        <div className="flex items-start gap-2 md:gap-3 max-w-[85%] md:max-w-[80%]">
          <div className="flex flex-col items-end gap-1 md:gap-2">
            {/* File attachment preview with OCR indicator */}
            {attachedFile && (
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 px-2 md:px-3 py-1.5 md:py-2 bg-muted rounded-lg border text-xs md:text-sm">
                  <Paperclip className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground" />
                  <span className="text-muted-foreground truncate">{attachedFile.name}</span>
                </div>
                {(attachedFile.type.startsWith('image/') || attachedFile.type === 'application/pdf') && (
                  <div className="text-xs text-blue-600 dark:text-blue-400 px-2">
                    📄 Text will be extracted for analysis
                  </div>
                )}
              </div>
            )}
            
            {/* Message bubble */}
            <div className="relative">
              <div className="px-3 md:px-4 py-2 md:py-3 bg-gradient-primary text-white rounded-2xl rounded-tr-md shadow-md">
                <p className="text-xs md:text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
              </div>
              <div className="absolute -bottom-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-gradient-primary transform rotate-45"></div>
            </div>
            
            <span className="text-xs text-muted-foreground">
              {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          
          <Avatar className="h-6 w-6 md:h-8 md:w-8 ring-2 ring-primary/20">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              <User className="h-3 w-3 md:h-4 md:w-4" />
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-4 md:mb-6 animate-fade-in">
      <div className="flex items-start gap-2 md:gap-3 max-w-[90%] md:max-w-[85%]">
        <Avatar className="h-6 w-6 md:h-8 md:w-8 ring-2 ring-border flex-shrink-0">
          <AvatarFallback className="bg-gradient-primary text-white text-xs">
            <Bot className="h-3 w-3 md:h-4 md:w-4" />
          </AvatarFallback>
        </Avatar>
        
        <div className="flex flex-col gap-1 md:gap-2 flex-1 min-w-0">
          {/* Message content */}
          <Card className="px-3 md:px-4 py-2 md:py-3 bg-muted/50 border border-border/50 shadow-sm">
            {isLoading || !content ? (
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-primary rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-xs md:text-sm text-muted-foreground">AI is thinking...</span>
              </div>
            ) : (
              <div className="prose prose-xs md:prose-sm max-w-none dark:prose-invert">
                <MarkdownMessage content={content} />
              </div>
            )}
          </Card>

          {/* Message actions */}
          {!isLoading && (
            <div className="flex items-center gap-1 md:gap-2">
              <span className="text-xs text-muted-foreground">
                {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              
              <div className="flex items-center gap-0.5 md:gap-1 ml-1 md:ml-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  className="h-6 w-6 md:h-7 md:w-7 p-0 hover:bg-muted"
                  title="Copy message"
                >
                  {copied ? <Check className="h-2.5 w-2.5 md:h-3 md:w-3 text-green-600" /> : <Copy className="h-2.5 w-2.5 md:h-3 md:w-3" />}
                </Button>
                
                {onRegenerate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onRegenerate}
                    className="h-6 w-6 md:h-7 md:w-7 p-0 hover:bg-muted"
                    title="Regenerate response"
                  >
                    <RefreshCw className="h-2.5 w-2.5 md:h-3 md:w-3" />
                  </Button>
                )}
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleFeedback('up')}
                  className={`h-6 w-6 md:h-7 md:w-7 p-0 hover:bg-muted ${feedback === 'up' ? 'text-green-600' : ''}`}
                  title="Good response"
                >
                  <ThumbsUp className="h-2.5 w-2.5 md:h-3 md:w-3" />
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleFeedback('down')}
                  className={`h-6 w-6 md:h-7 md:w-7 p-0 hover:bg-muted ${feedback === 'down' ? 'text-red-600' : ''}`}
                  title="Poor response"
                >
                  <ThumbsDown className="h-2.5 w-2.5 md:h-3 md:w-3" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};