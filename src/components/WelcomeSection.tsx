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
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
      <div className="max-w-4xl mx-auto">
        <div className="mb-12">
          <div className="mx-auto mb-6 w-20 h-20 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
            <Scale className="w-10 h-10 text-primary-foreground" />
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Your AI Legal Assistant
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Get instant legal advice in simple language. Ask questions, upload documents, and understand your rights with AI-powered legal expertise.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <div className="text-center">
              <span className="text-2xl font-bold text-primary">20</span>
              <p className="text-sm text-muted-foreground">Free consultations</p>
            </div>
            <div className="w-px h-8 bg-border hidden sm:block"></div>
            <div className="text-center">
              <span className="text-2xl font-bold text-legal-success">24/7</span>
              <p className="text-sm text-muted-foreground">Available anytime</p>
            </div>
            <div className="w-px h-8 bg-border hidden sm:block"></div>
            <div className="text-center">
              <span className="text-2xl font-bold text-legal-warning">100%</span>
              <p className="text-sm text-muted-foreground">Confidential</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {features.map((feature, index) => (
            <Card key={index} className="transition-all duration-300 hover:shadow-lg hover:scale-105">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary-glow/20 flex items-center justify-center">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="bg-gradient-to-r from-primary/10 to-primary-glow/10 rounded-lg p-8 border border-primary/20">
          <h2 className="text-2xl font-bold mb-4">Ready to get legal help?</h2>
          <p className="text-muted-foreground mb-6">
            Start with a simple question or upload a document. Our AI will analyze your situation and provide clear, actionable legal guidance.
          </p>
          <button
            onClick={onStartChat}
            className="bg-gradient-to-r from-primary to-primary-glow text-primary-foreground px-8 py-3 rounded-lg font-semibold transition-all duration-300 hover:shadow-lg hover:scale-105"
          >
            Start Legal Consultation
          </button>
        </div>
      </div>
    </div>
  );
};