import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Upload, Send, Paperclip, MessageCircle, Bot, Mic, MicOff, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DeepseekService, type DeepseekMessage } from "@/services/deepseekService";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ConversationHistory {
  messages: DeepseekMessage[];
}

export const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: "Hello! I'm your AI Legal Assistant. I can help you understand Indian and global laws in simple language. You can ask me questions or upload legal documents for analysis. How can I help you today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<DeepseekMessage[]>([]);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const { toast } = useToast();
  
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    
    // Add to conversation history for context
    const newUserMessage: DeepseekMessage = { role: 'user', content: input };
    const updatedHistory = [...conversationHistory, newUserMessage];
    setConversationHistory(updatedHistory);
    
    setInput("");
    setIsLoading(true);
    resetTranscript(); // Clear speech transcript

    try {
      const aiResponse = await DeepseekService.getLegalAdvice(input, conversationHistory);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      
      // Add AI response to conversation history
      const assistantHistoryMessage: DeepseekMessage = { role: 'assistant', content: aiResponse };
      setConversationHistory([...updatedHistory, assistantHistoryMessage]);
      
    } catch (error) {
      console.error('Error getting AI response:', error);
      toast({
        title: "Error",
        description: "Failed to get AI response. Please try again.",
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      toast({
        title: "Document uploaded",
        description: `${file.name} has been uploaded for analysis.`,
      });
      
      const uploadMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: `📄 Uploaded document: ${file.name}`,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, uploadMessage]);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-2 md:p-4 space-y-3 md:space-y-4 pb-1">
        {messages.map((message) => (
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
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleTextToSpeech(message.id, message.content)}
                      className={`ml-2 h-5 w-5 md:h-6 md:w-6 p-0 ${speakingMessageId === message.id ? 'text-primary' : 'opacity-60 hover:opacity-100'}`}
                      title={speakingMessageId === message.id ? "Stop speaking" : "Read aloud"}
                    >
                      <Volume2 className="h-3 w-3" />
                    </Button>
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

      {/* ChatGPT-style Input Area */}
      <div className="p-2 md:p-3 border-t bg-background/95 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="relative">
            {/* Main input container with ChatGPT-style design */}
            <div className="relative flex items-center bg-background border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow focus-within:shadow-md focus-within:border-primary/50">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "Listening... Speak now" : "Message Legal AI Assistant..."}
                className={`flex-1 min-h-[44px] max-h-32 p-3 pr-16 md:pr-20 resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm md:text-base placeholder:text-muted-foreground ${isListening ? 'bg-primary/5' : ''}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
              />
              
              {/* Action buttons - ChatGPT style */}
              <div className="absolute right-2 flex items-center space-x-1">
                {speechSupported && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleSpeechToggle}
                    title={isListening ? "Stop listening" : "Start voice input"}
                    className={`h-8 w-8 p-0 hover:bg-muted ${isListening ? 'text-primary animate-pulse' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleFileUpload}
                  title="Upload document"
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button 
                  type="submit" 
                  size="sm" 
                  disabled={!input.trim() || isLoading}
                  className="h-8 w-8 p-0 rounded-lg"
                  title="Send message"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Footer info - subtle and compact */}
            <div className="flex justify-between items-center mt-2 px-1">
              <div className="flex items-center space-x-3 text-xs text-muted-foreground">
                {speechSupported && (
                  <span className={isListening ? 'text-primary font-medium' : ''}>
                    {isListening ? '🎤 Listening' : '🎤 Voice'}
                  </span>
                )}
                <span className="hidden sm:inline">Enter to send • Shift+Enter for new line</span>
              </div>
              <span className="text-xs text-muted-foreground">15/20 free</span>
            </div>
          </form>
        </div>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,.doc,.docx,.txt"
          className="hidden"
        />
      </div>
    </div>
  );
};