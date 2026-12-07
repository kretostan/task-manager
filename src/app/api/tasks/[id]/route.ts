import { isObjectIdOrHexString, Error as MongooseError } from "mongoose";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { updateTaskSchema } from "@/dto/task";
import { connectDB } from "@/lib/database";
import { requireSession } from "@/lib/require-session";
import { Task } from "@/models/task";
import { User } from "@/models/user";

export const DELETE = async (
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const { session, response } = await requireSession();
    if (!session) return response;

    const { id } = await context.params;
    if (!isObjectIdOrHexString(id))
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });

    await connectDB();

    const user = await User.findById(session.user.id).exec();
    if (!user)
      return NextResponse.json({ error: "No user found" }, { status: 401 });

    const result = await Task.deleteOne({ _id: id, user: user._id }).exec();
    if (!result.deletedCount)
      return NextResponse.json({ error: "No task found" }, { status: 404 });

    return NextResponse.json({ success: true, message: "Task deleted!" });
  } catch {
    console.error("Error while deleting task");
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
};

export const PATCH = async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const { session, response } = await requireSession();
    if (!session) return response;

    const { id } = await context.params;
    if (!isObjectIdOrHexString(id))
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });

    await connectDB();

    const user = await User.findById(session.user.id).exec();
    if (!user)
      return NextResponse.json({ error: "No user found" }, { status: 401 });

    const body: unknown = await req.json().catch(() => null);
    const data = updateTaskSchema.safeParse(body);
    if (!data.success)
      return NextResponse.json(
        {
          error: "Invalid task data",
          fields: z.flattenError(data.error).fieldErrors,
        },
        { status: 400 },
      );
    const result = await Task.updateOne(
      { _id: id, user: user._id },
      { $set: data.data },
      { runValidators: true },
    ).exec();
    if (!result.matchedCount)
      return NextResponse.json({ error: "No task found" }, { status: 404 });

    return NextResponse.json({ success: true, message: "Task updated" });
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error("Error while updating task");
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 },
    );
  }
};
