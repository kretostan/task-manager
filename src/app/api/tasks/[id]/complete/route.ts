import { isObjectIdOrHexString, Error as MongooseError } from "mongoose";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/require-session";
import { Task } from "@/models/task";

async function setCompletion(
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
    const completed = request.method === "POST";
    const { matchedCount } = await Task.updateOne(
      { _id: id, user: session.user.id, deletedAt: null },
      completed
        ? [
            {
              $set: {
                status: "completed",
                completedAt: { $ifNull: ["$completedAt", "$$NOW"] },
              },
            },
          ]
        : { $set: { status: "in-progress" }, $unset: { completedAt: "" } },
    ).exec();
    if (!matchedCount) {
      return NextResponse.json({ error: "No task found" }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      message: completed ? "Task completed" : "Task reopened",
    });
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error(
      "Task status change failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export { setCompletion as POST, setCompletion as DELETE };
