import type { TaskFilter, TaskStats, TaskView } from "./common";

export type DashboardParams = {
  status: TaskFilter;
  after?: string;
  before?: string;
};

export type Notice = {
  id: string;
  title: string;
  kind: "deleted" | "completed";
  occurredAtMs: number;
  expiresAtMs: number;
  serverNowMs: number;
  deadlineMs?: number;
};

export type DashboardData = {
  tasks: TaskView[];
  stats: TaskStats;
  notices: Notice[];
  page: {
    newerHref: string | null;
    olderHref: string | null;
    fallbackHref: string | null;
  };
};
