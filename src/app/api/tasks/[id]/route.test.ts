import { requireSession } from "@/lib/require-session";

vi.mock("@/lib/require-session", () => ({
  requireSession: vi.fn(),
}));

vi.mock("@/lib/database", () => ({
  connectDB: vi.fn(),
}));

vi.mock("@/models/user", () => ({
  User: { findOne: vi.fn() },
}));

vi.mock("@/models/task", () => ({
  Task: { updateOne: vi.fn(), deleteOne: vi.fn() },
}));

import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { connectDB } from "@/lib/database";
import { Task } from "@/models/task";
import { User } from "@/models/user";
import { DELETE, PATCH } from "./route";

describe("PATCH /api/tasks/:id", () => {
  const id = "123";
  const context = { params: Promise.resolve({ id }) };
  const request = new NextRequest(`http://localhost:3000/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Przygotować raport",
      description: "Zebrać dane i przygotować raport tygodniowy",
      priority: "high",
      dueDate: "2026-12-10",
      dueTime: "14:30",
    }),
  });

  it("return 401 if user is not authorized", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: null,
      response: NextResponse.json({ error: "No authorized" }, { status: 401 }),
    });

    const response = await PATCH(request, context);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "No authorized" });
    expect(connectDB).not.toHaveBeenCalledOnce();
  });

  it("return 401 if the user is not in the database", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: {
        user: { email: "jan@example.com", name: "Jan Testowy" },
        expires: "2099-01-01",
      },
      response: null,
    });

    vi.mocked(User.findOne).mockReturnValueOnce({
      exec: vi.fn().mockResolvedValue(null),
    } as never);

    const response = await PATCH(request, context);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "No user found" });
  });

  it("return 404 if the task is not found for the user", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: {
        user: { email: "jan@example.com", name: "Jan Testowy" },
        expires: "2099-01-01",
      },
      response: null,
    });

    vi.mocked(User.findOne).mockReturnValueOnce({
      exec: vi.fn().mockResolvedValue({ _id: "user-1" }),
    } as never);

    vi.mocked(Task.updateOne).mockReturnValueOnce({
      exec: vi.fn().mockResolvedValue({ matchedCount: 0 }),
    } as never);

    const response = await PATCH(request, context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "No task found" });
  });
});

describe("DELETE /api/tasks/:id", () => {
  const id = "123";
  const context = { params: Promise.resolve({ id }) };
  const request = new NextRequest(`http://localhost:3000/api/tasks/${id}`, {
    method: "DELETE",
  });

  it("return 401 if user is not authorized", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: null,
      response: NextResponse.json({ error: "No authorized" }, { status: 401 }),
    });

    const response = await DELETE(request, context);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "No authorized" });
    expect(connectDB).not.toHaveBeenCalledOnce();
  });

  it("return 401 if the user is not in the database", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: {
        user: { email: "jan@example.com", name: "Jan Testowy" },
        expires: "2099-01-01",
      },
      response: null,
    });

    vi.mocked(User.findOne).mockReturnValueOnce({
      exec: vi.fn().mockResolvedValue(null),
    } as never);

    const response = await PATCH(request, context);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "No user found" });
  });

  it("return 404 if the task is not found for the user", async () => {
    vi.mocked(requireSession).mockResolvedValueOnce({
      session: {
        user: { email: "jan@example.com", name: "Jan Testowy" },
        expires: "2099-01-01",
      },
      response: null,
    });

    vi.mocked(User.findOne).mockReturnValueOnce({
      exec: vi.fn().mockResolvedValue({ _id: "user-1" }),
    } as never);

    vi.mocked(Task.deleteOne).mockReturnValueOnce({
      exec: vi.fn().mockResolvedValue({ matchedContent: 0 }),
    } as never);

    const response = await DELETE(request, context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "No task found" });
  });
});
