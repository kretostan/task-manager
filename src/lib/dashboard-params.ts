import type { TaskFilter } from "@/types/common";
import type { DashboardParams } from "@/types/dashboard";

export type DashboardSearch = Record<string, string | string[] | undefined>;

export function dashboardHref(status: TaskFilter) {
  return status === "in-progress"
    ? "/dashboard"
    : `/dashboard?status=${status}`;
}

export function parseDashboardParams(
  input: DashboardSearch | URLSearchParams,
): { params: DashboardParams } | { redirectTo: string } {
  function read(name: string) {
    if (!(input instanceof URLSearchParams)) return input[name];
    const values = input.getAll(name);
    return values.length > 1 ? values : values[0];
  }
  const status = read("status") ?? "in-progress";
  if (status !== "in-progress" && status !== "completed" && status !== "all") {
    return { redirectTo: "/dashboard" };
  }
  const after = read("after");
  const before = read("before");
  const cursor = after ?? before;
  if (cursor === undefined) return { params: { status } };
  const pattern =
    status === "completed" ? /^\d{1,15}-[a-f\d]{24}$/i : /^[a-f\d]{24}$/i;
  if (
    (after !== undefined && before !== undefined) ||
    typeof cursor !== "string" ||
    !pattern.test(cursor)
  ) {
    return { redirectTo: dashboardHref(status) };
  }
  return {
    params:
      before !== undefined
        ? { status, before: cursor }
        : { status, after: cursor },
  };
}
