import { queryOptions } from "@tanstack/react-query";
import { ownerHeader, sessionChanged } from "@/lib/dashboard-session";
import type { DashboardData, DashboardParams } from "@/types/dashboard";

export const requestTimeoutMs = 15_000;

export async function fetchDashboard(
  userId: string,
  params: DashboardParams,
  signal: AbortSignal,
): Promise<DashboardData> {
  const search = new URLSearchParams({ status: params.status });
  if (params.before) search.set("before", params.before);
  if (params.after) search.set("after", params.after);
  const response = await fetch(`/api/tasks?${search}`, {
    headers: { [ownerHeader]: userId },
    signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)]),
  });
  if (!response.ok) throw new DashboardError(response.status);
  if (response.headers.get(ownerHeader) !== userId)
    throw new DashboardError(sessionChanged);
  return response.json();
}

export const dashboardKeys = {
  user: (userId: string) => ["dashboard", userId] as const,
  view: (userId: string, params: DashboardParams) =>
    [...dashboardKeys.user(userId), params] as const,
};

export function dashboardOptions(userId: string, params: DashboardParams) {
  return queryOptions({
    queryKey: dashboardKeys.view(userId, params),
    queryFn: ({ signal }) => fetchDashboard(userId, params, signal),
  });
}

export class DashboardError extends Error {
  get invalidSession() {
    return this.status === 401 || this.status === sessionChanged;
  }
  constructor(readonly status: number) {
    super(`Dashboard request failed (${status})`);
  }
}
