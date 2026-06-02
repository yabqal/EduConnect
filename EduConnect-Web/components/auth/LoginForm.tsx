"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { isValidEmail, isValidPassword } from "@/lib/validation";
import { toast } from "sonner";

import AuthCard, { AuthLink } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api/auth";
import { getAuthRole, getDashboardPath, setAuthSession } from "@/lib/auth/session";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await login({ email, password });
      if (!result.token) throw new Error(result.message ?? "Login failed.");

      setAuthSession(result.token, {
        id: result.userId ?? "",
        fullName: result.fullName ?? "",
        email: result.email ?? email,
      });

      const role = getAuthRole();
      const nextPath = searchParams.get("next");
      const destination =
        nextPath && nextPath.startsWith("/") ? nextPath : getDashboardPath(role);

      toast.success("Signed in successfully");
      router.replace(destination);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Sign in to EduConnect"
      description="Admin, institution, and instructor access only. Institution verification can be completed after sign-in."
      footer={
        <>
          <AuthLink href="/auth/register/institution">Register institution</AuthLink>
          {" · "}
          <AuthLink href="/auth/register/instructor">Register instructor</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              const v = e.target.value;
              setEmail(v);
              setEmailError(isValidEmail(v) ? null : "Enter a valid email address");
            }}
            required
          />
          {emailError ? <p className="mt-1 text-xs text-red-600">{emailError}</p> : null}
        </div>
        <div className="space-y-2">      
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              const v = e.target.value;
              setPassword(v);
              setPasswordError(isValidPassword(v) ? null : "Password must be at least 8 characters and include a number");
            }}
            required
          />
          {passwordError ? <p className="mt-1 text-xs text-red-600">{passwordError}</p> : null}
          <div className="flex items-center justify-end">
            <AuthLink href="/auth/forgot-password">Forgot password?</AuthLink>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={
          isSubmitting || !!emailError || !!passwordError || !email || !password
        }>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </AuthCard>
  );
}
