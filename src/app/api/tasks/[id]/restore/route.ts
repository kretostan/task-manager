import { isObjectIdOrHexString, Error as MongooseError } from "mongoose";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/require-session";
import { restorable, Task } from "@/models/task";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { session, response } = await requireSession(request);
  if (!session) return response;

  const { id } = await context.params;
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    const { matchedCount } = await Task.updateOne(
      { _id: id, user: session.user.id, ...restorable },
      { $unset: { deletedAt: "" } },
    ).exec();
    if (!matchedCount) {
      return NextResponse.json({ error: "No task found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Task restored" });
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error(
      "Task restore failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
