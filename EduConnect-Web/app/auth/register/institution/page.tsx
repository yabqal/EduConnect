"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isValidEmail, isValidPassword, isValidName, isValidPhone } from "@/lib/validation";
import { toast } from "sonner";

import AuthCard, { AuthLink } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerInstitution } from "@/lib/api/auth";

export default function RegisterInstitutionPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    institutionName: "",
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
    if (!isValidName(form.institutionName) || !isValidEmail(form.email) || !isValidPassword(form.password) || (form.phoneNumber && !isValidPhone(form.phoneNumber))) {
      toast.error("Please fix validation errors before submitting.");
      return;
    }
    setLoading(true);
    try {
      await registerInstitution({
        institutionName: form.institutionName,
        email: form.email,
        phoneNumber: form.phoneNumber,
        password: form.password,
      });
      toast.success("Registration successful. Verify your email to continue.");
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
        title="Register your institution"
        description="Submit your organization to join EduConnect. Admin verification is required before full access."
        footer={
          <>
            Already registered? <AuthLink href="/auth/login">Sign in</AuthLink>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="institutionName">Organization name</Label>
            <Input
              id="institutionName"
              value={form.institutionName}
              onChange={(e) => {
                const v = e.target.value;
                setForm((p) => ({ ...p, institutionName: v }));
                setErrors((p) => ({ ...p, institutionName: isValidName(v) ? null : "Enter organization name" }));
              }}
              required
            />
            {errors.institutionName ? <p className="mt-1 text-xs text-red-600">{errors.institutionName}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Official email</Label>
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
          <div className="space-y-2">
            <Label htmlFor="phoneNumber">Phone</Label>
            <Input
              id="phoneNumber"
              value={form.phoneNumber}
              onChange={(e) => {
                const v = e.target.value;
                setForm((p) => ({ ...p, phoneNumber: v }));
                setErrors((p) => ({ ...p, phoneNumber: v ? (isValidPhone(v) ? null : "Enter a valid phone") : null }));
              }}
              required
            />
            {errors.phoneNumber ? <p className="mt-1 text-xs text-red-600">{errors.phoneNumber}</p> : null}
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
