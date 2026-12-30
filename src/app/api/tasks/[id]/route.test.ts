import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireSession } from "@/lib/require-session";
import { Task } from "@/models/task";
import { DELETE, PATCH } from "./route";

vi.mock("@/lib/require-session", () => ({ requireSession: vi.fn() }));
vi.mock("@/models/task", () => ({
  undoWindowMs: 10000,
  Task: { updateOne: vi.fn(), findOneAndUpdate: vi.fn() },
}));

const session = {
  user: { id: "user-id-1", email: "jan@example.com", name: "Jan" },
  sessionVersion: 0,
  expires: "2099-01-01",
};
const id = "0123456789abcdef01234567";

describe.each([
  ["PATCH", PATCH],
  ["DELETE", DELETE],
] as const)("%s /api/tasks/:id", (method, handler) => {
  function send(taskId = id) {
    const request = new Request(`http://localhost/api/tasks/${taskId}`, {
      method,
      body:
        method === "PATCH" ? JSON.stringify({ title: "Report" }) : undefined,
    });
    return handler(request, { params: Promise.resolve({ id: taskId }) });
  }
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireSession).mockResolvedValue({ session, response: null });
  });
  it("rejects expired or missing users before accessing tasks", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });
    expect((await send()).status).toBe(401);
    expect(Task.updateOne).not.toHaveBeenCalled();
    expect(Task.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("rejects malformed ids", async () => {
    expect((await send("123")).status).toBe(400);
    expect(Task.updateOne).not.toHaveBeenCalled();
    expect(Task.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it.each([0, 1])(
    "only modifies active tasks of the session user (matched: %i)",
    async (matchedCount) => {
      const update =
        method === "DELETE" ? Task.findOneAndUpdate : Task.updateOne;
      vi.mocked(update).mockReturnValueOnce({
        exec: vi
          .fn()
          .mockResolvedValue(
            method === "PATCH"
              ? { matchedCount }
              : matchedCount
                ? { title: "Report", deletedAt: new Date(12345) }
                : null,
          ),
      } as never);
      const result = await send();
      expect(result.status).toBe(matchedCount ? 200 : 404);
      if (method === "DELETE" && matchedCount) {
        expect((await result.json()).notice).toEqual({
          id,
          title: "Report",
          kind: "deleted",
          occurredAtMs: 12345,
          serverNowMs: 12345,
          expiresAtMs: 22345,
        });
      }
      expect(vi.mocked(update).mock.calls[0].slice(0, 2)).toEqual([
        { _id: id, user: session.user.id, deletedAt: null },
        method === "DELETE"
          ? { $currentDate: { deletedAt: true } }
          : { $set: { title: "Report" } },
      ]);
    },
  );
});
