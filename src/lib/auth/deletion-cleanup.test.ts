import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { startDeletionCleanup } from "./deletion-cleanup";

const db = vi.hoisted(() => ({
  connect: vi.fn(),
  find: vi.fn(),
  cursor: vi.fn(),
  deleteTasks: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock("../database", () => ({ connectDB: db.connect }));
vi.mock("@/models/user", () => ({
  User: { find: db.find, deleteOne: db.deleteUser },
}));
vi.mock("@/models/task", () => ({ Task: { deleteMany: db.deleteTasks } }));

const interval = 15 * 60 * 1000;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("accountDeletionTimer", undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.find.mockImplementation((filter) => ({
    select: () => ({
      lean: () => ({
        cursor: (options: object) => db.cursor(filter, options),
      }),
    }),
  }));
  const accounts = [
    { _id: "active" },
    { _id: "pending", accountChange: { action: "delete" } },
    { _id: "confirmed", deleting: true },
  ];
  db.cursor.mockImplementation((filter) =>
    accounts.filter((account) => account.deleting === filter.deleting),
  );
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it("starts once and only processes confirmed deletions without a session", async () => {
  startDeletionCleanup();
  startDeletionCleanup();
  await vi.advanceTimersByTimeAsync(0);
  expect(db.find).toHaveBeenCalledExactlyOnceWith({ deleting: true });
  expect(db.cursor).toHaveBeenCalledWith({ deleting: true }, { batchSize: 50 });
  expect(db.deleteTasks).toHaveBeenCalledExactlyOnceWith({ user: "confirmed" });
  expect(db.deleteUser).toHaveBeenCalledExactlyOnceWith({
    _id: "confirmed",
    deleting: true,
  });
  await vi.advanceTimersByTimeAsync(interval - 1);
  expect(db.connect).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1);
  expect(db.connect).toHaveBeenCalledTimes(2);
});

it("keeps a failed account for retry and continues with the next one", async () => {
  db.cursor.mockReturnValueOnce([{ _id: "confirmed" }, { _id: "another" }]);
  db.deleteTasks.mockRejectedValueOnce(new Error("offline"));
  startDeletionCleanup();
  await vi.advanceTimersByTimeAsync(0);
  expect(db.deleteUser).toHaveBeenCalledExactlyOnceWith({
    _id: "another",
    deleting: true,
  });
  await vi.advanceTimersByTimeAsync(interval);
  expect(db.deleteUser).toHaveBeenLastCalledWith({
    _id: "confirmed",
    deleting: true,
  });
});

it("recovers after a failed connection", async () => {
  db.connect.mockRejectedValueOnce(new Error("offline"));
  startDeletionCleanup();
  await vi.advanceTimersByTimeAsync(0);
  expect(db.find).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(interval);
  expect(db.deleteUser).toHaveBeenCalledOnce();
});

it("skips a tick while the previous scan is still running", async () => {
  let release!: () => void;
  db.connect.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  startDeletionCleanup();
  await vi.advanceTimersByTimeAsync(interval);
  expect(db.connect).toHaveBeenCalledOnce();
  release();
  await vi.advanceTimersByTimeAsync(interval);
  expect(db.connect).toHaveBeenCalledTimes(2);
});
