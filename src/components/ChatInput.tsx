import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Upload, Paperclip, RotateCcw } from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onFileUpload: (file: any) => void;
  isLoading: boolean;
  isRegenerating?: boolean;
  onRegenerate?: () => void;
  placeholder?: string;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  value,
  onChange,
  onSubmit,
  onFileUpload,
  isLoading,
  isRegenerating = false,
  onRegenerate,
  placeholder = "Message Legal Assistant...",
  disabled = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isComposing, setIsComposing] = useState(false);
  
  const { user } = useAuth();
  const { uploadFile, uploading } = useFileUpload(user?.id);
  const { toast } = useToast();

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      if (!isLoading && value.trim()) {
        onSubmit();
      }
    }
  };

  const handleSubmit = () => {
    if (!isLoading && value.trim()) {
      onSubmit();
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const uploadedFile = await uploadFile(file);
      if (uploadedFile) {
        onFileUpload(uploadedFile);
      }
    } catch (error) {
      console.error('Error uploading file:', error);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  };

  React.useEffect(() => {
    adjustTextareaHeight();
  }, [value]);

  return (
    <div className="border-t bg-white">
      <div className="mx-auto max-w-4xl p-4">
        {/* Regenerate button */}
        {onRegenerate && (
          <div className="flex justify-center mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="text-gray-600 hover:text-gray-800"
            >
              <RotateCcw className={`w-4 h-4 mr-2 ${isRegenerating ? 'animate-spin' : ''}`} />
              Regenerate response
            </Button>
          </div>
        )}

        {/* Input form */}
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="relative">
          <div className="flex items-end gap-2">
            {/* File upload button */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleFileUpload}
              disabled={uploading || disabled}
              className="flex-shrink-0 h-10 w-10"
              title="Upload document"
            >
              {uploading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Paperclip className="w-4 h-4" />
              )}
            </Button>

            {/* Text input */}
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                onCompositionStart={() => setIsComposing(true)}
                onCompositionEnd={() => setIsComposing(false)}
                placeholder={placeholder}
                disabled={disabled || isLoading}
                className="min-h-[44px] max-h-[200px] resize-none pr-12 py-3"
                style={{ overflowY: 'auto' }}
              />
              
              {/* Send button */}
              <Button
                type="submit"
                size="icon"
                disabled={!value.trim() || isLoading || disabled}
                className="absolute right-2 bottom-2 h-8 w-8 bg-blue-500 hover:bg-blue-600 text-white"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Help text */}
          <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
            <span>Press Enter to send, Shift+Enter for new line</span>
            {!user && (
              <span className="text-blue-600">Sign in to upload documents</span>
            )}
          </div>
        </form>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          accept=".pdf,.doc,.docx,.txt"
          className="hidden"
        />
      </div>
    </div>
  );
};

export default ChatInput;
