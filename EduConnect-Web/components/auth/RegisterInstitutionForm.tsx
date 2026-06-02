"use client";

import { useState } from "react";

import { registerInstitution } from "../../lib/api/auth";

const inputClassName =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-100";

type FormState = {
  institutionName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
};

const initialFormState: FormState = {
  institutionName: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterInstitutionForm() {
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (formState.password !== formState.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await registerInstitution({
        institutionName: formState.institutionName,
        email: formState.email,
        phoneNumber: formState.phoneNumber,
        password: formState.password,
      });

      setSuccess(`Institution ${result.fullName} registered. You can now sign in.`);
      setFormState(initialFormState);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Registration failed.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDisabled =
    !formState.institutionName ||
    !formState.email ||
    !formState.phoneNumber ||
    !formState.password ||
    !formState.confirmPassword ||
    isSubmitting;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="institutionName" className="text-sm font-semibold text-slate-900">
          Institution name
        </label>
        <input
          id="institutionName"
          name="institutionName"
          value={formState.institutionName}
          onChange={handleChange}
          className={inputClassName}
          placeholder="University of Example"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-semibold text-slate-900">
            Official email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={formState.email}
            onChange={handleChange}
            className={inputClassName}
            placeholder="admin@institution.edu"
            required
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="phoneNumber" className="text-sm font-semibold text-slate-900">
            Phone number
          </label>
          <input
            id="phoneNumber"
            name="phoneNumber"
            value={formState.phoneNumber}
            onChange={handleChange}
            className={inputClassName}
            placeholder="+251 900 000 000"
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-semibold text-slate-900">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={formState.password}
            onChange={handleChange}
            className={inputClassName}
            placeholder="Create a password"
            required
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="confirmPassword" className="text-sm font-semibold text-slate-900">
            Confirm password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={formState.confirmPassword}
            onChange={handleChange}
            className={inputClassName}
            placeholder="Repeat password"
            required
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {success}
        </div>
      ) : null}

      <button type="submit" className="cta-primary w-full" disabled={isDisabled}>
        {isSubmitting ? "Submitting..." : "Submit registration"}
      </button>
    </form>
  );
}
