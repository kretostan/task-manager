import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { ownerHeader } from "@/lib/dashboard-session";
import type { DashboardData } from "@/types/dashboard";
import { dashboardOptions, timeNotice } from "./dashboard";

afterEach(() => vi.unstubAllGlobals());

const notice = {
  id: "1",
  title: "Test",
  kind: "completed",
  occurredAtMs: 10000,
  serverNowMs: 16000,
  expiresAtMs: 20000,
} as const;

it.each([-60000, 60000])(
  "keeps the remaining time with a server clock offset of %i ms",
  (offset) => {
    const timed = timeNotice(
      {
        ...notice,
        occurredAtMs: notice.occurredAtMs + offset,
        serverNowMs: notice.serverNowMs + offset,
        expiresAtMs: notice.expiresAtMs + offset,
      },
      1000,
      1200,
    );
    // Four seconds left in MongoDB, minus half the round trip.
    expect(timed.deadlineMs).toBe(5100);
  },
);

it("refreshes server-rendered notices once and keeps the deadline across remounts", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 30000 } },
  });
  const options = dashboardOptions("u", { status: "all" });
  const data: DashboardData = {
    tasks: [],
    notices: [notice],
    stats: { total: 0, completed: 0, inProgress: 0, rate: 0 },
    page: { olderHref: null, newerHref: null, fallbackHref: null },
  };
  client.setQueryData(options.queryKey, data);
  let now = 500;
  const fetchMock = vi.fn(async () =>
    Response.json(data, { headers: { [ownerHeader]: "u" } }),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("performance", { now: () => now });
  const observer = new QueryObserver(client, options);
  const stop = observer.subscribe(() => {});
  await vi.waitFor(() =>
    expect(observer.getCurrentResult().data?.notices[0].deadlineMs).toBe(4500),
  );
  stop();
  now += 3000;
  const next = new QueryObserver(client, options);
  const stopNext = next.subscribe(() => {});
  expect(next.getCurrentResult().data?.notices[0].deadlineMs).toBe(4500);
  expect(fetchMock).toHaveBeenCalledOnce();
  stopNext();
  client.clear();
});
