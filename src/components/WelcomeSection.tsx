import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Scale, Shield, Zap, Globe } from "lucide-react";

interface WelcomeSectionProps {
  onStartChat: () => void;
}

export const WelcomeSection = ({ onStartChat }: WelcomeSectionProps) => {
  return (
    <section className="py-12 md:py-24 lg:py-32">
      <div className="container px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl lg:text-6xl/none">
              AI Legal Assistant
            </h1>
            <p className="mx-auto max-w-[700px] text-gray-500 md:text-xl dark:text-gray-400">
              Get instant legal guidance and understand complex laws in simple language. 
              Powered by advanced AI to help you navigate legal matters with confidence.
            </p>
          </div>
          <div className="space-x-4">
            <Button onClick={onStartChat} className="px-8">
              Start Chatting
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 py-12 md:grid-cols-3">
          <div className="flex flex-col items-center space-y-2 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Scale className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold">Legal Expertise</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Comprehensive knowledge of laws and regulations across multiple jurisdictions
            </p>
          </div>
          <div className="flex flex-col items-center space-y-2 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold">Instant Answers</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Get immediate responses to your legal questions 24/7
            </p>
          </div>
          <div className="flex flex-col items-center space-y-2 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold">Privacy First</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Your conversations are secure and confidential
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
