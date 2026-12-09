"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authApi } from "@/lib/api/auth";
import { routes } from "@/lib/site";
import { useZodForm } from "@/lib/use-zod-form";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthHeader } from "./AuthHeader";

export function ForgotPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const form = useZodForm(forgotPasswordSchema, async ({ email }) => {
    await authApi.forgotPassword(email);
    router.push(`${routes.resetPassword}?email=${encodeURIComponent(email)}`);
  });

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Forgot your password?"
        description="Enter the email you signed up with and we'll send you a code to reset it."
      />

      <form
        noValidate
        onSubmit={form.handleSubmit}
        onChange={form.handleChange}
        className="space-y-5"
      >
        {form.formError && <Alert tone="error">{form.formError}</Alert>}

        <TextField
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={searchParams.get("email") ?? ""}
          error={form.fieldErrors.email}
          autoFocus
          required
        />

        <Button type="submit" size="lg" fullWidth loading={form.pending}>
          Send reset code
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Remembered it?{" "}
        <Link href={routes.login} className="font-semibold text-brand-600 hover:text-brand-700">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
