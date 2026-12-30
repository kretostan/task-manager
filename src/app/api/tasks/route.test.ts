import { beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.clearAllMocks();
});

vi.mock("@/lib/require-session", () => ({
  requireSession: vi.fn(),
}));

vi.mock("@/lib/server/get-dashboard", () => ({ getDashboard: vi.fn() }));

vi.mock("@/models/user", () => ({
  User: { exists: vi.fn().mockResolvedValue(true) },
}));
const remove = vi.hoisted(() => vi.fn());
const save = vi.hoisted(() => vi.fn());
vi.mock("@/models/task", () => ({
  Task: vi.fn(
    class Task {
      static deleteOne = remove;
      _id = "created-id";
      save = save;
    },
  ),
}));

import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/require-session";
import { getDashboard } from "@/lib/server/get-dashboard";
import { Task } from "@/models/task";
import { User } from "@/models/user";
import { GET, POST } from "./route";

const mockSession = () => {
  vi.mocked(requireSession).mockResolvedValueOnce({
    session: {
      user: {
        id: "user-id-1",
        email: "jan@example.com",
        name: "Jan Testowy",
      },
      sessionVersion: 0,
      expires: "2099-01-01",
    },
    response: null,
  });
};

const mockNoSession = () => {
  vi.mocked(requireSession).mockResolvedValueOnce({
    session: null,
    response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
  });
};

const request = new NextRequest("http://localhost:3000/api/tasks", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    title: "Zrobić zakupy",
    description: "Kupić mleko, chleb i kawę",
    priority: "Medium",
    dueDate: "2026-12-15",
    dueTime: "18:00",
  }),
});

describe("GET /api/tasks", () => {
  const read = (query = "") =>
    GET(new Request(`http://localhost/api/tasks${query}`));
  it("requires a session", async () => {
    mockNoSession();
    expect((await read()).status).toBe(401);
    expect(getDashboard).not.toHaveBeenCalled();
  });
  it.each([
    "?status=unknown",
    "?after=bad",
    "?after=a&before=b",
    "?status=all&status=all",
  ])("rejects %s", async (query) => {
    mockSession();
    expect((await read(query)).status).toBe(400);
    expect(getDashboard).not.toHaveBeenCalled();
  });
  it("does not expose database failures", async () => {
    mockSession();
    vi.mocked(getDashboard).mockRejectedValueOnce(new Error("private details"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await read();
    log.mockRestore();
    expect(result.status).toBe(500);
    expect(await result.text()).not.toContain("private details");
  });
  it("only reads the session owner's dashboard", async () => {
    mockSession();
    const data = {
      tasks: [],
      notices: [],
      stats: { total: 0, completed: 0, inProgress: 0, rate: 0 },
      page: { newerHref: null, olderHref: null, fallbackHref: null },
    };
    vi.mocked(getDashboard).mockResolvedValueOnce(data);
    const result = await read("?userId=other");
    expect(result.headers.get("X-Dashboard-Owner")).toBe("user-id-1");
    expect(getDashboard).toHaveBeenCalledWith("user-id-1", {
      status: "in-progress",
    });
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(await result.json()).toEqual(data);
  });
});

describe("POST /api/tasks", () => {
  it("return 401 if user is not authorized", async () => {
    mockNoSession();

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(save).not.toHaveBeenCalled();
    expect(requireSession).toHaveBeenCalled();
  });

  it.each(["title", "description"] as const)(
    "return 400 if %s is not delivered",
    async (field) => {
      mockSession();

      const fullBody = {
        title: "Zrobić zakupy",
        description: "Kupić mleko, chleb i kawę",
        priority: "Medium",
        dueDate: "2026-12-15",
        dueTime: "18:00",
      };
      const { [field]: _omitted, ...body } = fullBody;

      const request = new NextRequest("http://localhost:3000/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: "Invalid task data",
        fields: { [field]: [expect.any(String)] },
      });
    },
  );

  it("removes a new task if its owner closed the account during the write", async () => {
    mockSession();
    vi.mocked(User.exists).mockResolvedValueOnce(null);
    const response = await POST(request.clone());
    expect(response.status).toBe(401);
    expect(remove).toHaveBeenCalledWith({
      _id: "created-id",
      user: "user-id-1",
    });
  });

  it("creates and saves a task with the logged-in user's ID", async () => {
    mockSession();
    const response = await POST(request.clone());
    expect(response.status).toBe(201);
    expect(Task).toHaveBeenCalledWith(
      expect.objectContaining({ user: "user-id-1" }),
    );
    expect(save).toHaveBeenCalledOnce();
  });
});
