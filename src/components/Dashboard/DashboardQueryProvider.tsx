"use client";

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { DashboardError } from "@/queries/dashboard";

function createClient() {
  function onError(error: Error) {
    if (error instanceof DashboardError && error.invalidSession) {
      client.clear();
      window.location.replace(
        error.status === 401 ? "/auth/login" : "/dashboard",
      );
    }
  }

  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) =>
          count < 1 &&
          (!(error instanceof DashboardError) || error.status >= 500),
      },
      mutations: { retry: false },
    },
  });
  return client;
}

export default function DashboardQueryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [client] = useState(createClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
