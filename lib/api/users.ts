import { apiRequest } from "./client";
import type { User } from "./auth";

/** The signed-in user's own profile, including how they sign in. */
export interface Profile extends User {
  /** "LOCAL" accounts have a password; Google and other providers don't. */
  authProvider: string;
}

export interface ProfileInput {
  firstName: string;
  lastName: string;
  phone: string;
}

export const usersApi = {
  me: (signal?: AbortSignal) => apiRequest<Profile>("/users/me", { auth: true, signal }),

  updateProfile: (input: ProfileInput) =>
    apiRequest<Profile>("/users/me/profile", { method: "PATCH", auth: true, body: input }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<unknown>("/users/me/change-password", {
      method: "POST",
      auth: true,
      body: { currentPassword, newPassword },
    }),
};
