import React from "react";
import { Button } from "@/components/ui/button";
import { Scale, Menu, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface LegalHeaderProps {
  onShowPricing: () => void;
  onShowAuth: () => void;
}

export const LegalHeader = ({ onShowPricing, onShowAuth }: LegalHeaderProps) => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 flex">
          <a className="mr-6 flex items-center space-x-2" href="/">
            <Scale className="h-6 w-6" />
            <span className="hidden font-bold sm:inline-block">
              AI Legal Assistant
            </span>
          </a>
        </div>
        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <nav className="flex items-center space-x-6 text-sm font-medium">
            <a
              className="transition-colors hover:text-foreground/80 text-foreground/60"
              href="#features"
            >
              Features
            </a>
            <a
              className="transition-colors hover:text-foreground/80 text-foreground/60"
              href="#about"
            >
              About
            </a>
            <Button variant="ghost" onClick={onShowPricing}>
              Pricing
            </Button>
            {!user && (
              <Button variant="outline" onClick={onShowAuth} size="sm">
                <User className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            )}
          </nav>
          <Button className="md:hidden" size="icon" variant="ghost">
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
