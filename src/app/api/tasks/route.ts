import { Error as MongooseError } from "mongoose";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createTaskSchema } from "@/dto/task";
import { connectDB } from "@/lib/database";
import { requireSession } from "@/lib/require-session";
import { Task } from "@/models/task";
import { User } from "@/models/user";

export const POST = async (req: NextRequest) => {
  try {
    const { session, response } = await requireSession();
    if (!session) return response;

    await connectDB();

    const user = await User.findById(session.user.id).exec();
    if (!user)
      return NextResponse.json({ error: "No user found" }, { status: 401 });

    const body: unknown = await req.json().catch(() => null);
    const result = createTaskSchema.safeParse(body);
    if (!result.success)
      return NextResponse.json(
        {
          error: "Invalid task data",
          fields: z.flattenError(result.error).fieldErrors,
        },
        { status: 400 },
      );

    const task = new Task({
      ...result.data,
      user: user._id,
    });
    await task.save();
    return NextResponse.json(
      { success: true, message: "Task created successfully" },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof MongooseError.ValidationError) {
      return NextResponse.json({ error: "Invalid task data" }, { status: 400 });
    }
    console.error("Error while creating task");
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
};
