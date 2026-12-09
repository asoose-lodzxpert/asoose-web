"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api/auth";
import { toErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-provider";
import { routes } from "@/lib/site";
import { useZodForm } from "@/lib/use-zod-form";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PageSpinner } from "@/components/ui/Spinner";
import { PasswordField } from "@/components/ui/TextField";
import { AuthHeader } from "./AuthHeader";
import { CodeField } from "./CodeField";
import { ResendCode } from "./ResendCode";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, signOut } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);

  // The email only drives the copy and "Resend code"; the backend matches on the code.
  const parsedEmail = forgotPasswordSchema.safeParse({ email: searchParams.get("email") ?? "" });
  const email = parsedEmail.success ? parsedEmail.data.email : null;

  useEffect(() => {
    if (!email) router.replace(routes.forgotPassword);
  }, [email, router]);

  const form = useZodForm(resetPasswordSchema, async ({ code, password }) => {
    await authApi.resetPassword(code, password);
    // The backend revokes every session on reset, so any session in this browser is now dead.
    if (status !== "unauthenticated") await signOut();
    router.replace(`${routes.login}?reset=1&email=${encodeURIComponent(email ?? "")}`);
  });

  async function handleResend() {
    if (!email) return false;
    form.setFormError(null);
    setNotice(null);
    try {
      await authApi.forgotPassword(email);
      setNotice(`We've sent a new code to ${email}.`);
      return true;
    } catch (error) {
      form.setFormError(toErrorMessage(error));
      return false;
    }
  }

  if (!email) return <PageSpinner />;

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Reset your password"
        description={
          <>
            If an account exists for <span className="font-semibold text-ink">{email}</span>,
            we&apos;ve emailed it a 6-digit code. The code expires in 15 minutes.
          </>
        }
      />

      <form
        noValidate
        onSubmit={form.handleSubmit}
        onChange={form.handleChange}
        className="space-y-5"
      >
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}

        {/* Lets password managers save the new password against the right account. */}
        <input type="hidden" name="username" autoComplete="username" value={email} readOnly />

        <CodeField label="Reset code" error={form.fieldErrors.code} autoFocus />
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          error={form.fieldErrors.password}
          required
        />
        <PasswordField
          label="Confirm new password"
          name="confirmPassword"
          autoComplete="new-password"
          error={form.fieldErrors.confirmPassword}
          required
        />

        <Button type="submit" size="lg" fullWidth loading={form.pending}>
          Reset password
        </Button>
      </form>

      <div className="flex flex-col items-center gap-3 text-sm text-slate-600">
        <ResendCode onResend={handleResend} />
        <Link
          href={`${routes.forgotPassword}?email=${encodeURIComponent(email)}`}
          className="font-medium text-slate-600 hover:text-ink"
        >
          Use a different email
        </Link>
      </div>
    </div>
  );
}
