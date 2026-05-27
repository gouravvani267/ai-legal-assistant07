import { useState } from "react";
import { PremiumHeader } from "@/components/PremiumHeader";
import { PremiumWelcomeSection } from "@/components/PremiumWelcomeSection";
import { PremiumChatInterface } from "@/components/PremiumChatInterface";
import { AuthDialog } from "@/components/AuthDialog";

const Index = () => {
  const [showChat, setShowChat] = useState(false);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined);

  return (
    <div className="min-h-screen bg-background">
      {!showChat && (
        <PremiumHeader 
          onShowPricing={() => setShowChat(false)} 
          onShowAuth={() => setShowAuthDialog(true)}
        />
      )}
      
      <div className={showChat ? "h-screen" : "min-h-screen"}>
        {!showChat ? (
          <PremiumWelcomeSection onStartChat={(prompt) => { setInitialPrompt(prompt); setShowChat(true); }} />
        ) : (
          <PremiumChatInterface onBackToHome={() => setShowChat(false)} initialPrompt={initialPrompt} />
        )}
      </div>

      {/* Auth Dialog */}
      <AuthDialog open={showAuthDialog} onOpenChange={setShowAuthDialog} />
    </div>
  );
};

export default Index;
