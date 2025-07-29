import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Scale, Shield, Globe, Users } from "lucide-react";

interface AboutDialogProps {
  trigger: React.ReactNode;
}

export const AboutDialog = ({ trigger }: AboutDialogProps) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Scale className="h-6 w-6 text-primary" />
            About LegalAI
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <p className="text-muted-foreground">
            LegalAI is your intelligent legal assistant, designed to make legal information accessible to everyone. 
            We break down complex legal concepts into simple, understandable language.
          </p>
          
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Global Coverage</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Get legal guidance for laws from any country - US, UK, India, Canada, Australia, EU, and more.
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Specialized Focus</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Dedicated to legal questions only - ensuring accurate, relevant legal information every time.
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Human-Friendly</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Complex legal jargon translated into everyday language you can actually understand.
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Always Accurate</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Powered by advanced AI trained on legal databases from multiple jurisdictions.
              </p>
            </div>
          </div>
          
          <div className="border-t pt-4">
            <p className="text-xs text-muted-foreground">
              <strong>Disclaimer:</strong> LegalAI provides general legal information only and does not constitute legal advice. 
              For specific legal matters, please consult with a qualified attorney in your jurisdiction.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};