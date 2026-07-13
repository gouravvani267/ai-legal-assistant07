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
  const recognitionRef = useRef<any>(null);
  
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
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast({
        title: "Not supported",
        description: "Voice input isn't supported in this browser. Try Chrome or Edge.",
        variant: "destructive",
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";

    const baseText = value;

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      onChange((baseText ? baseText + " " : "") + transcript);
    };
    recognition.onerror = (e: any) => {
      setIsRecording(false);
      if (e.error !== "aborted" && e.error !== "no-speech") {
        toast({
          title: "Voice input error",
          description: e.error === "not-allowed"
            ? "Microphone access denied. Please allow it in your browser settings."
            : "Couldn't capture audio. Please try again.",
          variant: "destructive",
        });
      }
    };
    recognition.onend = () => setIsRecording(false);

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsRecording(true);
    } catch {
      setIsRecording(false);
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
      <div className="mx-auto max-w-4xl p-2 md:p-4">
        
        {/* Quick prompts */}
        {!value && !attachedFile && (
          <div className="mb-2 md:mb-4 animate-fade-in">
            <div className="flex flex-wrap gap-1 md:gap-2">
              {quickPrompts.map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => onChange(prompt)}
                  className="px-2 md:px-3 py-1 md:py-1.5 text-xs bg-muted/50 hover:bg-muted rounded-full border border-border/50 hover:border-primary/30 transition-all duration-200 text-muted-foreground hover:text-foreground"
                >
                  <Zap className="inline h-2.5 w-2.5 md:h-3 md:w-3 mr-1" />
                  <span className="hidden sm:inline">{prompt}</span>
                  <span className="sm:hidden">{prompt.split(' ')[0]}...</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Attached file preview */}
        {attachedFile && (
          <div className="mb-2 md:mb-3 p-2 md:p-3 bg-muted/30 rounded-xl border border-border/50 backdrop-blur-sm animate-scale-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 md:gap-3 min-w-0">
                <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
                  <Paperclip className="h-3 w-3 md:h-4 md:w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs md:text-sm font-medium text-foreground truncate block">{attachedFile.name}</span>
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
                className="h-6 w-6 md:h-8 md:w-8 p-0 text-muted-foreground hover:text-foreground flex-shrink-0"
              >
                ×
              </Button>
            </div>
          </div>
        )}

        {/* Input form */}
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="relative">
          <div className="flex items-end gap-1 md:gap-3">
            
            {/* File upload button */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleFileUpload}
              disabled={disabled}
              className="flex-shrink-0 h-9 w-9 md:h-11 md:w-11 rounded-xl glass border-border/50 hover:bg-muted/50"
              title="Attach document"
            >
              <Paperclip className="h-3 w-3 md:h-4 md:w-4" />
            </Button>

            {/* Voice input button - hidden on mobile */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleVoiceInput}
              disabled={disabled}
              className={`hidden md:flex flex-shrink-0 h-11 w-11 rounded-xl glass border-border/50 hover:bg-muted/50 ${isRecording ? 'bg-red-500/10 border-red-500/30 text-red-600' : ''}`}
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
                className="min-h-[40px] md:min-h-[44px] max-h-[120px] md:max-h-[200px] resize-none border-0 bg-transparent pr-12 md:pr-14 py-2 md:py-3 text-sm md:text-base focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/60"
                style={{ overflowY: 'auto' }}
              />
              
              {/* Send button */}
              <Button
                type="submit"
                size="icon"
                disabled={(!value.trim() && !attachedFile) || isLoading || disabled}
                className="absolute right-1.5 md:right-2 bottom-1.5 md:bottom-2 h-7 w-7 md:h-8 md:w-8 btn-premium disabled:opacity-50 disabled:hover:transform-none"
              >
                {isLoading ? (
                  <div className="h-3 w-3 md:h-4 md:w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Send className="h-3 w-3 md:h-4 md:w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Help text */}
          <div className="flex justify-between items-center mt-2 md:mt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 md:gap-4">
              <span className="hidden sm:inline">Press ⏎ to send, ⇧⏎ for new line</span>
              <span className="sm:hidden">⏎ send, ⇧⏎ new line</span>
              {!user && (
                <span className="text-primary hidden md:inline">Sign in to upload documents</span>
              )}
            </div>
            {isLoading && (
              <span className="text-primary animate-pulse text-xs">AI is processing...</span>
            )}
          </div>
        </form>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          className="hidden"
          accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,.log,.png,.jpg,.jpeg,.webp,.gif"
        />
      </div>
    </div>
  );
};

export default PremiumChatInput;