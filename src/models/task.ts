import { type Model, model, models, Schema } from "mongoose";
import type { TaskRecord } from "@/types/backend";

const taskSchema = new Schema<TaskRecord>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  priority: { type: String, enum: ["Low", "Medium", "High"] },
  status: {
    type: String,
    enum: ["in-progress", "completed"],
    default: "in-progress",
    required: true,
  },
  dueDate: String,
  dueTime: String,
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
});

export const Task = (models.Task ||
  model("Task", taskSchema)) as Model<TaskRecord>;
