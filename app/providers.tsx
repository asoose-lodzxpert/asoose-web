"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { AuthProvider } from "@/lib/auth/auth-provider";
import { CartProvider } from "@/lib/cart/cart-provider";
import { LocationProvider } from "@/lib/location/location-provider";
import { NavigationHistory } from "@/lib/navigation-history";
import { ToastProvider } from "@/components/ui/Toast";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        // Retry network blips and 5xx, never 4xx (not found, unauthorised…).
        retry: (failureCount, error) =>
          failureCount < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

/** Client-side state shared across every page, ordered by dependency. */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <CartProvider>
              <NavigationHistory />
              {children}
            </CartProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
