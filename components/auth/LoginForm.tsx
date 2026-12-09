"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { authApi } from "@/lib/api/auth";
import { toErrorMessage } from "@/lib/api/client";
import { config } from "@/lib/config";
import { useAuthRedirect } from "@/lib/auth/use-auth-redirect";
import { routes } from "@/lib/site";
import { useZodForm } from "@/lib/use-zod-form";
import { loginSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/TextField";
import { AuthHeader } from "./AuthHeader";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { OrDivider } from "./OrDivider";

export function LoginForm() {
  const { completeSignIn, next } = useAuthRedirect();
  const searchParams = useSearchParams();
  // Set by the reset-password page after a successful reset.
  const justReset = searchParams.get("reset") === "1";
  const prefilledEmail = searchParams.get("email") ?? "";
  const [googlePending, startGoogle] = useTransition();

  const form = useZodForm(loginSchema, async (data) => {
    completeSignIn(await authApi.login(data));
  });

  function handleGoogle(idToken: string) {
    form.setFormError(null);
    startGoogle(async () => {
      try {
        completeSignIn(await authApi.googleSignIn(idToken));
      } catch (error) {
        form.setFormError(toErrorMessage(error));
      }
    });
  }

  const busy = form.pending || googlePending;
  const signupHref =
    next === routes.account ? routes.signup : `${routes.signup}?next=${encodeURIComponent(next)}`;

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Welcome back"
        description={
          <>
            New to Asoose?{" "}
            <Link href={signupHref} className="font-semibold text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {config.googleClientId && (
          <>
            <GoogleSignInButton mode="signin" onCredential={handleGoogle} />
            <OrDivider label="or log in with email" />
          </>
        )}

        <form
          noValidate
          onSubmit={form.handleSubmit}
          onChange={form.handleChange}
          className="space-y-5"
        >
          {form.formError ? (
            <Alert tone="error">{form.formError}</Alert>
          ) : (
            justReset && (
              <Alert tone="success">Your password has been changed. Log in with your new one.</Alert>
            )
          )}

          <TextField
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={prefilledEmail}
            error={form.fieldErrors.email}
            required
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            autoFocus={justReset}
            error={form.fieldErrors.password}
            labelAside={
              <Link
                href={routes.forgotPassword}
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                Forgot password?
              </Link>
            }
            required
          />

          <Button type="submit" size="lg" fullWidth loading={busy}>
            Log in
          </Button>
        </form>
      </div>
    </div>
  );
}
