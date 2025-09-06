import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Paperclip, Mic, Square, Zap } from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface PremiumChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (attachedFile?: File) => void;
  isLoading: boolean;
  placeholder?: string;
  disabled?: boolean;
  onClearFile?: React.MutableRefObject<(() => void) | null>;
}

export const PremiumChatInput: React.FC<PremiumChatInputProps> = ({
  value,
  onChange,
  onSubmit,
  isLoading,
  placeholder = "Message Legal AI Assistant...",
  disabled = false,
  onClearFile,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const { user } = useAuth();
  const { toast } = useToast();

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      if (!isLoading && (value.trim() || attachedFile)) {
        handleSubmit();
      }
    }
  };

  const handleSubmit = () => {
    if (!isLoading && (value.trim() || attachedFile)) {
      onSubmit(attachedFile || undefined);
    }
  };

  const handleFileUpload = () => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to upload files",
        variant: "destructive",
      });
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 20MB",
        variant: "destructive",
      });
      return;
    }

    setAttachedFile(file);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
  };

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  };

  const handleVoiceInput = () => {
    if (isRecording) {
      setIsRecording(false);
      // Stop recording logic would go here
    } else {
      setIsRecording(true);
      // Start recording logic would go here
      toast({
        title: "Voice input",
        description: "Voice input feature coming soon!",
      });
      setTimeout(() => setIsRecording(false), 2000);
    }
  };

  React.useEffect(() => {
    adjustTextareaHeight();
  }, [value]);

  React.useEffect(() => {
    if (onClearFile) {
      onClearFile.current = () => setAttachedFile(null);
    }
  }, [onClearFile]);

  const quickPrompts = [
    "Explain this legal concept",
    "Draft a contract clause",
    "Review this document",
    "Legal precedent search"
  ];

  return (
    <div className="border-t bg-background-secondary/50 backdrop-blur-xl">
      <div className="mx-auto max-w-4xl p-4">
        
        {/* Quick prompts */}
        {!value && !attachedFile && (
          <div className="mb-4 animate-fade-in">
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => onChange(prompt)}
                  className="px-3 py-1.5 text-xs bg-muted/50 hover:bg-muted rounded-full border border-border/50 hover:border-primary/30 transition-all duration-200 text-muted-foreground hover:text-foreground"
                >
                  <Zap className="inline h-3 w-3 mr-1" />
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Attached file preview */}
        {attachedFile && (
          <div className="mb-3 p-3 bg-muted/30 rounded-xl border border-border/50 backdrop-blur-sm animate-scale-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Paperclip className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <span className="text-sm font-medium text-foreground">{attachedFile.name}</span>
                  <div className="text-xs text-muted-foreground">
                    {(attachedFile.size / 1024 / 1024).toFixed(1)} MB
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={removeAttachedFile}
                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              >
                ×
              </Button>
            </div>
          </div>
        )}

        {/* Input form */}
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="relative">
          <div className="flex items-end gap-3">
            
            {/* File upload button */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleFileUpload}
              disabled={disabled}
              className="flex-shrink-0 h-11 w-11 rounded-xl glass border-border/50 hover:bg-muted/50"
              title="Attach document"
            >
              <Paperclip className="h-4 w-4" />
            </Button>

            {/* Voice input button */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleVoiceInput}
              disabled={disabled}
              className={`flex-shrink-0 h-11 w-11 rounded-xl glass border-border/50 hover:bg-muted/50 ${isRecording ? 'bg-red-500/10 border-red-500/30 text-red-600' : ''}`}
              title="Voice input"
            >
              {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>

            {/* Text input container */}
            <div className="flex-1 relative glass rounded-xl border border-border/50 overflow-hidden">
              <Textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                onCompositionStart={() => setIsComposing(true)}
                onCompositionEnd={() => setIsComposing(false)}
                placeholder={placeholder}
                disabled={disabled || isLoading}
                className="min-h-[44px] max-h-[200px] resize-none border-0 bg-transparent pr-14 py-3 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/60"
                style={{ overflowY: 'auto' }}
              />
              
              {/* Send button */}
              <Button
                type="submit"
                size="icon"
                disabled={(!value.trim() && !attachedFile) || isLoading || disabled}
                className="absolute right-2 bottom-2 h-8 w-8 btn-premium disabled:opacity-50 disabled:hover:transform-none"
              >
                {isLoading ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Help text */}
          <div className="flex justify-between items-center mt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>Press ⏎ to send, ⇧⏎ for new line</span>
              {!user && (
                <span className="text-primary">Sign in to upload documents</span>
              )}
            </div>
            {isLoading && (
              <span className="text-primary animate-pulse">AI is processing...</span>
            )}
          </div>
        </form>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          className="hidden"
          accept=".pdf,.doc,.docx,.txt,.md"
        />
      </div>
    </div>
  );
};

export default PremiumChatInput;