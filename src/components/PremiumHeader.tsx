import React from "react";
import { Button } from "@/components/ui/button";
import { Scale, User, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface PremiumHeaderProps {
  onShowAuth: () => void;
}

export const PremiumHeader = ({ onShowAuth }: PremiumHeaderProps) => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();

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
        
        <div className="flex flex-1 items-center justify-end space-x-4">
          <div className="flex items-center space-x-3">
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
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-sm text-muted-foreground truncate max-w-[180px]">
                  {user.email}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  title="Sign out"
                  onClick={async () => {
                    await signOut();
                    toast({ title: "Signed out" });
                  }}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};