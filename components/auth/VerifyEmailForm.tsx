"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api/auth";
import { toErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-provider";
import { routes } from "@/lib/site";
import { useZodForm } from "@/lib/use-zod-form";
import { safeRedirectPath } from "@/lib/utils";
import { verifyEmailSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { AuthHeader } from "./AuthHeader";
import { CodeField } from "./CodeField";
import { ResendCode } from "./ResendCode";

/** Rendered inside <RequireAuth>, so a user is always present. */
export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();
  const next = safeRedirectPath(searchParams.get("next"), routes.account);
  const [notice, setNotice] = useState<string | null>(null);

  const email = user?.email ?? "";
  const alreadyVerified = user?.emailVerified ?? false;

  useEffect(() => {
    if (alreadyVerified) router.replace(next);
  }, [alreadyVerified, next, router]);

  const form = useZodForm(verifyEmailSchema, async ({ code }) => {
    await authApi.verifyEmail(code);
    // The refreshed user has emailVerified: true, which triggers the redirect above.
    await refreshUser();
  });

  async function handleResend() {
    form.setFormError(null);
    setNotice(null);
    try {
      await authApi.resendVerification(email);
      setNotice(`We've sent a new code to ${email}.`);
      return true;
    } catch (error) {
      form.setFormError(toErrorMessage(error));
      return false;
    }
  }

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Check your email"
        description={
          <>
            We sent a 6-digit code to <span className="font-semibold text-ink">{email}</span>.
            Enter it below to verify your account.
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

        <CodeField error={form.fieldErrors.code} autoFocus />

        <Button type="submit" size="lg" fullWidth loading={form.pending}>
          Verify email
        </Button>
      </form>

      <div className="flex flex-col items-center gap-3">
        <ResendCode onResend={handleResend} />
        <ButtonLink href={next} variant="ghost" size="sm">
          I&apos;ll do this later
        </ButtonLink>
      </div>
    </div>
  );
}
