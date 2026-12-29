"use client";

import {
  keepPreviousData,
  useMutationState,
  useQuery,
} from "@tanstack/react-query";
import { createContext, use } from "react";
import { dashboardOptions } from "@/queries/dashboard";
import {
  type TaskWrite,
  visibleDashboard,
  writeKey,
} from "@/queries/task-write";
import type { TaskStats } from "@/types/common";
import type { DashboardData, DashboardParams } from "@/types/dashboard";

export type DashboardView = { userId: string; params: DashboardParams };
export const DashboardContext = createContext<DashboardView | null>(null);

export function useDashboardView() {
  const view = use(DashboardContext);
  if (!view) throw new Error("Missing dashboard view");
  return view;
}

export function useDashboard<T>(
  select: (data: DashboardData) => T,
  sharedAcrossFilters = false,
) {
  const { userId, params } = useDashboardView();
  return useQuery({
    ...dashboardOptions(userId, params),
    placeholderData: sharedAcrossFilters ? keepPreviousData : undefined,
    select,
  });
}

// Project pending deletions onto the latest server result, including new
// hydration payloads on back/forward navigation. Never subtract an absent id.
export function useVisibleDashboard<T>(
  select: (data: DashboardData) => T,
  field?: keyof TaskStats,
) {
  const { userId } = useDashboardView();
  const ids = useMutationState({
    filters: {
      mutationKey: writeKey(userId),
      status: "pending",
      predicate: ({ state }) => {
        const write = state.variables as TaskWrite;
        if (write.action !== "delete") return false;
        if (field === "completed") return write.status === "completed";
        if (field === "inProgress") return write.status === "in-progress";
        return true;
      },
    },
    select: ({ state }) => (state.variables as { id: string }).id,
  });
  return useDashboard(
    (data) => select(visibleDashboard(data, ids)),
    field !== undefined,
  );
}
