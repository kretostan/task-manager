import {
  dehydrate,
  hydrate,
  MutationObserver,
  onlineManager,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import type { DashboardData } from "@/types/dashboard";
import { dashboardKeys, fetchDashboard } from "./dashboard";
import {
  taskKey,
  taskWriteOptions,
  visibleDashboard,
  withoutTask,
  writeKey,
} from "./task-write";

function dashboard(size = 10, total = size, completed = 4): DashboardData {
  return {
    tasks: Array.from({ length: size }, (_, i) => ({
      _id: String(i),
      title: "Test",
      description: "Test",
      priority: "Low",
      dueDate: "2026-12-10",
      status: i < completed ? "completed" : "in-progress",
    })),
    stats: {
      total,
      completed,
      inProgress: total - completed,
      rate: Math.round((completed / total) * 100),
    },
    notices: [],
    page: { newerHref: null, olderHref: null, fallbackHref: null },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("updates both statuses, preserves the snapshot and ignores a repeated removal", () => {
  const data = dashboard();
  const next = withoutTask(data, "9");
  expect(next.stats).toEqual({
    total: 9,
    completed: 4,
    inProgress: 5,
    rate: 44,
  });
  expect(withoutTask(data, "0").stats).toEqual({
    total: 9,
    completed: 3,
    inProgress: 6,
    rate: 33,
  });
  expect(withoutTask(next, "9")).toBe(next);
  expect(data).toEqual(dashboard());
});
it("handles an empty list and distinguishes page size from total", () => {
  expect(withoutTask(dashboard(1, 1, 1), "0").stats).toEqual({
    total: 0,
    completed: 0,
    inProgress: 0,
    rate: 0,
  });
  const data = withoutTask(dashboard(18, 150), "1");
  expect(data.tasks).toHaveLength(17);
  expect(data.stats.total).toBe(149);
});

const params = { status: "all" } as const;
const queryKey = dashboardKeys.view("u", params);
function deleted(id: string, occurredAtMs = Date.now()) {
  return Response.json({
    notice: {
      id,
      title: "Test",
      kind: "deleted",
      occurredAtMs,
      serverNowMs: occurredAtMs,
      expiresAtMs: occurredAtMs + 10000,
    },
  });
}
const deletion = (id: string) =>
  ({ action: "delete", id, status: "in-progress" }) as const;

it("rejects a response for a different account before caching it", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json(dashboard(), {
        headers: { "X-Dashboard-Owner": "other" },
      }),
    ),
  );
  const client = new QueryClient();
  await expect(
    client.fetchQuery({
      queryKey,
      queryFn: ({ signal }) => fetchDashboard("u", params, signal),
    }),
  ).rejects.toMatchObject({ status: 412 });
  expect(client.getQueryData(queryKey)).toBeUndefined();
});

it("does not leave an offline write queued for reconnect", async () => {
  const client = new QueryClient();
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("navigator", { onLine: false });
  onlineManager.setOnline(false);
  try {
    const mutation = new MutationObserver(
      client,
      taskWriteOptions(client, "u", "9"),
    );
    await expect(mutation.mutate(deletion("9"))).rejects.toThrow("Offline");
    expect(client.isMutating()).toBe(0);
    onlineManager.setOnline(true);
    await client.resumePausedMutations();
    expect(fetchMock).not.toHaveBeenCalled();
  } finally {
    onlineManager.setOnline(true);
    client.clear();
  }
});

it("keeps a successful deletion when a concurrent deletion fails after rehydration", async () => {
  const client = new QueryClient();
  client.setQueryData(queryKey, dashboard(), { updatedAt: 1 });
  let release!: (response: Response) => void;
  const slow = new Promise<Response>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn().mockReturnValueOnce(slow).mockResolvedValueOnce(deleted("8")),
  );
  const first = new MutationObserver(
    client,
    taskWriteOptions(client, "u", "9"),
  );
  const second = new MutationObserver(
    client,
    taskWriteOptions(client, "u", "8"),
  );
  const pending = first.mutate(deletion("9"));
  expect(client.isMutating({ mutationKey: taskKey("u", "9") })).toBe(1);
  expect(client.isMutating({ mutationKey: taskKey("u", "8") })).toBe(0);
  const server = new QueryClient();
  server.setQueryData(queryKey, dashboard());
  hydrate(client, dehydrate(server));
  const visible = () => {
    const data = client.getQueryData<DashboardData>(queryKey);
    if (!data) throw new Error("Missing hydrated dashboard");
    return visibleDashboard(
      data,
      client
        .getMutationCache()
        .findAll({ mutationKey: writeKey("u"), status: "pending" })
        .map((m) => (m.state.variables as { id: string }).id),
    );
  };
  expect(visible().stats.total).toBe(9);
  const success = second.mutate(deletion("8"));
  expect(visible().stats.total).toBe(8);
  await success;
  expect(visible().stats.total).toBe(8);
  release(new Response(null, { status: 500 }));
  await expect(pending).rejects.toMatchObject({ status: 500 });
  expect(visible()).toEqual({
    ...withoutTask(dashboard(), "8"),
    notices: [expect.objectContaining({ id: "8" })],
  });
  client.clear();
});
it("hydrates without a duplicate GET and skips notifications for unchanged counts", () => {
  const server = new QueryClient();
  server.setQueryData(queryKey, dashboard());
  const client = new QueryClient();
  hydrate(client, dehydrate(server));
  const queryFn = vi.fn(async () => dashboard());
  const options = { queryKey, queryFn, staleTime: 30_000 };
  const completed = new QueryObserver(client, {
    ...options,
    select: (d) => d.stats.completed,
  });
  const total = new QueryObserver(client, {
    ...options,
    select: (d) => d.stats.total,
  });
  const unchanged = vi.fn();
  const changed = vi.fn();
  // useQuery tracks accessed properties. Both counters read only `data`.
  expect(completed.trackResult(completed.getCurrentResult()).data).toBe(4);
  expect(total.trackResult(total.getCurrentResult()).data).toBe(10);
  const stop = completed.subscribe(unchanged);
  const stopTotal = total.subscribe(changed);
  client.setQueryData(queryKey, withoutTask(dashboard(), "9"));
  expect(queryFn).not.toHaveBeenCalled();
  expect(unchanged).not.toHaveBeenCalled();
  expect(changed).toHaveBeenCalledOnce();
  expect(total.getCurrentResult().data).toBe(9);
  stop();
  stopTotal();
  client.clear();
});

it("rolls back a rejected DELETE and invalidates only this user's views", async () => {
  const client = new QueryClient();
  const other = dashboardKeys.view("other", params);
  const inactive = dashboardKeys.view("u", { status: "completed" });
  for (const key of [queryKey, other, inactive])
    client.setQueryData(key, dashboard());
  const mutation = new MutationObserver(
    client,
    taskWriteOptions(client, "u", "9"),
  );
  const fetchMock = vi.fn(async () => {
    expect(client.isMutating({ mutationKey: writeKey("u") })).toBe(1);
    expect(client.getQueryData<DashboardData>(queryKey)?.stats.total).toBe(10);
    return new Response(null, { status: 500 });
  });
  vi.stubGlobal("fetch", fetchMock);
  await expect(mutation.mutate(deletion("9"))).rejects.toMatchObject({
    status: 500,
  });
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(client.getQueryData(queryKey)).toEqual(dashboard());
  expect(client.getQueryState(inactive)?.isInvalidated).toBe(true);
  expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  client.clear();
});

it("does not undo a successful DELETE if the following GET fails", async () => {
  const client = new QueryClient();
  client.setQueryData(queryKey, dashboard());
  const queryFn = vi.fn().mockRejectedValue(new Error("network"));
  const observer = new QueryObserver(client, {
    queryKey,
    queryFn,
    staleTime: 30_000,
    retry: false,
  });
  const stop = observer.subscribe(() => {});
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(deleted("9")));
  const mutation = new MutationObserver(
    client,
    taskWriteOptions(client, "u", "9"),
  );
  await mutation.mutate(deletion("9"));
  expect(queryFn).toHaveBeenCalledOnce();
  expect(client.getQueryData<DashboardData>(queryKey)?.stats.total).toBe(9);
  await vi.waitFor(() =>
    expect(observer.getCurrentResult().isRefetchError).toBe(true),
  );
  expect(client.getQueryData<DashboardData>(queryKey)?.notices[0].id).toBe("9");
  stop();
  client.clear();
});

it.each([deletion("9"), { action: "complete", id: "9" } as const])(
  "discards an unfinished prefetch after $action without cancelling another account",
  async (write) => {
    const client = new QueryClient();
    const other = dashboardKeys.view("other", params);
    let resolve!: (value: DashboardData) => void;
    const slow = new Promise<DashboardData>((done) => {
      resolve = done;
    });
    const pending = [queryKey, other].map((key) =>
      client.prefetchQuery({ queryKey: key, queryFn: () => slow }),
    );
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(deleted("9")));
    const mutation = new MutationObserver(
      client,
      taskWriteOptions(client, "u", "9"),
    );
    await mutation.mutate(write);
    resolve(dashboard());
    await Promise.all(pending);
    expect(client.getQueryData(queryKey)).toBeUndefined();
    expect(client.getQueryData(other)).toEqual(dashboard());
    client.clear();
  },
);

it("uses the deletion timestamp even when the device clock is ahead", async () => {
  const client = new QueryClient();
  client.setQueryData(queryKey, dashboard());
  const response = deleted("9", Date.now() - 60_000);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
  vi.stubGlobal("performance", { now: () => 500 });
  const mutation = new MutationObserver(
    client,
    taskWriteOptions(client, "u", "9"),
  );
  await mutation.mutate(deletion("9"));
  expect(
    client.getQueryData<DashboardData>(queryKey)?.notices[0].deadlineMs,
  ).toBe(10500);
  client.clear();
});
