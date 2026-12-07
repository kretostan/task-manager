export interface ITask {
  _id?: string;
  title: string;
  description: string;
  priority?: string;
  status?: "in-progress" | "completed";
  dueDate?: string;
  dueTime?: string;
}

export interface IStats {
  total: number;
  completed: number;
  inProgress: number;
  rate: number;
}
