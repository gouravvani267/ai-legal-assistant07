import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AuthDialog = ({ open, onOpenChange }: AuthDialogProps) => {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    if (mode !== "forgot" && !password) return;

    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast({ title: "Reset failed", description: error.message, variant: "destructive" });
        } else {
          toast({ title: "Email sent", description: "Check your inbox for the password reset link." });
          setMode("signin");
        }
        setLoading(false);
        return;
      }

      const { error } = mode === "signup"
        ? await signUp(email, password)
        : await signIn(email, password);

      if (error) {
        toast({
          title: "Authentication failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: mode === "signup" ? "Account created" : "Signed in",
          description: mode === "signup"
            ? "Please check your email to verify your account"
            : "Welcome back!",
        });
        onOpenChange(false);
        setEmail("");
        setPassword("");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        toast({ title: "Google sign-in failed", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Signed in", description: "Welcome!" });
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: "Google sign-in failed", description: err?.message ?? "Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "signup" ? "Create Account" : mode === "forgot" ? "Reset Password" : "Sign In"}
          </DialogTitle>
        </DialogHeader>
        {mode !== "forgot" && (
        <div className="space-y-3">
          <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
            Continue with Google
          </Button>
          <div className="text-center text-xs text-muted-foreground">or</div>
        </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>
          {mode !== "forgot" && (
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Loading..." : mode === "signup" ? "Sign Up" : mode === "forgot" ? "Send reset link" : "Sign In"}
          </Button>
          <div className="flex flex-col items-center gap-2">
            {mode === "signin" && (
              <>
                <button type="button" onClick={() => setMode("forgot")} className="text-sm text-blue-600 hover:underline">
                  Forgot password?
                </button>
                <button type="button" onClick={() => setMode("signup")} className="text-sm text-blue-600 hover:underline">
                  Don't have an account? Sign up
                </button>
              </>
            )}
            {mode === "signup" && (
              <button type="button" onClick={() => setMode("signin")} className="text-sm text-blue-600 hover:underline">
                Already have an account? Sign in
              </button>
            )}
            {mode === "forgot" && (
              <button type="button" onClick={() => setMode("signin")} className="text-sm text-blue-600 hover:underline">
                Back to sign in
              </button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
