import type { CreateTaskDto, TaskStatus } from "@/dto/task";

export interface TaskView extends CreateTaskDto {
  _id: string;
  status: TaskStatus;
}

export interface TaskStats {
  total: number;
  completed: number;
  inProgress: number;
  rate: number;
}

export type TaskFilter = TaskStatus | "all";
