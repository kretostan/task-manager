import { beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.clearAllMocks();
});

vi.mock("@/lib/require-session", () => ({
  requireSession: vi.fn(),
}));

vi.mock("@/lib/database", () => ({
  connectDB: vi.fn(),
}));

vi.mock("@/models/task", () => ({
  Task: vi.fn(
    class Task {
      constructor(title: string, description: string) {}

      save = vi.fn();
    },
  ),
}));

vi.mock("@/models/user", () => ({
  User: { findOne: vi.fn() },
}));

import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { requireSession } from "@/lib/require-session";
import { User } from "@/models/user";
import { POST } from "./route";

const mockSession = () => {
  vi.mocked(requireSession).mockResolvedValueOnce({
    session: {
      user: { email: "jan@example.com", name: "Jan Testowy" },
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

const mockFoundUser = () => {
  vi.mocked(User.findOne).mockReturnValueOnce({
    exec: vi.fn().mockResolvedValue({
      _id: "user-id-1",
      tasks: ["task-id-1"],
      stats: { completed: 0, inProgress: 1, total: 1, rate: 0 },
      save: vi.fn(),
    }),
  } as never);
};

const mockNoUser = () => {
  vi.mocked(User.findOne).mockReturnValueOnce({
    exec: vi.fn().mockResolvedValue(null),
  } as never);
};

const request = new NextRequest("http://localhost:3000/api/tasks", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    title: "Zrobić zakupy",
    description: "Kupić mleko, chleb i kawę",
    priority: "medium",
    dueDate: "2026-12-15",
    dueTime: "18:00",
    email: "jan@example.com",
  }),
});

describe("POST /api/tasks", () => {
  it("return 401 if user is not authorized", async () => {
    mockNoSession();

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(connectDB).not.toHaveBeenCalled();
    expect(requireSession).toHaveBeenCalled();
  });

  it("return 401 if the user is not in the database", async () => {
    mockSession();
    mockNoUser();

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "No user found" });
    expect(requireSession).toHaveBeenCalled();
    expect(connectDB).toHaveBeenCalled();
    expect(User.findOne).toHaveBeenCalledWith({ email: "jan@example.com" });
    expect(vi.mocked(connectDB).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(User.findOne).mock.invocationCallOrder[0],
    );
  });

  it.each(["title", "description"] as const)(
    "return 400 if %s is not delivered",
    async (field) => {
      mockSession();
      mockFoundUser();

      const fullBody = {
        title: "Zrobić zakupy",
        description: "Kupić mleko, chleb i kawę",
        priority: "medium",
        dueDate: "2026-12-15",
        dueTime: "18:00",
        email: "jan@example.com",
      };
      const { [field]: _omitted, ...body } = fullBody;

      const request = new NextRequest("http://localhost:3000/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: "Title or description is missing",
      });
    },
  );

  it("creates and saves a task with the logged-in user's ID", async () => {
    mockSession();
    mockFoundUser();
  });
});
