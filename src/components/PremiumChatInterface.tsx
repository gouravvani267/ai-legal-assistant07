import React, { useState, useEffect, useRef } from "react";
import { PremiumChatMessage } from "./PremiumChatMessage";
import { PremiumChatInput } from "./PremiumChatInput";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, MessageSquare, Trash2, Edit3, MoreVertical } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useToast } from "@/hooks/use-toast";
import { AuthDialog } from "./AuthDialog";
import { GeminiService } from "@/services/geminiService";

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  attachedFile?: File;
}

interface Chat {
  id: string;
  title: string;
  messages: Message[];
  timestamp: Date;
}

export const PremiumChatInterface = () => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const clearFileRef = useRef<(() => void) | null>(null);
  
  const { user } = useAuth();
  const { uploadFile } = useFileUpload();
  const { toast } = useToast();

  const currentChat = chats.find(chat => chat.id === currentChatId);

  useEffect(() => {
    if (!currentChatId && chats.length === 0) {
      createNewChat();
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [currentChat?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const generateChatTitle = (firstMessage: string): string => {
    const words = firstMessage.split(' ').slice(0, 6);
    return words.join(' ') + (firstMessage.split(' ').length > 6 ? '...' : '');
  };

  const createNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: "New Conversation",
      messages: [],
      timestamp: new Date(),
    };
    
    setChats(prev => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
  };

  const selectChat = (chatId: string) => {
    setCurrentChatId(chatId);
  };

  const deleteChat = (chatId: string) => {
    setChats(prev => prev.filter(chat => chat.id !== chatId));
    if (currentChatId === chatId) {
      const remainingChats = chats.filter(chat => chat.id !== chatId);
      setCurrentChatId(remainingChats.length > 0 ? remainingChats[0].id : null);
      if (remainingChats.length === 0) {
        createNewChat();
      }
    }
  };

  const updateChatTitle = (chatId: string, title: string) => {
    setChats(prev => prev.map(chat => 
      chat.id === chatId ? { ...chat, title } : chat
    ));
  };

  const handleSubmit = async (attachedFile?: File) => {
    if (!input.trim() && !attachedFile) return;
    if (!user) {
      setShowAuthDialog(true);
      return;
    }

    let fileUrl = "";
    if (attachedFile) {
      try {
        const uploadResult = await uploadFile(attachedFile);
        fileUrl = uploadResult.url;
      } catch (error) {
        toast({
          title: "Upload failed",
          description: "Could not upload file. Please try again.",
          variant: "destructive",
        });
        return;
      }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      isUser: true,
      timestamp: new Date(),
      attachedFile,
    };

    if (!currentChatId) {
      createNewChat();
    }

    const chatId = currentChatId || Date.now().toString();
    
    setChats(prev => prev.map(chat => 
      chat.id === chatId 
        ? { 
            ...chat, 
            messages: [...chat.messages, userMessage],
            title: chat.messages.length === 0 ? generateChatTitle(input) : chat.title
          }
        : chat
    ));

    setInput("");
    clearFileRef.current?.();
    setIsLoading(true);

    try {
      const aiResponse = await GeminiService.getLegalAdvice(
        input,
        [],
        attachedFile ? { name: attachedFile.name, url: fileUrl, size: attachedFile.size } : undefined
      );

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };

      setChats(prev => prev.map(chat => 
        chat.id === chatId 
          ? { ...chat, messages: [...chat.messages, aiMessage] }
          : chat
      ));
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!currentChat || currentChat.messages.length < 2) return;
    
    setIsRegenerating(true);
    const lastUserMessage = [...currentChat.messages].reverse().find(msg => msg.isUser);
    
    if (lastUserMessage) {
      try {
        const aiResponse = await GeminiService.getLegalAdvice(lastUserMessage.content);
        
        const newAiMessage: Message = {
          id: Date.now().toString(),
          content: aiResponse,
          isUser: false,
          timestamp: new Date(),
        };

        setChats(prev => prev.map(chat => 
          chat.id === currentChatId 
            ? { 
                ...chat, 
                messages: [...chat.messages.slice(0, -1), newAiMessage]
              }
            : chat
        ));
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to regenerate response. Please try again.",
          variant: "destructive",
        });
      }
    }
    setIsRegenerating(false);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 overflow-hidden border-r border-border/50 bg-background-secondary/50 backdrop-blur-xl`}>
        <div className="p-4">
          <Button 
            onClick={createNewChat}
            className="w-full btn-premium justify-start gap-3 mb-4"
          >
            <Plus className="h-4 w-4" />
            New Conversation
          </Button>

          <div className="space-y-2 max-h-[calc(100vh-12rem)] overflow-y-auto">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`group relative p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                  currentChatId === chat.id 
                    ? 'bg-primary/10 border border-primary/20' 
                    : 'hover:bg-muted/50 border border-transparent'
                }`}
                onClick={() => selectChat(chat.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <MessageSquare className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium truncate">{chat.title}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteChat(chat.id);
                    }}
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {chat.messages.length} messages
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border/50 bg-background-secondary/50 backdrop-blur-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="h-9 w-9"
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
              <h1 className="text-lg font-semibold">
                {currentChat?.title || "AI Legal Assistant"}
              </h1>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={createNewChat}
              className="glass border-border/50"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Chat
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto bg-gradient-mesh">
          <div className="mx-auto max-w-4xl p-4">
            {currentChat?.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-20">
                <div className="w-20 h-20 rounded-2xl bg-gradient-primary text-white flex items-center justify-center mb-6 shadow-glow">
                  <MessageSquare className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-bold mb-3">Start a conversation</h2>
                <p className="text-muted-foreground max-w-md">
                  Ask me anything about law, legal procedures, or get help with legal documents.
                </p>
              </div>
            ) : (
              <>
                {currentChat?.messages.map((message) => (
                  <PremiumChatMessage
                    key={message.id}
                    content={message.content}
                    isUser={message.isUser}
                    timestamp={message.timestamp}
                    attachedFile={message.attachedFile}
                    onRegenerate={!message.isUser ? handleRegenerate : undefined}
                  />
                ))}
                {(isLoading || isRegenerating) && (
                  <PremiumChatMessage
                    content=""
                    isUser={false}
                    timestamp={new Date()}
                    isLoading={true}
                  />
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>
        </div>

        {/* Input */}
        <PremiumChatInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          isLoading={isLoading || isRegenerating}
          onClearFile={clearFileRef}
        />
      </div>

      <AuthDialog open={showAuthDialog} onOpenChange={setShowAuthDialog} />
    </div>
  );
};