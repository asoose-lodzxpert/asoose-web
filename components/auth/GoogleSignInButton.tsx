"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { config } from "@/lib/config";

interface GoogleSignInButtonProps {
  /** Changes the button label: "Sign up with Google" vs "Continue with Google". */
  mode: "signin" | "signup";
  /** Receives the Google ID token (a signed JWT) to send to the backend. */
  onCredential: (idToken: string) => void;
}

/**
 * Google's official button, rendered by Google Identity Services.
 *
 * It returns an ID token in the browser, which the backend verifies against
 * its GOOGLE_CLIENT_ID. No client secret is involved, which is why this works
 * on a static site.
 *
 * Renders nothing when NEXT_PUBLIC_GOOGLE_CLIENT_ID is unset.
 */
export function GoogleSignInButton({ mode, onCredential }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);

  // Read the latest handler from a ref so re-renders don't re-initialise Google.
  const onCredentialRef = useRef(onCredential);
  useEffect(() => {
    onCredentialRef.current = onCredential;
  });

  const clientId = config.googleClientId;

  useEffect(() => {
    const container = containerRef.current;
    if (!scriptReady || !clientId || !container) return;

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: ({ credential }) => onCredentialRef.current(credential),
      context: mode === "signup" ? "signup" : "signin",
      ux_mode: "popup",
      cancel_on_tap_outside: true,
    });

    window.google.accounts.id.renderButton(container, {
      type: "standard",
      theme: "outline",
      size: "large",
      shape: "pill",
      text: mode === "signup" ? "signup_with" : "continue_with",
      logo_alignment: "center",
      // Google caps the button at 400px; it can't stretch with CSS.
      width: Math.min(container.offsetWidth, 400),
    });
  }, [scriptReady, clientId, mode]);

  if (!clientId) return null;

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      {/* Fixed height reserves space so the form doesn't jump when the button loads. */}
      <div ref={containerRef} className="flex h-11 w-full justify-center" />
    </>
  );
}
