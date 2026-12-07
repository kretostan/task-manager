import { z } from "zod";

const taskFields = {
  title: z.string().trim().min(1, "Enter a task title"),
  description: z.string().trim().min(1, "Enter a description"),
  priority: z.enum(["Low", "Medium", "High"]),
  dueDate: z.iso.date("Enter a valid due date"),
  dueTime: z.union([
    z.literal(""),
    z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time"),
  ]),
};

export const createTaskSchema = z.strictObject({
  ...taskFields,
  dueTime: taskFields.dueTime.optional(),
});

export const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateTaskDto = z.input<typeof createTaskSchema>;
