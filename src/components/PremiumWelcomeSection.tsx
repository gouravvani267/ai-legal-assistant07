import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessageSquare, Zap, Shield, Brain, Scale, BookOpen } from "lucide-react";

interface PremiumWelcomeSectionProps {
  onStartChat: (prompt?: string) => void;
}

export const PremiumWelcomeSection = ({ onStartChat }: PremiumWelcomeSectionProps) => {
  const prompts = [
    "What are my rights as a tenant?",
    "How do I file for a trademark?",
    "Explain contract breach remedies",
    "What is intellectual property law?",
  ];

  return (
    <div className="min-h-screen w-full bg-[#fdfdff] relative overflow-hidden">
      {/* Decorative blurred background blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-indigo-100/40 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] -right-[5%] w-[30%] h-[30%] bg-purple-100/40 rounded-full blur-[120px]" />
      </div>

      <section className="relative z-10 py-16 md:py-24">
        <div className="container px-4 md:px-6 mx-auto max-w-6xl flex flex-col items-center">
          {/* Badge */}
          <div className="mb-8 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-indigo-100 shadow-sm animate-scale-in">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500">
              <Zap className="h-3 w-3 text-white" />
            </span>
            <span className="text-xs font-semibold tracking-wide text-indigo-900 uppercase">
              AI-Powered Legal Intelligence
            </span>
          </div>

          {/* Hero */}
          <div className="text-center max-w-4xl mb-12 animate-fade-in">
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-6 leading-[1.05]">
              Your AI{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                Legal Assistant
              </span>
            </h1>
            <p className="text-lg md:text-xl text-slate-500 leading-relaxed max-w-2xl mx-auto">
              Experience the future of legal guidance. Get instant, intelligent answers to complex legal questions with unprecedented accuracy and clarity.
            </p>
          </div>

          {/* CTAs + Trust */}
          <div className="flex flex-col items-center gap-6 mb-20 animate-fade-in" style={{ animationDelay: "0.15s" }}>
            <div className="flex flex-wrap justify-center gap-4">
              <Button
                onClick={() => onStartChat()}
                size="lg"
                className="px-8 py-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-lg shadow-indigo-200/70 transition-all hover:-translate-y-0.5"
              >
                <MessageSquare className="mr-2 h-5 w-5" />
                Start Conversation
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="px-8 py-6 bg-white border border-slate-200 hover:border-indigo-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-2xl"
              >
                <Scale className="mr-2 h-5 w-5 text-slate-400" />
                Learn More
              </Button>
            </div>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Always Available
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-slate-400" />
                Confidential &amp; Secure
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-slate-400" />
                Instant Responses
              </div>
            </div>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full mb-24 animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <div className="group p-8 rounded-3xl bg-white/60 backdrop-blur-xl border border-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-indigo-100/70 transition-all hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                <Brain className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Advanced AI Intelligence</h3>
              <p className="text-slate-500 leading-relaxed">
                Powered by cutting-edge AI models trained on comprehensive legal databases for accurate, contextual responses.
              </p>
            </div>
            <div className="group p-8 rounded-3xl bg-white/60 backdrop-blur-xl border border-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-purple-100/70 transition-all hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 flex items-center justify-center mb-6 text-purple-600 transition-colors group-hover:bg-purple-600 group-hover:text-white">
                <Zap className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Lightning Fast</h3>
              <p className="text-slate-500 leading-relaxed">
                Get immediate responses to complex legal questions. No waiting, no delays — just instant, intelligent guidance.
              </p>
            </div>
            <div className="group p-8 rounded-3xl bg-white/60 backdrop-blur-xl border border-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-slate-200/80 transition-all hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center mb-6 text-slate-600 transition-colors group-hover:bg-slate-900 group-hover:text-white">
                <Shield className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Enterprise Security</h3>
              <p className="text-slate-500 leading-relaxed">
                Your conversations are protected with bank-level encryption. Complete privacy and confidentiality guaranteed.
              </p>
            </div>
          </div>

          {/* Prompts */}
          <div className="w-full max-w-4xl animate-fade-in" style={{ animationDelay: "0.45s" }}>
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center justify-center gap-2">
                <BookOpen className="h-6 w-6 text-indigo-500" />
                Ask me anything about law
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {prompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => onStartChat(prompt)}
                  className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-2xl text-left hover:border-indigo-400 hover:shadow-md transition-all group"
                >
                  <span className="text-slate-700 font-medium">{prompt}</span>
                  <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};