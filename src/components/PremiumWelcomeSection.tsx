import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessageSquare, Zap, Shield, Sparkles, Brain, Scale } from "lucide-react";

interface PremiumWelcomeSectionProps {
  onStartChat: (prompt?: string) => void;
}

export const PremiumWelcomeSection = ({ onStartChat }: PremiumWelcomeSectionProps) => {
  return (
    <div className="min-h-screen bg-gradient-mesh relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-pulse-glow"></div>
        <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-primary-light/5 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '1s' }}></div>
      </div>

      <section className="relative py-16 md:py-24 lg:py-32">
        <div className="container px-4 md:px-6 mx-auto">
          <div className="flex flex-col items-center space-y-8 text-center animate-fade-in">
            
            {/* Premium badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-primary text-white text-sm font-medium shadow-glow animate-scale-in">
              <Sparkles className="h-4 w-4" />
              AI-Powered Legal Intelligence
            </div>

            {/* Hero content */}
            <div className="space-y-6 max-w-4xl">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
                Your AI Legal Assistant
              </h1>
              <p className="mx-auto max-w-3xl text-lg md:text-xl text-muted-foreground leading-relaxed">
                Experience the future of legal guidance. Get instant, intelligent answers to complex legal questions with unprecedented accuracy and clarity.
              </p>
            </div>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row gap-4 animate-slide-up">
              <Button 
                onClick={() => onStartChat()} 
                size="lg"
                className="btn-premium px-8 py-4 text-lg font-semibold group"
              >
                <MessageSquare className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                Start Conversation
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="px-8 py-4 text-lg font-semibold glass border-primary/20 hover:bg-primary/5"
              >
                <Scale className="mr-2 h-5 w-5" />
                Learn More
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex items-center gap-6 text-sm text-muted-foreground mt-8">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Always Available
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Confidential & Secure
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Instant Responses
              </div>
            </div>
          </div>
          
          {/* Feature cards */}
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 py-16 md:grid-cols-3 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            
            <div className="card-premium group p-8 text-center hover:scale-105 transition-all duration-300">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary text-white mx-auto mb-6 group-hover:shadow-glow transition-all">
                <Brain className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold mb-3">Advanced AI Intelligence</h3>
              <p className="text-muted-foreground leading-relaxed">
                Powered by cutting-edge AI models trained on comprehensive legal databases for accurate, contextual responses.
              </p>
            </div>

            <div className="card-premium group p-8 text-center hover:scale-105 transition-all duration-300">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-secondary text-white mx-auto mb-6 group-hover:shadow-glow transition-all">
                <Zap className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold mb-3">Lightning Fast</h3>
              <p className="text-muted-foreground leading-relaxed">
                Get immediate responses to complex legal questions. No waiting, no delays - just instant, intelligent guidance.
              </p>
            </div>

            <div className="card-premium group p-8 text-center hover:scale-105 transition-all duration-300">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary text-white mx-auto mb-6 group-hover:shadow-glow transition-all">
                <Shield className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold mb-3">Enterprise Security</h3>
              <p className="text-muted-foreground leading-relaxed">
                Your conversations are protected with bank-level encryption. Complete privacy and confidentiality guaranteed.
              </p>
            </div>
          </div>

          {/* Example prompts */}
          <div className="max-w-4xl mx-auto animate-fade-in" style={{ animationDelay: '0.6s' }}>
            <h2 className="text-2xl font-bold text-center mb-8">Ask me anything about law</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                "What are my rights as a tenant?",
                "How do I file for a trademark?",
                "Explain contract breach remedies",
                "What is intellectual property law?"
              ].map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => onStartChat(prompt)}
                  className="text-left p-4 rounded-lg bg-muted/50 hover:bg-muted border border-border/50 hover:border-primary/30 transition-all duration-200 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                      {prompt}
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};