import { Scale, Menu, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AboutDialog } from "@/components/AboutDialog";
import { SignInDialog } from "@/components/SignInDialog";

interface LegalHeaderProps {
  onShowPricing?: () => void;
}

export const LegalHeader = ({ onShowPricing }: LegalHeaderProps) => {
  const scrollToPricing = () => {
    const pricingSection = document.getElementById('pricing-section');
    if (pricingSection) {
      pricingSection.scrollIntoView({ behavior: 'smooth' });
    } else if (onShowPricing) {
      onShowPricing();
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <div className="rounded-lg bg-gradient-to-br from-primary to-primary-glow p-2">
              <Scale className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
                LegalAI
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Your AI Legal Assistant
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="hidden md:flex"
            onClick={scrollToPricing}
          >
            Pricing
          </Button>
          <AboutDialog
            trigger={
              <Button variant="ghost" size="sm" className="hidden md:flex">
                About
              </Button>
            }
          />
          <SignInDialog
            trigger={
              <Button variant="outline" size="sm">
                <User className="h-4 w-4 mr-2" />
                Sign In
              </Button>
            }
          />
          <Button size="sm" className="md:hidden">
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};