import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LoginPage() {
  // LoginForm reads ?next=, and search params need a Suspense boundary in a static export.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
