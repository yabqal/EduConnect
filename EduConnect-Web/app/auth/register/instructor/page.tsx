"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isValidEmail, isValidPassword, isValidName, isValidPhone } from "@/lib/validation";
import { toast } from "sonner";

import AuthCard, { AuthLink } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerInstructor } from "@/lib/api/auth";

export default function RegisterInstructorPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [k: string]: string | null }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    // final validation
    if (!isValidName(form.fullName) || !isValidEmail(form.email) || !isValidPassword(form.password) || (form.phoneNumber && !isValidPhone(form.phoneNumber))) {
      toast.error("Please fix validation errors before submitting.");
      return;
    }
    setLoading(true);
    try {
      await registerInstructor({
        fullName: form.fullName,
        email: form.email,
        phoneNumber: form.phoneNumber || undefined,
        password: form.password,
      });
      toast.success("Registration successful. Verify your email.");
      router.push(`/auth/verify-email?email=${encodeURIComponent(form.email)}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <AuthCard
        title="Register as instructor"
        description="Create your account to start teaching on EduConnect."
        footer={
          <>
            Already registered? <AuthLink href="/auth/login">Sign in</AuthLink>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              value={form.fullName}
              onChange={(e) => {
                const v = e.target.value;
                setForm((p) => ({ ...p, fullName: v }));
                setErrors((p) => ({ ...p, fullName: isValidName(v) ? null : "Enter your full name" }));
              }}
              required
            />
            {errors.fullName ? <p className="mt-1 text-xs text-red-600">{errors.fullName}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => {
                const v = e.target.value;
                setForm((p) => ({ ...p, email: v }));
                setErrors((p) => ({ ...p, email: isValidEmail(v) ? null : "Enter a valid email" }));
              }}
              required
            />
            {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((p) => ({ ...p, password: v }));
                  setErrors((p) => ({ ...p, password: isValidPassword(v) ? null : "Password must be 8+ chars and include a number, uppercase, & lowercase letter" }));
                }}
                required
              />
              {errors.password ? <p className="mt-1 text-xs text-red-600">{errors.password}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((p) => ({ ...p, confirmPassword: v }));
                  setErrors((p) => ({ ...p, confirmPassword: form.password === v ? null : "Passwords do not match" }));
                }}
                required
              />
              {errors.confirmPassword ? <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p> : null}
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Submitting..." : "Create account"}
          </Button>
        </form>
      </AuthCard>
    </div>
  );
}
