"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { usersApi } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-provider";
import { routes } from "@/lib/site";
import { useZodForm } from "@/lib/use-zod-form";
import { changePasswordSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/ChoiceCard";
import { PasswordField } from "@/components/ui/TextField";

/** Only for accounts with a password; Google sign-ins don't have one. */
export function ChangePassword({ email }: { email: string }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const form = useZodForm(changePasswordSchema, async (data) => {
    await usersApi.changePassword(data.currentPassword, data.newPassword);
    // The backend signs out every session after a password change.
    await signOut();
    router.replace(`${routes.login}?reset=1&email=${encodeURIComponent(email)}`);
  });

  return (
    <Section title="Password">
      {open ? (
        <form onSubmit={form.handleSubmit} onChange={form.handleChange} noValidate className="space-y-4">
          <PasswordField
            label="Current password"
            name="currentPassword"
            autoComplete="current-password"
            error={form.fieldErrors.currentPassword}
            required
          />
          <PasswordField
            label="New password"
            name="newPassword"
            autoComplete="new-password"
            hint="At least 8 characters, with upper and lower case letters and a number"
            error={form.fieldErrors.newPassword}
            required
          />
          <PasswordField
            label="Confirm new password"
            name="confirmPassword"
            autoComplete="new-password"
            error={form.fieldErrors.confirmPassword}
            required
          />
          {form.formError && <Alert tone="error">{form.formError}</Alert>}
          <p className="text-sm text-slate-500">You&apos;ll be signed out everywhere and asked to log in again.</p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={form.pending}>
              Cancel
            </Button>
            <Button type="submit" loading={form.pending}>
              Change password
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <KeyRound className="size-4 text-slate-400" aria-hidden />
            Use a strong password you don&apos;t use anywhere else.
          </p>
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            Change password
          </Button>
        </div>
      )}
    </Section>
  );
}
