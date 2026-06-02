"use client";

import { useState } from "react";
import { toast } from "sonner";

import AuthCard, { AuthLink } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/lib/api/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const message = await forgotPassword(email);
      setSent(true);
      toast.success(message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Forgot password"
      description="Enter your email and we will send reset instructions."
      footer={<AuthLink href="/auth/login">Back to sign in</AuthLink>}
    >
      {sent ? (
        <p className="text-sm text-muted-foreground">
          If an account exists for {email}, check your inbox for reset instructions.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </Button>
          <div className="text-center text-sm">
            <AuthLink href="/auth/reset-password">Have a reset code? Enter it here</AuthLink>
          </div>
        </form>
      )}
    </AuthCard>
  );
}
