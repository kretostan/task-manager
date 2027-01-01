import { z } from "zod";

export const priorities = ["High", "Medium", "Low"] as const;
export const taskStatuses = ["in-progress", "completed"] as const;
export const titleLimit = 200;
export const descriptionLimit = 5000;

export const createTaskSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a task title").max(titleLimit),
  description: z
    .string()
    .trim()
    .min(1, "Enter a description")
    .max(descriptionLimit),
  priority: z.enum(priorities),
  dueDate: z.iso.date("Enter a valid due date"),
  dueTime: z
    .union([
      z.literal(""),
      z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time"),
    ])
    .optional(),
});

export const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateTaskDto = z.input<typeof createTaskSchema>;
export type TaskStatus = (typeof taskStatuses)[number];
