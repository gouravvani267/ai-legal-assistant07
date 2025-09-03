import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menu, Plus } from "lucide-react";
import { GeminiService, type GeminiMessage } from "@/services/geminiService";
import { useAuth } from "@/hooks/useAuth";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useToast } from "@/hooks/use-toast";
import { AuthDialog } from "@/components/AuthDialog";
import { ChatSidebar } from "@/components/ChatSidebar";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";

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

interface Chat {
  id: string;
  title: string;
  messages: Message[];
  timestamp: Date;
}

export const ChatInterface = () => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const clearFileRef = useRef<(() => void) | null>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();

  // Initialize with a default chat if none exists
  useEffect(() => {
    if (chats.length === 0) {
      const defaultChat: Chat = {
        id: 'default',
        title: 'New Chat',
        messages: [{
          id: '1',
          type: 'assistant',
          content: "Hello! I'm your AI Legal Assistant. I can help you understand laws in simple language. You can ask me questions or upload legal documents for analysis. How can I help you today?",
          timestamp: new Date()
        }],
        timestamp: new Date()
      };
      setChats([defaultChat]);
      setCurrentChatId('default');
    }
  }, [chats.length]);

  // Auto-scroll to bottom when new messages are added
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chats, currentChatId]);

  const currentChat = chats.find(chat => chat.id === currentChatId);

  const createNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [{
        id: '1',
        type: 'assistant',
        content: "Hello! I'm your AI Legal Assistant. How can I help you today?",
        timestamp: new Date()
      }],
      timestamp: new Date()
    };
    setChats(prev => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
    setInput("");
  };

  const selectChat = (chatId: string) => {
    setCurrentChatId(chatId);
    setSidebarOpen(false);
  };

  const deleteChat = (chatId: string) => {
    setChats(prev => prev.filter(chat => chat.id !== chatId));
    if (currentChatId === chatId) {
      const remainingChats = chats.filter(chat => chat.id !== chatId);
      if (remainingChats.length > 0) {
        setCurrentChatId(remainingChats[0].id);
      } else {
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
    if ((!input.trim() && !attachedFile) || isLoading || !currentChat) return;

    const userInput = input;
    setIsLoading(true);

    let fileData = null;
    
    // Handle file upload if there's an attached file
    if (attachedFile && user) {
      try {
        const { uploadFile } = useFileUpload(user.id);
        fileData = await uploadFile(attachedFile);
        if (!fileData) {
          setIsLoading(false);
          return;
        }
      } catch (error) {
        console.error('Error uploading file:', error);
        setIsLoading(false);
        return;
      }
    }

    // Clear input and file only after successful processing
    setInput("");
    if (clearFileRef.current) {
      clearFileRef.current();
    }

    // Create message content
    let messageContent = userInput;
    if (fileData) {
      messageContent += fileData ? `\n\n📎 Attached: ${fileData.name}` : '';
    }

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: messageContent,
      timestamp: new Date()
    };

    // Update chat with user message
    const updatedChat = {
      ...currentChat,
      messages: [...currentChat.messages, userMessage],
      title: currentChat.messages.length === 1 ? (userInput || attachedFile?.name || 'New Chat').slice(0, 50) + '...' : currentChat.title
    };

    setChats(prev => prev.map(chat => 
      chat.id === currentChatId ? updatedChat : chat
    ));

    try {
      // Get conversation history
      const conversationHistory: GeminiMessage[] = updatedChat.messages.slice(-10).map(msg => ({
        role: msg.type as 'user' | 'assistant',
        content: msg.content
      }));

      // Prepare input for AI (include file context if available)
      let aiInput = userInput;
      if (fileData) {
        aiInput += `\n\nI've uploaded a document: ${fileData.name}. Please analyze it and provide relevant legal insights.`;
      }

      // Get AI response
      const aiResponse = await GeminiService.getLegalAdvice(aiInput, conversationHistory);
      
      // Add AI response
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      };

      const finalChat = {
        ...updatedChat,
        messages: [...updatedChat.messages, aiMessage]
      };

      setChats(prev => prev.map(chat => 
        chat.id === currentChatId ? finalChat : chat
      ));
      
    } catch (error) {
      console.error('Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: "Sorry, I'm having trouble connecting. Please try again.",
        timestamp: new Date()
      };

      const errorChat = {
        ...updatedChat,
        messages: [...updatedChat.messages, errorMessage]
      };

      setChats(prev => prev.map(chat => 
        chat.id === currentChatId ? errorChat : chat
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!currentChat || isLoading || isRegenerating) return;

    const lastUserMessage = currentChat.messages
      .slice()
      .reverse()
      .find(msg => msg.type === 'user');

    if (!lastUserMessage) return;

    setIsRegenerating(true);

    try {
      // Remove the last assistant message
      const messagesWithoutLastAssistant = currentChat.messages.filter((msg, index) => {
        if (index === currentChat.messages.length - 1 && msg.type === 'assistant') {
          return false;
        }
        return true;
      });

      const conversationHistory: GeminiMessage[] = messagesWithoutLastAssistant.slice(-10).map(msg => ({
        role: msg.type as 'user' | 'assistant',
        content: msg.content
      }));

      // Get new AI response
      const aiResponse = await GeminiService.getLegalAdvice(lastUserMessage.content, conversationHistory);
      
      // Add new AI response
      const aiMessage: Message = {
        id: Date.now().toString(),
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      };

      const regeneratedChat = {
        ...currentChat,
        messages: [...messagesWithoutLastAssistant, aiMessage]
      };

      setChats(prev => prev.map(chat => 
        chat.id === currentChatId ? regeneratedChat : chat
      ));
      
    } catch (error) {
      console.error('Error regenerating:', error);
      toast({
        title: "Regeneration failed",
        description: "Failed to regenerate response. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsRegenerating(false);
    }
  };


  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <ChatSidebar
        chats={chats.map(chat => ({
          id: chat.id,
          title: chat.title,
          timestamp: chat.timestamp,
          messageCount: chat.messages.length
        }))}
        currentChatId={currentChatId}
        onNewChat={createNewChat}
        onSelectChat={selectChat}
        onDeleteChat={deleteChat}
        onClearChats={() => setChats([])}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-white">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold">
              {currentChat?.title || 'Legal Assistant'}
            </h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={createNewChat}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </Button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          {currentChat?.messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              onRegenerate={message.type === 'assistant' ? handleRegenerate : undefined}
              isRegenerating={isRegenerating}
            />
          ))}
          
          {/* Loading indicator */}
          {isLoading && (
            <div className="py-4 bg-gray-50">
              <div className="mx-auto flex max-w-4xl gap-4 px-4">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-gray-500 text-white flex items-center justify-center">
                    A
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          isRegenerating={isRegenerating}
          onRegenerate={handleRegenerate}
          placeholder="Message Legal Assistant..."
          disabled={!currentChat}
          onClearFile={clearFileRef}
        />
      </div>
      
      {/* Auth Dialog */}
      <AuthDialog open={showAuthDialog} onOpenChange={setShowAuthDialog} />
    </div>
  );
};