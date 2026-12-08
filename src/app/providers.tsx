"use client";

import { useState, type ReactNode } from "react";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AccessProvider } from "@/features/access/AccessProvider";
import { ToastProvider, useToastStore } from "@/components/Toast";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
        // Failed writes roll back optimistically; this makes the rollback visible.
        mutationCache: new MutationCache({
          onError: (error) =>
            useToastStore.getState().push(error instanceof Error ? error.message : "Something went wrong"),
        }),
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <AccessProvider>
        <ToastProvider>{children}</ToastProvider>
      </AccessProvider>
    </QueryClientProvider>
  );
}
