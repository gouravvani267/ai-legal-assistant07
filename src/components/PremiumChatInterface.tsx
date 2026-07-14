import React, { useState, useEffect, useRef } from "react";
import { PremiumChatMessage } from "./PremiumChatMessage";
import { PremiumChatInput } from "./PremiumChatInput";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, MessageSquare, Trash2, Edit3, MoreVertical, Menu, X, Home } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useToast } from "@/hooks/use-toast";
import { AuthDialog } from "./AuthDialog";
import { GeminiService } from "@/services/geminiService";
import { createTypewriter } from "@/lib/typewriter";
import { useIsMobile } from "@/hooks/use-mobile";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Info, LogOut } from "lucide-react";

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

interface PremiumChatInterfaceProps {
  onBackToHome: () => void;
  initialPrompt?: string;
}

export const PremiumChatInterface = ({ onBackToHome, initialPrompt }: PremiumChatInterfaceProps) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [jurisdiction, setJurisdiction] = useState<string>(() =>
    typeof window !== "undefined" ? localStorage.getItem("legal-jurisdiction") || localStorage.getItem("nyaya-jurisdiction") || "India" : "India"
  );
  
  const isMobile = useIsMobile();
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const clearFileRef = useRef<(() => void) | null>(null);
  
  const { user, signOut } = useAuth();
  const { uploadFile } = useFileUpload(user?.id);
  const { toast } = useToast();

  const currentChat = chats.find(chat => chat.id === currentChatId);

  useEffect(() => {
    if (!currentChatId && chats.length === 0) {
      createNewChat();
    }
  }, []);

  // Apply initialPrompt from welcome page once
  const appliedInitialRef = useRef(false);
  useEffect(() => {
    if (initialPrompt && !appliedInitialRef.current) {
      appliedInitialRef.current = true;
      setInput(initialPrompt);
    }
  }, [initialPrompt]);

  useEffect(() => {
    localStorage.setItem("legal-jurisdiction", jurisdiction);
  }, [jurisdiction]);

  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile]);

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
    if (attachedFile && !user) {
      toast({
        title: "Sign in to attach files",
        description: "File uploads require an account. You can still chat without signing in.",
      });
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
      const chat = chats.find(c => c.id === chatId);
      const history = (chat?.messages || []).map(m => ({
        role: (m.isUser ? "user" : "assistant") as "user" | "assistant",
        content: m.content,
      }));

      const aiMessageId = (Date.now() + 1).toString();
      const aiMessage: Message = {
        id: aiMessageId,
        content: "",
        isUser: false,
        timestamp: new Date(),
      };
      setChats(prev => prev.map(chat =>
        chat.id === chatId
          ? { ...chat, messages: [...chat.messages, aiMessage] }
          : chat
      ));

      const writer = createTypewriter((slice) => {
        setChats(prev => prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                messages: chat.messages.map(m =>
                  m.id === aiMessageId ? { ...m, content: m.content + slice } : m
                ),
              }
            : chat
        ));
      });

      await GeminiService.streamLegalAdvice(
        input,
        history,
        attachedFile ? { name: attachedFile.name, url: fileUrl, size: attachedFile.size } : undefined,
        jurisdiction,
        (delta) => writer.push(delta)
      );
      await writer.flush();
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
        const priorHistory = currentChat.messages
          .slice(0, -1)
          .map(m => ({
            role: (m.isUser ? "user" : "assistant") as "user" | "assistant",
            content: m.content,
          }));
        const newAiMessageId = Date.now().toString();
        const newAiMessage: Message = {
          id: newAiMessageId,
          content: "",
          isUser: false,
          timestamp: new Date(),
        };
        setChats(prev => prev.map(chat =>
          chat.id === currentChatId
            ? { ...chat, messages: [...chat.messages.slice(0, -1), newAiMessage] }
            : chat
        ));

        const writer = createTypewriter((slice) => {
          setChats(prev => prev.map(chat =>
            chat.id === currentChatId
              ? {
                  ...chat,
                  messages: chat.messages.map(m =>
                    m.id === newAiMessageId ? { ...m, content: m.content + slice } : m
                  ),
                }
              : chat
          ));
        });

        await GeminiService.streamLegalAdvice(
          lastUserMessage.content,
          priorHistory,
          undefined,
          jurisdiction,
          (delta) => writer.push(delta)
        );
        await writer.flush();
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
    <div className="flex h-screen bg-background relative">
      {/* Mobile Backdrop */}
      {isMobile && sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden" 
          onClick={() => setSidebarOpen(false)} 
        />
      )}
      
      {/* Sidebar */}
      <div className={`${
        isMobile 
          ? sidebarOpen 
            ? 'fixed left-0 top-0 h-full w-80 z-50' 
            : 'w-0 -translate-x-full'
          : sidebarOpen 
            ? 'w-80' 
            : 'w-0'
      } transition-all duration-300 overflow-hidden border-r border-border/50 bg-background-secondary/50 backdrop-blur-xl`}>
        <div className="p-4 h-full flex flex-col">
          {isMobile && (
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Conversations</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
          
          <Button 
            onClick={createNewChat}
            className="w-full btn-premium justify-start gap-3 mb-4"
          >
            <Plus className="h-4 w-4" />
            New Conversation
          </Button>

          <div className="space-y-2 flex-1 overflow-y-auto">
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
        <div className="border-b border-border/50 bg-background-secondary/50 backdrop-blur-xl p-3 md:p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="h-8 w-8 md:h-9 md:w-9 flex-shrink-0"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onBackToHome}
                className="h-8 w-8 md:h-9 md:w-9 flex-shrink-0"
                title="Back to Home"
              >
                <Home className="h-4 w-4" />
              </Button>
              <h1 className="text-base md:text-lg font-semibold truncate">
                {currentChat?.title || "AI Legal Assistant"}
              </h1>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Select value={jurisdiction} onValueChange={setJurisdiction}>
                <SelectTrigger className="h-7 md:h-8 w-[100px] md:w-[130px] text-xs md:text-sm">
                  <SelectValue placeholder="Jurisdiction" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-detect</SelectItem>
                  <SelectItem value="India">India</SelectItem>
                  <SelectItem value="United States">United States</SelectItem>
                  <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                  <SelectItem value="European Union">European Union</SelectItem>
                  <SelectItem value="Canada">Canada</SelectItem>
                  <SelectItem value="Australia">Australia</SelectItem>
                </SelectContent>
              </Select>
              {!user ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAuthDialog(true)}
                  className="glass border-border/50 text-xs md:text-sm px-2 md:px-3 h-7 md:h-8"
                >
                  Sign In
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="hidden md:inline text-xs md:text-sm text-muted-foreground truncate max-w-[160px]">
                    {user.email}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      await signOut();
                      toast({ title: "Signed out" });
                    }}
                    className="h-7 w-7 md:h-8 md:w-8"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {!isMobile && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={createNewChat}
                  className="glass border-border/50"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Chat
                </Button>
              )}
            </div>
          </div>
          {/* Disclaimer banner */}
          <div className="mt-2 flex items-center gap-2 text-[11px] md:text-xs text-muted-foreground bg-muted/40 border border-border/40 rounded-md px-2 py-1">
            <Info className="h-3 w-3 flex-shrink-0" />
            <span>This assistant provides general legal information, not legal advice. Always consult a licensed lawyer for your situation.</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto bg-gradient-mesh">
          <div className="mx-auto max-w-4xl p-2 md:p-4">
            {currentChat?.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-10 md:py-20 px-4">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-primary text-white flex items-center justify-center mb-4 md:mb-6 shadow-glow">
                  <MessageSquare className="h-8 w-8 md:h-10 md:w-10" />
                </div>
                <h2 className="text-xl md:text-2xl font-bold mb-2 md:mb-3">Start a conversation</h2>
                <p className="text-muted-foreground max-w-md text-sm md:text-base">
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