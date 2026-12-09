import { z } from "zod";

/*
 * Client-side rules mirror the backend schemas in
 * asoose-backend/src/core/auth/auth.schema.ts so users see problems before a
 * round trip. The backend stays the source of truth.
 */

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(50, `${label} must be 50 characters or fewer`);

/**
 * Accept local Nigerian formats (0803…, 803…) and convert them to E.164,
 * which is what the backend's `^\+?[1-9]\d{1,14}$` pattern expects.
 */
export function normalizePhone(input: string): string {
  const compact = input.replace(/[\s()-]/g, "");
  if (/^0\d{10}$/.test(compact)) return `+234${compact.slice(1)}`;
  if (/^[789]\d{9}$/.test(compact)) return `+234${compact}`;
  return compact;
}

const phone = z
  .string()
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\+?[1-9]\d{1,14}$/, "Enter a valid phone number, e.g. 0803 123 4567"));

const referralCode = z
  .string()
  .trim()
  .toUpperCase()
  .transform((value) => value || undefined)
  .pipe(
    z
      .string()
      .min(4, "Referral codes are 4–20 characters")
      .max(20, "Referral codes are 4–20 characters")
      .optional(),
  );

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use 128 characters or fewer");

const emailCode = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code from your email");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.object({
  firstName: name("First name"),
  lastName: name("Last name"),
  email,
  phone,
  password: newPassword,
  referralCode: referralCode.optional(),
});

export const verifyEmailSchema = z.object({
  code: emailCode,
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    code: emailCode,
    password: newPassword,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  firstName: name("First name"),
  lastName: name("Last name"),
  phone,
});

/** The backend's change-password route is stricter than signup: mixed case and a digit. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: newPassword.regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Use upper and lower case letters and at least one number",
    ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "The passwords don't match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Choose a password different from your current one",
    path: ["newPassword"],
  });
