import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { requestTimeoutMs } from "@/queries/dashboard";

export function useDashboardSession(userId: string) {
  const client = useQueryClient();
  useEffect(() => {
    client.removeQueries({
      queryKey: ["dashboard"],
      predicate: (query) => query.queryKey[1] !== userId,
    });
    const mutations = client.getMutationCache();
    for (const mutation of mutations.findAll({ mutationKey: ["task-write"] })) {
      if (mutation.options.mutationKey?.[1] !== userId)
        mutations.remove(mutation);
    }

    let active: AbortController | undefined;
    async function verify() {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(requestTimeoutMs),
          ]),
        });
        if (!response.ok) return;
        const session = await response.json();
        if (!controller.signal.aborted && session?.user?.id !== userId) {
          client.clear();
          window.location.replace(
            session?.user?.id ? "/dashboard" : "/auth/login",
          );
        }
      } catch {
        // A temporary connection failure does not imply a logout.
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === "nextauth.message") void verify();
    };
    const onVisible = () => {
      if (!document.hidden) void verify();
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) void verify();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("online", verify);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active?.abort();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("online", verify);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [client, userId]);
}
