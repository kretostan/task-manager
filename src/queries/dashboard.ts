import { queryOptions } from "@tanstack/react-query";
import { ownerHeader, sessionChanged } from "@/lib/dashboard-session";
import type { DashboardData, DashboardParams, Notice } from "@/types/dashboard";

export const requestTimeoutMs = 15_000;

// Estimate when MongoDB sampled its clock using the midpoint of the request.
// Cache the monotonic deadline so switching tabs never restarts the countdown.
export function timeNotice(
  notice: Notice,
  startedAt: number,
  receivedAt: number,
): Notice {
  const remaining = notice.expiresAtMs - notice.serverNowMs;
  return { ...notice, deadlineMs: (startedAt + receivedAt) / 2 + remaining };
}

export async function fetchDashboard(
  userId: string,
  params: DashboardParams,
  signal: AbortSignal,
): Promise<DashboardData> {
  const search = new URLSearchParams({ status: params.status });
  if (params.before) search.set("before", params.before);
  if (params.after) search.set("after", params.after);
  const startedAt = performance.now();
  const response = await fetch(`/api/tasks?${search}`, {
    headers: { [ownerHeader]: userId },
    signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)]),
  });
  if (!response.ok) throw new DashboardError(response.status);
  if (response.headers.get(ownerHeader) !== userId)
    throw new DashboardError(sessionChanged);
  const receivedAt = performance.now();
  const data: DashboardData = await response.json();
  return {
    ...data,
    notices: data.notices.map((notice) =>
      timeNotice(notice, startedAt, receivedAt),
    ),
  };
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
    // A server-rendered notice has no browser clock reference yet.
    refetchOnMount: (query) =>
      query.state.data?.notices.some(
        (notice) => notice.deadlineMs === undefined,
      )
        ? "always"
        : true,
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
