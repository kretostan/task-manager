import { Types } from "mongoose";
import { beforeEach, expect, it, vi } from "vitest";
import { parseDashboardParams } from "@/lib/dashboard-params";
import { getDashboard } from "./get-dashboard";

const db = vi.hoisted(() => ({
  find: vi.fn(),
  aggregate: vi.fn(),
  lean: vi.fn(),
  sort: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/models/task", () => ({
  Task: db,
  restorable: {},
  undoWindowMs: 10000,
}));

const userId = new Types.ObjectId().toString();
const rows = Array.from({ length: 19 }, () => ({
  _id: new Types.ObjectId(),
  completedAt: new Date(12345),
  status: "completed",
}));
beforeEach(() => {
  vi.clearAllMocks();
  db.find.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    sort: db.sort.mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: db.lean,
  });
  db.aggregate.mockResolvedValue([]);
});

it.each([0, 18, 19])(
  "uses an extra record only to detect another page (%i rows)",
  async (size) => {
    db.lean.mockResolvedValueOnce(rows.slice(0, size));
    const data = await getDashboard(userId, { status: "all" });
    expect(data.tasks).toHaveLength(Math.min(18, size));
    expect(data.page.olderHref).toBe(
      size === 19 ? `/dashboard?status=all&after=${rows[17]._id}` : null,
    );
    expect(data.page.fallbackHref).toBeNull();
    expect(db.find).toHaveBeenCalledWith({
      user: new Types.ObjectId(userId),
      deletedAt: null,
    });
  },
);
it("reverses a before page and breaks completion ties with the id", async () => {
  db.lean.mockResolvedValueOnce(rows.slice(1));
  const data = await getDashboard(userId, {
    status: "completed",
    before: `12345-${rows[0]._id}`,
  });
  expect(db.sort).toHaveBeenCalledWith({ completedAt: 1, _id: 1 });
  expect(db.find).toHaveBeenCalledWith(
    expect.objectContaining({
      $or: expect.arrayContaining([
        { completedAt: new Date(12345), _id: { $gt: rows[0]._id.toString() } },
      ]),
    }),
  );
  expect(data.tasks[0]._id).toBe(rows[18]._id.toString());
  expect(data.page.olderHref).toBe(
    `/dashboard?status=completed&after=12345-${rows[1]._id}`,
  );
});
it("redirects an emptied cursor page to its own filter", async () => {
  db.lean.mockResolvedValueOnce([]);
  const data = await getDashboard(userId, {
    status: "all",
    after: rows[0]._id.toString(),
  });
  expect(data.page).toEqual({
    newerHref: null,
    olderHref: null,
    fallbackHref: "/dashboard?status=all",
  });
});
it("normalizes server and HTTP inputs to the same cache key parameters", () => {
  const after = `12345-${rows[0]._id}`;
  const params = { status: "completed", after };
  expect(parseDashboardParams(params)).toEqual({ params });
  expect(parseDashboardParams(new URLSearchParams(params))).toEqual({ params });
  expect(parseDashboardParams({ ...params, before: after })).toEqual({
    redirectTo: "/dashboard?status=completed",
  });
});
