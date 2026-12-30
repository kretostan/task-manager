import { type Model, model, models, Schema } from "mongoose";
import {
  descriptionLimit,
  priorities,
  taskStatuses,
  titleLimit,
} from "@/dto/task";
import type { TaskRecord } from "@/types/backend";

type TaskModel = Model<TaskRecord>;

const undoSeconds = 10;
export const undoWindowMs = undoSeconds * 1000;

// Use MongoDB's clock for the list and the atomic restore, just like $currentDate.
export const restorable = {
  deletedAt: { $type: "date" },
  $expr: { $gt: ["$deletedAt", { $subtract: ["$$NOW", undoWindowMs] }] },
};

const taskSchema = new Schema<TaskRecord>({
  title: { type: String, required: true, maxlength: titleLimit },
  description: { type: String, required: true, maxlength: descriptionLimit },
  priority: { type: String, required: true, enum: priorities },
  status: {
    type: String,
    enum: taskStatuses,
    default: "in-progress",
    required: true,
  },
  dueDate: { type: String, required: true },
  dueTime: String,
  completedAt: Date,
  deletedAt: Date,
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
});

taskSchema.index({ user: 1, deletedAt: 1, _id: -1 });
taskSchema.index({ user: 1, deletedAt: 1, status: 1, _id: -1 });
taskSchema.index({
  user: 1,
  deletedAt: 1,
  status: 1,
  completedAt: -1,
  _id: -1,
});
taskSchema.index({ deletedAt: 1 }, { expireAfterSeconds: undoSeconds });

export const Task = (models.Task as TaskModel) || model("Task", taskSchema);
