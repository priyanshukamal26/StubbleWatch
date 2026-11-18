"use client";

// Unified Client Providers Shell:
// 1. TanStack React Query (Server State & Caching)
// 2. Redux Toolkit Store (Shared Incident Workflow Queue)
// 3. React Context API (UserProvider / Session & RBAC)

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider as ReduxProvider } from "react-redux";
import { makeStore, type AppStore } from "@/lib/store";
import { UserProvider } from "@/lib/user-context";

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

  const [store] = useState<AppStore>(() => makeStore());

  return (
    <QueryClientProvider client={queryClient}>
      <ReduxProvider store={store}>
        <UserProvider>{children}</UserProvider>
      </ReduxProvider>
    </QueryClientProvider>
  );
}
