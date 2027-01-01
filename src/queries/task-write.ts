import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import type { CreateTaskDto } from "@/dto/task";
import { ownerHeader } from "@/lib/dashboard-session";
import type { TaskView } from "@/types/common";
import type { DashboardData, Notice } from "@/types/dashboard";
import {
  DashboardError,
  dashboardKeys,
  requestTimeoutMs,
  timeNotice,
} from "./dashboard";

export const writeKey = (userId: string) => ["task-write", userId] as const;
export const taskKey = (userId: string, id?: string) =>
  [...writeKey(userId), id ?? "create"] as const;

export function withoutTask(data: DashboardData, id: string): DashboardData {
  const task = data.tasks.find((t) => t._id === id);
  if (!task) return data;
  const total = data.stats.total - 1;
  const completed = data.stats.completed - Number(task.status === "completed");
  return {
    ...data,
    tasks: data.tasks.filter((t) => t._id !== id),
    stats: {
      total,
      completed,
      inProgress: total - completed,
      rate: total ? Math.round((completed / total) * 100) : 0,
    },
  };
}

export function visibleDashboard(data: DashboardData, pending: string[]) {
  return pending.reduce(withoutTask, data);
}

export function taskWriteOptions(
  client: QueryClient,
  userId: string,
  id?: string,
) {
  const queryKey = dashboardKeys.user(userId);
  return mutationOptions({
    mutationKey: taskKey(userId, id),
    networkMode: "always",
    retry: false,
    mutationFn: (write: TaskWrite) => writeTask(userId, write),
    onSuccess: async (notice, write) => {
      // An inactive tab may still be fetching a pre-write snapshot.
      await client.cancelQueries({ queryKey });
      // Only confirmed changes enter the cache. A failed operation never
      // restores an older snapshot over another task's successful write.
      if (write.action === "delete") {
        client.setQueriesData<DashboardData>({ queryKey }, (data) => {
          if (!data) return;
          const next = withoutTask(data, write.id);
          if (!notice) return next;
          return {
            ...next,
            notices: [notice, ...next.notices.filter((n) => n.id !== write.id)],
          };
        });
        // The atomic DELETE already confirmed Undo. Its ten-second window
        // must not be blocked by a slow refresh of the current list.
        void client.invalidateQueries({ queryKey });
        return;
      }
      if (write.action === "restore" || write.action === "reopen") {
        client.setQueriesData<DashboardData>(
          { queryKey },
          (data) =>
            data && {
              ...data,
              notices: data.notices.filter((n) => n.id !== write.id),
            },
        );
      }
      return client.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      if (error instanceof DashboardError && error.invalidSession) return;
      // Do not block rollback on the recovery request.
      void client.invalidateQueries({ queryKey });
    },
  });
}

export type TaskWrite =
  | { action: "create"; body: CreateTaskDto }
  | { action: "edit"; id: string; body: Partial<CreateTaskDto> }
  | { action: "delete"; id: string; status: TaskView["status"] }
  | { action: "complete" | "reopen" | "restore"; id: string };

async function writeTask(
  userId: string,
  write: TaskWrite,
): Promise<Notice | undefined> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("Offline");
  }
  const url = "id" in write ? `/api/tasks/${write.id}` : "/api/tasks";
  const suffix = {
    create: "",
    edit: "",
    delete: "",
    complete: "/complete",
    reopen: "/complete",
    restore: "/restore",
  }[write.action];
  const method = {
    create: "POST",
    edit: "PATCH",
    delete: "DELETE",
    complete: "POST",
    reopen: "DELETE",
    restore: "POST",
  }[write.action];
  const startedAt = performance.now();
  const response = await fetch(url + suffix, {
    method,
    signal: AbortSignal.timeout(requestTimeoutMs),
    headers: {
      [ownerHeader]: userId,
      ...("body" in write && { "Content-Type": "application/json" }),
    },
    body: "body" in write ? JSON.stringify(write.body) : undefined,
  });
  if (!response.ok) throw new DashboardError(response.status);
  if (write.action === "delete") {
    const receivedAt = performance.now();
    const { notice } = await response.json();
    return timeNotice(notice, startedAt, receivedAt);
  }
}
