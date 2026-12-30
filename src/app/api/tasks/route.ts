import { Error as MongooseError } from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createTaskSchema } from "@/dto/task";
import { parseDashboardParams } from "@/lib/dashboard-params";
import { ownerHeader } from "@/lib/dashboard-session";
import { requireSession } from "@/lib/require-session";
import { getDashboard } from "@/lib/server/get-dashboard";
import { Task } from "@/models/task";
import { User } from "@/models/user";

export async function GET(request: Request) {
  const { session, response } = await requireSession(request);
  if (!session) return response;
  const result = parseDashboardParams(new URL(request.url).searchParams);
  if ("redirectTo" in result) {
    return NextResponse.json(
      { error: "Invalid task filters" },
      { status: 400 },
    );
  }
  try {
    const data = await getDashboard(session.user.id, result.params);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "private, no-store",
        [ownerHeader]: session.user.id,
      },
    });
  } catch (error) {
    console.error(
      "Task retrieval failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { session, response } = await requireSession(request);
  if (!session) return response;

  const body: unknown = await request.json().catch(() => null);
  const result = createTaskSchema.safeParse(body);
  if (!result.success) {
    const { fieldErrors, formErrors } = z.flattenError(result.error);
    return NextResponse.json(
      { error: "Invalid task data", fields: fieldErrors, issues: formErrors },
      { status: 400 },
    );
  }

  try {
    const task = new Task({ ...result.data, user: session.user.id });
    await task.save();
    // A deletion may have started after the session check and swept tasks already.
    if (
      !(await User.exists({ _id: session.user.id, deleting: { $ne: true } }))
    ) {
      await Task.deleteOne({ _id: task._id, user: session.user.id });
      return NextResponse.json({ error: "Account closed" }, { status: 401 });
    }
    return NextResponse.json(
      {
        success: true,
        id: task._id.toString(),
        message: "Task created successfully",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error(
      "Task creation failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
