import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Upload, Send, Paperclip, MessageCircle, Bot, Mic, MicOff, Volume2, LogOut, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DeepseekService, type DeepseekMessage } from "@/services/deepseekService";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useAuth } from "@/hooks/useAuth";
import { useConversations } from "@/hooks/useConversations";
import { useFileUpload } from "@/hooks/useFileUpload";
import { AuthDialog } from "@/components/AuthDialog";

interface DisplayMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const ChatInterface = () => {
  const [displayMessages, setDisplayMessages] = useState<DisplayMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: "Hello! I'm your AI Legal Assistant. I can help you understand Indian and global laws in simple language. You can ask me questions or upload legal documents for analysis. How can I help you today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const { toast } = useToast();
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  
  // Auth and data hooks
  const { user, signOut } = useAuth();
  const { 
    messages, 
    currentConversationId, 
    addMessage, 
    startNewConversation 
  } = useConversations(user?.id);
  const { uploadFile, uploading } = useFileUpload(user?.id);
  
  // Speech recognition
  const {
    isListening,
    transcript,
    isSupported: speechSupported,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();

  // Update input when speech transcript changes
  useEffect(() => {
    if (transcript) {
      setInput(transcript);
    }
  }, [transcript]);

  // Convert DB messages to display format
  useEffect(() => {
    const convertedMessages: DisplayMessage[] = messages.map(msg => ({
      id: msg.id,
      type: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: new Date(msg.created_at)
    }));
    
    if (convertedMessages.length === 0) {
      // Show welcome message if no messages
      setDisplayMessages([{
        id: '1',
        type: 'assistant',
        content: "Hello! I'm your AI Legal Assistant. I can help you understand Indian and global laws in simple language. You can ask me questions or upload legal documents for analysis. How can I help you today?",
        timestamp: new Date()
      }]);
    } else {
      setDisplayMessages(convertedMessages);
    }
  }, [messages]);

  // Start new conversation if user is logged in and no current conversation
  useEffect(() => {
    if (user && !currentConversationId) {
      startNewConversation();
    }
  }, [user, currentConversationId, startNewConversation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userInput = input;
    setInput("");
    setIsLoading(true);
    resetTranscript();

    try {
      // Add user message to display (for both auth and guest users)
      const userMessage: DisplayMessage = {
        id: Date.now().toString(),
        type: 'user',
        content: userInput,
        timestamp: new Date()
      };
      setDisplayMessages(prev => [...prev, userMessage]);

      // If user is authenticated, save to database
      if (user) {
        // Ensure we have a conversation
        if (!currentConversationId) {
          const conversation = await startNewConversation();
          if (!conversation) return;
        }
        
        // Save user message to database
        await addMessage(currentConversationId!, 'user', userInput);
      }
      
      // Get conversation history for AI context
      const conversationHistory: DeepseekMessage[] = user && messages ? 
        messages.slice(-10).map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content
        })) : displayMessages.slice(-10).map(msg => ({
          role: msg.type as 'user' | 'assistant',
          content: msg.content
        }));
      
      // Get AI response
      const aiResponse = await DeepseekService.getLegalAdvice(userInput, conversationHistory);
      
      // Add AI response to display
      const aiMessage: DisplayMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      };
      setDisplayMessages(prev => [...prev, aiMessage]);
      
      // Save AI response to database if user is logged in
      if (user && currentConversationId) {
        await addMessage(currentConversationId, 'assistant', aiResponse);
      }
      
    } catch (error) {
      console.error('Error in chat:', error);
      toast({
        title: "Error",
        description: "Failed to process your message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeechToggle = async () => {
    console.log('Speech toggle clicked, isListening:', isListening, 'speechSupported:', speechSupported);
    
    if (!speechSupported) {
      toast({
        title: "Voice input not supported",
        description: "Your browser doesn't support voice input. Please try Chrome, Edge, or Safari.",
        variant: "destructive",
      });
      return;
    }
    
    if (isListening) {
      stopListening();
    } else {
      try {
        resetTranscript();
        await startListening();
        toast({
          title: "Voice input started",
          description: "Speak now, I'm listening...",
        });
      } catch (error) {
        console.error('Error starting speech recognition:', error);
        toast({
          title: "Voice input failed",
          description: "Could not start voice input. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleCopyMessage = async (messageContent: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(messageContent);
      setCopiedMessageId(messageId);
      toast({
        title: "Copied to clipboard",
        description: "Message copied successfully",
      });
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedMessageId(null);
      }, 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Unable to copy message to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleTextToSpeech = (messageId: string, text: string) => {
    // Stop any current speech
    if (speechSynthesisRef.current) {
      speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }

    // If clicking the same message that's speaking, just stop
    if (speakingMessageId === messageId) {
      return;
    }

    // Check if speech synthesis is supported
    if (!('speechSynthesis' in window)) {
      toast({
        title: "Text-to-speech not supported",
        description: "Your browser doesn't support text-to-speech.",
        variant: "destructive",
      });
      return;
    }

    // Clean text for speech - remove markdown, symbols, and format for natural speech
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold markdown
      .replace(/\*(.*?)\*/g, '$1') // Remove italic markdown
      .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Remove links, keep text
      .replace(/#{1,6}\s/g, '') // Remove headers
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1') // Remove code blocks
      .replace(/[•\-\*]\s/g, '') // Remove bullet points
      .replace(/\n{2,}/g, '. ') // Replace multiple newlines with periods
      .replace(/\n/g, ' ') // Replace single newlines with spaces
      .replace(/\s{2,}/g, ' ') // Remove multiple spaces
      .replace(/([.!?])\s*([A-Z])/g, '$1 $2') // Ensure space after sentences
      .trim();

    // Create new utterance
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    utterance.volume = 0.8;

    // Set event handlers
    utterance.onstart = () => {
      setSpeakingMessageId(messageId);
    };

    utterance.onend = () => {
      setSpeakingMessageId(null);
      speechSynthesisRef.current = null;
    };

    utterance.onerror = () => {
      setSpeakingMessageId(null);
      speechSynthesisRef.current = null;
      toast({
        title: "Speech error",
        description: "Could not read the message aloud.",
        variant: "destructive",
      });
    };

    // Start speaking
    speechSynthesisRef.current = utterance;
    speechSynthesis.speak(utterance);
  };

  const handleFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if user is authenticated
    if (!user) {
      setShowAuthDialog(true);
      return;
    }

    // Ensure we have a conversation
    if (!currentConversationId) {
      const conversation = await startNewConversation();
      if (!conversation) return;
    }

    try {
      // Upload file to Supabase
      const uploadedFile = await uploadFile(file);
      
      if (uploadedFile) {
        // Add message about uploaded file
        await addMessage(
          currentConversationId!, 
          'user', 
          `📄 Uploaded document: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
        );
      }
    } catch (error) {
      console.error('Error uploading file:', error);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto min-h-0">
      {/* Header with user info and sign out */}
      {user && (
        <div className="p-3 md:p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                {user.email?.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-muted-foreground">{user.email}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      )}
      
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4 min-h-0">
        {displayMessages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex items-start space-x-2 md:space-x-3 max-w-[85%] md:max-w-[80%] ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
              <div className={`flex-shrink-0 w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center ${
                message.type === 'user' 
                  ? 'bg-chat-user text-chat-user-foreground' 
                  : 'bg-chat-assistant text-chat-assistant-foreground'
              }`}>
                {message.type === 'user' ? <MessageCircle className="w-3 h-3 md:w-4 md:h-4" /> : <Bot className="w-3 h-3 md:w-4 md:h-4" />}
              </div>
              <Card className={`p-3 md:p-4 ${
                message.type === 'user' 
                  ? 'bg-chat-user text-chat-user-foreground' 
                  : 'bg-chat-assistant text-chat-assistant-foreground'
              }`}>
                <div className="flex justify-between items-start">
                  <p className="text-sm md:text-base whitespace-pre-wrap flex-1">{message.content}</p>
                  {message.type === 'assistant' && (
                    <div className="flex items-center space-x-1 ml-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyMessage(message.content, message.id)}
                        className={`h-5 w-5 md:h-6 md:w-6 p-0 ${copiedMessageId === message.id ? 'text-green-500' : 'opacity-60 hover:opacity-100'}`}
                        title={copiedMessageId === message.id ? "Copied!" : "Copy message"}
                      >
                        {copiedMessageId === message.id ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTextToSpeech(message.id, message.content)}
                        className={`h-5 w-5 md:h-6 md:w-6 p-0 ${speakingMessageId === message.id ? 'text-primary' : 'opacity-60 hover:opacity-100'}`}
                        title={speakingMessageId === message.id ? "Stop speaking" : "Read aloud"}
                      >
                        <Volume2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
                <span className="text-xs opacity-70 mt-1 md:mt-2 block">
                  {message.timestamp.toLocaleTimeString()}
                </span>
              </Card>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-start space-x-3 max-w-[80%]">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-chat-assistant text-chat-assistant-foreground flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <Card className="p-4 bg-chat-assistant text-chat-assistant-foreground">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Debug info for voice input */}
      {process.env.NODE_ENV === 'development' && (
        <div className="p-2 bg-muted/50 text-xs">
          <p>Voice Debug: Supported: {speechSupported ? 'Yes' : 'No'}, Listening: {isListening ? 'Yes' : 'No'}</p>
          <p>Location: {window.location.protocol}</p>
          <p>User Agent: {navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Safari') ? 'Safari' : 'Other'}</p>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t bg-background p-3 md:p-4 flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex flex-col space-y-2 md:space-y-3">
          <div className="flex items-end space-x-2">
            <div className="flex-1">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "Listening... Speak now" : "Ask me any legal question..."}
                className={`min-h-[50px] md:min-h-[60px] resize-none text-sm md:text-base ${isListening ? 'border-primary bg-primary/5' : ''}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
              />
            </div>
            <div className="flex flex-col space-y-1 md:space-y-2">
              {speechSupported && (
                <Button
                  type="button"
                  variant={isListening ? "default" : "outline"}
                  size="icon"
                  onClick={handleSpeechToggle}
                  title={isListening ? "Stop listening" : "Start voice input"}
                  className={`h-8 w-8 md:h-10 md:w-10 ${isListening ? 'bg-primary text-primary-foreground animate-pulse' : ''}`}
                >
                  {isListening ? <MicOff className="h-3 w-3 md:h-4 md:w-4" /> : <Mic className="h-3 w-3 md:h-4 md:w-4" />}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleFileUpload}
                title="Upload document"
                className="h-8 w-8 md:h-10 md:w-10"
                disabled={uploading}
              >
                {uploading ? (
                  <div className="w-3 h-3 md:w-4 md:h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Paperclip className="h-3 w-3 md:h-4 md:w-4" />
                )}
              </Button>
              <Button type="submit" size="icon" disabled={!input.trim() || isLoading} className="h-8 w-8 md:h-10 md:w-10">
                <Send className="h-3 w-3 md:h-4 md:w-4" />
              </Button>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground space-y-1 sm:space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-1 sm:space-y-0">
              <span className="hidden sm:inline">Press Enter to send, Shift+Enter for new line</span>
              <span className="sm:hidden">Enter to send, Shift+Enter for new line</span>
              {speechSupported && (
                <span className={isListening ? 'text-primary font-medium' : ''}>
                  {isListening ? '🎤 Listening...' : '🎤 Voice available'}
                </span>
              )}
            </div>
            {user ? (
              <span className="text-right">Logged in as {user.email}</span>
            ) : (
              <Button
                variant="link"
                size="sm"
                onClick={() => setShowAuthDialog(true)}
                className="text-xs h-auto p-0"
              >
                Sign in to save conversations
              </Button>
            )}
          </div>
        </form>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,.doc,.docx,.txt"
          className="hidden"
        />
      </div>
      
      {/* Auth Dialog */}
      <AuthDialog open={showAuthDialog} onOpenChange={setShowAuthDialog} />
    </div>
  );
};