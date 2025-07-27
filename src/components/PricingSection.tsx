import { Check, Zap, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const plans = [
  {
    name: "Free",
    price: "$0",
    description: "Perfect for trying out our AI legal assistant",
    prompts: "20 prompts",
    features: [
      "20 free legal consultations",
      "Basic document analysis",
      "Indian & Global law coverage",
      "Simple language explanations",
      "Mobile-friendly interface"
    ],
    icon: Sparkles,
    popular: false,
    buttonText: "Get Started Free"
  },
  {
    name: "Pro",
    price: "$10",
    description: "Ideal for individuals with regular legal needs",
    prompts: "100 prompts",
    features: [
      "100 legal consultations",
      "Advanced document analysis",
      "Priority response time",
      "Detailed legal citations",
      "Download consultation history",
      "Email support"
    ],
    icon: Zap,
    popular: true,
    buttonText: "Upgrade to Pro"
  },
  {
    name: "Business",
    price: "$100",
    description: "For businesses and legal professionals",
    prompts: "2000 prompts",
    features: [
      "2000 legal consultations",
      "Bulk document processing",
      "Custom legal templates",
      "API access (coming soon)",
      "Priority support",
      "Team collaboration tools"
    ],
    icon: Crown,
    popular: false,
    buttonText: "Go Business"
  }
];

export const PricingSection = () => {
  return (
    <section className="py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4 bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Choose the plan that fits your legal consultation needs. Start free and upgrade anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <Card key={plan.name} className={`relative transition-all duration-300 hover:shadow-lg ${
              plan.popular ? 'border-primary shadow-lg scale-105' : ''
            }`}>
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground">
                  Most Popular
                </Badge>
              )}
              
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
                  <plan.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <div className="flex items-baseline justify-center space-x-1">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  {plan.price !== "$0" && <span className="text-muted-foreground">/month</span>}
                </div>
                <CardDescription className="mt-2">{plan.description}</CardDescription>
                <div className="mt-2">
                  <Badge variant="outline" className="bg-accent/20 text-accent">
                    {plan.prompts}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pb-6">
                <ul className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-legal-success mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                <Button 
                  className={`w-full ${plan.popular ? 'bg-primary hover:bg-primary/90' : ''}`}
                  variant={plan.popular ? 'default' : 'outline'}
                >
                  {plan.buttonText}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-sm text-muted-foreground mb-4">
            All plans include access to Indian and global law databases
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
            <span>✓ No hidden fees</span>
            <span>✓ Cancel anytime</span>
            <span>✓ 24/7 support</span>
            <span>✓ Secure & confidential</span>
          </div>
        </div>
      </div>
    </section>
  );
};