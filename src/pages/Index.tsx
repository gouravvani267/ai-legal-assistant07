import { useState } from "react";
import { LegalHeader } from "@/components/LegalHeader";
import { WelcomeSection } from "@/components/WelcomeSection";
import { ChatInterface } from "@/components/ChatInterface";
import { AuthDialog } from "@/components/AuthDialog";

const Index = () => {
  const [showChat, setShowChat] = useState(false);
  const [showAuthDialog, setShowAuthDialog] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      {!showChat && (
        <LegalHeader 
          onShowPricing={() => setShowChat(false)} 
          onShowAuth={() => setShowAuthDialog(true)}
        />
      )}
      
      <div className={showChat ? "h-screen" : "flex flex-col min-h-[calc(100vh-4rem)]"}>
        {!showChat ? (
          <WelcomeSection onStartChat={() => setShowChat(true)} />
        ) : (
          <ChatInterface />
        )}
      </div>
      
      {/* Mobile-optimized floating action */}
      {!showChat && (
        <div className="fixed bottom-4 right-4 md:hidden z-40">
          <button
            onClick={() => setShowChat(true)}
            className="bg-gradient-to-r from-primary to-primary-glow text-primary-foreground p-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-4l-4 4v-4z" />
            </svg>
          </button>
        </div>
      )}

      {/* Auth Dialog */}
      <AuthDialog open={showAuthDialog} onOpenChange={setShowAuthDialog} />
    </div>
  );
};

export default Index;
