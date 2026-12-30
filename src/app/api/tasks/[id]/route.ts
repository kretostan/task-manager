import { isObjectIdOrHexString, Error as MongooseError } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { updateTaskSchema } from "@/dto/task";
import { requireSession } from "@/lib/require-session";
import { Task, undoWindowMs } from "@/models/task";
import type { Notice } from "@/types/dashboard";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, context: Context) {
  const { session, response } = await requireSession(request);
  if (!session) return response;

  const { id } = await context.params;
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    const task = await Task.findOneAndUpdate(
      { _id: id, user: session.user.id, deletedAt: null },
      { $currentDate: { deletedAt: true } },
      { returnDocument: "after", projection: { title: 1, deletedAt: 1 } },
    ).exec();
    if (!task?.deletedAt) {
      return NextResponse.json({ error: "No task found" }, { status: 404 });
    }
    const occurredAtMs = task.deletedAt.getTime();
    const notice: Notice = {
      id,
      title: task.title,
      kind: "deleted",
      occurredAtMs,
      serverNowMs: occurredAtMs,
      expiresAtMs: occurredAtMs + undoWindowMs,
    };
    return NextResponse.json({
      success: true,
      message: "Task deleted!",
      notice,
    });
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error(
      "Task deletion failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: Context) {
  const { session, response } = await requireSession(request);
  if (!session) return response;

  const { id } = await context.params;
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  const result = updateTaskSchema.safeParse(body);
  if (!result.success) {
    const { fieldErrors, formErrors } = z.flattenError(result.error);
    return NextResponse.json(
      { error: "Invalid task data", fields: fieldErrors, issues: formErrors },
      { status: 400 },
    );
  }

  try {
    const { matchedCount } = await Task.updateOne(
      { _id: id, user: session.user.id, deletedAt: null },
      { $set: result.data },
      { runValidators: true },
    ).exec();
    if (!matchedCount) {
      return NextResponse.json({ error: "No task found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Task updated" });
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error(
      "Task update failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
