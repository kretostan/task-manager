import { isObjectIdOrHexString } from "mongoose";
import { type NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { requireSession } from "@/lib/require-session";
import { Task } from "@/models/task";
import { User } from "@/models/user";

export const POST = async (
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const { session, response } = await requireSession();
    if (response) return response;

    const { id } = await context.params;
    if (!isObjectIdOrHexString(id))
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });

    await connectDB();

    const user = await User.findById(session.user.id).exec();
    if (!user)
      return NextResponse.json({ error: "No user found" }, { status: 401 });

    const result = await Task.updateOne(
      { _id: id, user: user._id },
      { $set: { status: "completed" } },
      { runValidators: true },
    ).exec();
    if (!result.matchedCount)
      return NextResponse.json({ error: "No task found" }, { status: 404 });

    return NextResponse.json({ success: true, message: "Task completed" });
  } catch {
    console.error("Error while completing task");
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 },
    );
  }
};
