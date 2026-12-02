"use client";

// Unified Client Providers Shell:
// 1. TanStack React Query (Server State & Caching)
// 2. React Context API (UserProvider / Session & RBAC)

import { Suspense, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { UserProvider } from "@/lib/user-context";
import GlobalNavigationLoader from "@/components/global-navigation-loader";

export default function Providers({ children }: { children: ReactNode }) {
  // Stable per-session client instances avoiding SSR cross-request leakage
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 min cache window respects FIRMS / Nominatim limits
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <Suspense fallback={null}>
          <GlobalNavigationLoader />
        </Suspense>
        {children}
      </UserProvider>
    </QueryClientProvider>
  );
}
