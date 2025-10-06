import React from "react";
import { Button } from "@/components/ui/button";
import { Scale, Menu, User, Sparkles, Crown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface PremiumHeaderProps {
  onShowPricing: () => void;
  onShowAuth: () => void;
}

export const PremiumHeader = ({ onShowPricing, onShowAuth }: PremiumHeaderProps) => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 glass backdrop-blur-xl">
      <div className="container flex h-16 items-center">
        <div className="mr-6 flex items-center">
          <a className="flex items-center space-x-4" href="/">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary text-white shadow-glow">
              <Scale className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <div className="font-bold text-lg bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                LegalAI
              </div>
              <div className="text-xs text-muted-foreground -mt-1">
                Professional
              </div>
            </div>
          </a>
        </div>
        
        <div className="flex flex-1 items-center justify-between space-x-4">
          <nav className="hidden md:flex items-center space-x-4 text-sm font-medium">
            <a
              className="transition-colors hover:text-primary text-muted-foreground"
              href="#features"
            >
              Features
            </a>
            <a
              className="transition-colors hover:text-primary text-muted-foreground"
              href="#solutions"
            >
              Solutions
            </a>
            <Button 
              variant="ghost" 
              onClick={onShowPricing}
              className="text-muted-foreground hover:text-primary"
            >
              <Crown className="w-4 h-4 mr-2" />
              Pricing
            </Button>
          </nav>
          
          <div className="flex items-center space-x-4">
            {!user ? (
              <>
                <Button 
                  variant="ghost" 
                  onClick={onShowAuth} 
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  Sign In
                </Button>
                <Button 
                  onClick={onShowAuth} 
                  size="sm"
                  className="btn-premium"
                >
                  <User className="w-4 h-4 mr-2" />
                  Get Started
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-primary/10 text-primary text-sm">
                  <Sparkles className="h-3 w-3" />
                  Pro Plan
                </div>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                  <User className="h-4 w-4" />
                </Button>
              </div>
            )}
            
            <Button 
              className="md:hidden" 
              size="icon" 
              variant="ghost"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};