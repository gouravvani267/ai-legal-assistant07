import { Scale, FileText, MessageSquare, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: MessageSquare,
    title: "Ask Any Legal Question",
    description: "Get clear, simple answers about Indian and global laws in everyday language"
  },
  {
    icon: FileText,
    title: "Document Analysis",
    description: "Upload contracts, agreements, or legal documents for instant analysis"
  },
  {
    icon: Scale,
    title: "Accurate Legal Citations",
    description: "Every response includes relevant legal sections and case references"
  },
  {
    icon: Shield,
    title: "Confidential & Secure",
    description: "Your legal queries and documents are completely private and secure"
  }
];

interface WelcomeSectionProps {
  onStartChat: () => void;
}

export const WelcomeSection = ({ onStartChat }: WelcomeSectionProps) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 text-center">
      <div className="max-w-4xl mx-auto w-full">
        <div className="mb-8 md:mb-12">
          <div className="mx-auto mb-4 md:mb-6 w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
            <Scale className="w-8 h-8 md:w-10 md:h-10 text-primary-foreground" />
          </div>
          
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 md:mb-6 bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent leading-tight">
            Your AI Legal Assistant
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl text-muted-foreground mb-6 md:mb-8 max-w-3xl mx-auto leading-relaxed">
            Get instant legal advice in simple language. Ask questions, upload documents, and understand your rights with AI-powered legal expertise.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center items-center mb-8 md:mb-12">
            <div className="text-center">
              <span className="text-xl md:text-2xl font-bold text-primary">20</span>
              <p className="text-xs md:text-sm text-muted-foreground">Free consultations</p>
            </div>
            <div className="w-px h-6 md:h-8 bg-border hidden sm:block"></div>
            <div className="text-center">
              <span className="text-xl md:text-2xl font-bold text-legal-success">24/7</span>
              <p className="text-xs md:text-sm text-muted-foreground">Available anytime</p>
            </div>
            <div className="w-px h-6 md:h-8 bg-border hidden sm:block"></div>
            <div className="text-center">
              <span className="text-xl md:text-2xl font-bold text-legal-warning">100%</span>
              <p className="text-xs md:text-sm text-muted-foreground">Confidential</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12">
          {features.map((feature, index) => (
            <Card key={index} className="transition-all duration-300 hover:shadow-lg hover:scale-105">
              <CardContent className="p-4 md:p-6 text-center">
                <div className="mx-auto mb-3 md:mb-4 w-10 h-10 md:w-12 md:h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary-glow/20 flex items-center justify-center">
                  <feature.icon className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2 text-sm md:text-base">{feature.title}</h3>
                <p className="text-xs md:text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="bg-gradient-to-r from-primary/10 to-primary-glow/10 rounded-lg p-6 md:p-8 border border-primary/20">
          <h2 className="text-xl md:text-2xl font-bold mb-3 md:mb-4">Ready to get legal help?</h2>
          <p className="text-sm md:text-base text-muted-foreground mb-4 md:mb-6">
            Start with a simple question or upload a document. Our AI will analyze your situation and provide clear, actionable legal guidance.
          </p>
          <button
            onClick={onStartChat}
            className="bg-gradient-to-r from-primary to-primary-glow text-primary-foreground px-6 py-2.5 md:px-8 md:py-3 rounded-lg font-semibold transition-all duration-300 hover:shadow-lg hover:scale-105 text-sm md:text-base w-full sm:w-auto"
          >
            Start Legal Consultation
          </button>
        </div>
      </div>
    </div>
  );
};