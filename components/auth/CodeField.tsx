import { TextField } from "@/components/ui/TextField";

/** Input for the 6-digit codes the backend emails (verification, password reset). */
export function CodeField({
  label = "Verification code",
  error,
  autoFocus,
}: {
  label?: string;
  error?: string;
  autoFocus?: boolean;
}) {
  return (
    <TextField
      label={label}
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      placeholder="••••••"
      className="h-14 text-center text-2xl font-semibold tracking-[0.5em]"
      error={error}
      autoFocus={autoFocus}
      required
    />
  );
}
