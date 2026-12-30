"use client";

import { useMutationState } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DashboardContext,
  type DashboardView,
  useDashboard,
} from "@/hooks/useDashboard";
import { useDashboardSession } from "@/hooks/useDashboardSession";
import { parseDashboardParams } from "@/lib/dashboard-params";
import { writeKey } from "@/queries/task-write";
import Stats from "./Stats";
import Tasks from "./Tasks";
import UndoNotices from "./UndoNotices";

function DashboardFeedback({ userId }: { userId: string }) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(0);
  const failures = useMutationState({
    filters: {
      mutationKey: writeKey(userId),
      status: "error",
      predicate: ({ state }) =>
        (state.variables as { action: string }).action === "delete",
    },
    select: ({ mutationId }) => mutationId,
  });
  const latest = Math.max(0, ...failures);
  const failedDelete = latest > dismissed;
  const {
    data: fallback,
    isError,
    isPending,
    refetch,
  } = useDashboard((d) => d.page.fallbackHref);
  useEffect(() => {
    if (fallback) router.replace(fallback);
  }, [router, fallback]);
  if (isPending) return <p role="status">Loading tasks…</p>;
  if (!isError && !failedDelete) return null;
  return (
    <div role="alert">
      {failedDelete && (
        <p>
          Could not confirm deletion. Check your connection and refresh the
          list.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setDismissed(latest);
              void refetch();
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {isError && (
        <p>
          Could not refresh tasks.{" "}
          <button className="underline" type="button" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
    </div>
  );
}

export default function DashboardContent(view: DashboardView) {
  useDashboardSession(view.userId);
  const search = useSearchParams();
  const result = parseDashboardParams(search);
  const params = "params" in result ? result.params : view.params;
  return (
    <DashboardContext value={{ userId: view.userId, params }}>
      <DashboardFeedback userId={view.userId} />
      <UndoNotices />
      <div className="flex min-h-screen w-full max-w-[1200px] flex-col gap-9 md:w-[calc(100%-3rem)]">
        <Stats />
        <Tasks />
      </div>
    </DashboardContext>
  );
}
