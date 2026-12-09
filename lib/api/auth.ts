import { apiRequest } from "./client";

/** User as returned by /auth/login, /auth/register, /auth/social and /auth/me. */
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResult {
  accessToken: string;
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  referralCode?: string;
}

export const authApi = {
  login: (input: LoginInput) =>
    apiRequest<AuthResult>("/auth/login", { method: "POST", body: input }),

  register: (input: RegisterInput) =>
    apiRequest<AuthResult>("/auth/register", { method: "POST", body: input }),

  /** Exchange a Google ID token (from Google Identity Services) for an Asoose session. */
  googleSignIn: (idToken: string, referralCode?: string) =>
    apiRequest<AuthResult>("/auth/social", {
      method: "POST",
      body: { provider: "google", idToken, ...(referralCode && { referralCode }) },
    }),

  me: async (signal?: AbortSignal) =>
    (await apiRequest<{ user: User }>("/auth/me", { auth: true, signal })).user,

  logout: () => apiRequest<unknown>("/auth/logout", { method: "POST", auth: true }),

  verifyEmail: (code: string) =>
    apiRequest<unknown>("/auth/verify-email", { method: "POST", body: { code } }),

  resendVerification: (email: string) =>
    apiRequest<unknown>("/auth/resend-verification", { method: "POST", body: { email } }),

  /** Emails a 6-digit reset code. Succeeds whether or not the account exists. */
  forgotPassword: (email: string) =>
    apiRequest<unknown>("/auth/forgot-password", { method: "POST", body: { email } }),

  /** Sets a new password and revokes every existing session for the account. */
  resetPassword: (code: string, password: string) =>
    apiRequest<unknown>("/auth/reset-password", { method: "POST", body: { code, password } }),
};
