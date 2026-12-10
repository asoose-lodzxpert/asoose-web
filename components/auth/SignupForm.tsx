"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { authApi } from "@/lib/api/auth";
import { toErrorMessage } from "@/lib/api/client";
import { config } from "@/lib/config";
import { useAuthRedirect } from "@/lib/auth/use-auth-redirect";
import { routes } from "@/lib/site";
import { useZodForm } from "@/lib/use-zod-form";
import { signupSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/TextField";
import { AuthHeader } from "./AuthHeader";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { OrDivider } from "./OrDivider";

export function SignupForm() {
  const { completeSignIn, next } = useAuthRedirect();
  const searchParams = useSearchParams();
  const [googlePending, startGoogle] = useTransition();

  // Invite links can carry ?ref=CODE; keep the field open and filled in that case.
  const initialReferral = searchParams.get("ref")?.trim().toUpperCase() ?? "";
  const [showReferral, setShowReferral] = useState(Boolean(initialReferral));
  const [referral, setReferral] = useState(initialReferral);

  const form = useZodForm(signupSchema, async (data) => {
    completeSignIn(await authApi.register(data));
  });

  function handleGoogle(idToken: string) {
    form.setFormError(null);
    const referralCode = referral.trim().toUpperCase();
    startGoogle(async () => {
      try {
        completeSignIn(
          await authApi.googleSignIn(idToken, referralCode.length >= 4 ? referralCode : undefined),
        );
      } catch (error) {
        form.setFormError(toErrorMessage(error));
      }
    });
  }

  const busy = form.pending || googlePending;
  const loginHref =
    next === routes.account ? routes.login : `${routes.login}?next=${encodeURIComponent(next)}`;

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Create your account"
        description={
          <>
            Already have an account?{" "}
            <Link href={loginHref} className="font-semibold text-brand-600 hover:text-brand-700">
              Log in
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {config.googleClientId && (
          <>
            <GoogleSignInButton mode="signup" onCredential={handleGoogle} />
            <OrDivider label="or sign up with email" />
          </>
        )}

        <form
          noValidate
          onSubmit={form.handleSubmit}
          onChange={form.handleChange}
          className="space-y-5"
        >
          {form.formError && <Alert tone="error">{form.formError}</Alert>}

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label="First name"
              name="firstName"
              autoComplete="given-name"
              error={form.fieldErrors.firstName}
              required
            />
            <TextField
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              error={form.fieldErrors.lastName}
              required
            />
          </div>
          <TextField
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={form.fieldErrors.email}
            required
          />
          <TextField
            label="Phone number"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0803 123 4567"
            error={form.fieldErrors.phone}
            required
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="new-password"
            hint="At least 8 characters"
            error={form.fieldErrors.password}
            required
          />

          {showReferral ? (
            <TextField
              label="Referral code (optional)"
              name="referralCode"
              autoComplete="off"
              autoCapitalize="characters"
              value={referral}
              onChange={(event) => setReferral(event.target.value)}
              error={form.fieldErrors.referralCode}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowReferral(true)}
              className="text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Have a referral code?
            </button>
          )}

          <Button type="submit" size="lg" fullWidth loading={busy}>
            Create account
          </Button>

          <p className="text-center text-xs leading-relaxed text-slate-500">
            By creating an account, you agree to our{" "}
            <a href={routes.terms} target="_blank" className="underline underline-offset-2 hover:text-slate-700">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href={routes.privacy} target="_blank" className="underline underline-offset-2 hover:text-slate-700">
              Privacy Policy
            </a>
            .
          </p>
        </form>
      </div>
    </div>
  );
}
