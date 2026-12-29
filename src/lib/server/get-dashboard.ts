import "server-only";
import { Types } from "mongoose";
import { dashboardHref } from "@/lib/dashboard-params";
import { restorable, Task, undoWindowMs } from "@/models/task";
import type { DashboardData, DashboardParams, Notice } from "@/types/dashboard";

const pageSize = 18;

type Summary = {
  total: number;
  completed: number;
};

function pageRange(cursor: string, before: boolean, completed: boolean) {
  const compare = before ? "$gt" : "$lt";
  if (!completed) {
    return { _id: { [compare]: cursor } };
  }

  // Keep the boundary stable if the task is reopened or deleted between pages.
  const [timestamp, taskId] = cursor.split("-");
  const time = Number(timestamp);
  const id = { [compare]: taskId };
  // Older tasks without a recorded completion time sort after the dated ones.
  if (!time) {
    const same = { completedAt: null, _id: id };
    return before ? { $or: [{ completedAt: { $ne: null } }, same] } : same;
  }
  const date = new Date(time);
  return {
    $or: [
      { completedAt: { [compare]: date } },
      { completedAt: date, _id: id },
      ...(before ? [] : [{ completedAt: null }]),
    ],
  };
}

export async function getDashboard(
  userId: string,
  { status: filter, after, before }: DashboardParams,
): Promise<DashboardData> {
  const base = dashboardHref(filter);
  const byCompletion = filter === "completed";
  const cursor = after ?? before;
  const range =
    cursor === undefined
      ? {}
      : pageRange(cursor, before !== undefined, byCompletion);
  const user = new Types.ObjectId(userId);
  const active = { user, deletedAt: null };
  const direction = before ? 1 : -1;
  const [documents, [summary], notices] = await Promise.all([
    Task.find({
      ...active,
      ...(filter === "all" ? {} : { status: filter }),
      ...range,
    })
      .select("title description priority status dueDate dueTime completedAt")
      .sort(
        byCompletion
          ? { completedAt: direction, _id: direction }
          : { _id: direction },
      )
      .limit(pageSize + 1)
      .lean(),
    Task.aggregate<Summary>([
      { $match: active },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
        },
      },
    ]),
    // Keep undo available across page changes, including an empty last page.
    Task.aggregate<Notice>([
      {
        $match: {
          user,
          $or: [
            restorable,
            {
              deletedAt: null,
              status: "completed",
              completedAt: { $type: "date" },
              $expr: {
                $gt: ["$completedAt", { $subtract: ["$$NOW", undoWindowMs] }],
              },
            },
          ],
        },
      },
      { $set: { occurredAt: { $ifNull: ["$deletedAt", "$completedAt"] } } },
      { $sort: { occurredAt: -1 } },
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          title: 1,
          kind: { $cond: ["$deletedAt", "deleted", "completed"] },
          occurredAtMs: { $toDouble: "$occurredAt" },
          serverNowMs: { $toDouble: "$$NOW" },
          expiresAtMs: { $add: [{ $toDouble: "$occurredAt" }, undoWindowMs] },
        },
      },
    ]),
  ]);
  const more = documents.length > pageSize;
  if (more) documents.pop();
  // The reverse scan finds the nearest newer records, not the first page.
  if (before) documents.reverse();
  const { total = 0, completed = 0 } = summary ?? {};
  const stats = {
    total,
    completed,
    inProgress: total - completed,
    rate: total ? Math.round((completed / total) * 100) : 0,
  };
  const tasks = documents.map((task) => ({
    _id: task._id.toString(),
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status ?? "in-progress",
    dueDate: task.dueDate,
    dueTime: task.dueTime,
  }));
  const hasNewer = before ? more : !!after;
  const hasOlder = before ? true : more;
  function pageLink(key: "before" | "after") {
    const task = documents[key === "before" ? 0 : documents.length - 1];
    const prefix = byCompletion ? `${task.completedAt?.getTime() ?? 0}-` : "";
    return `${base}${filter === "in-progress" ? "?" : "&"}${key}=${prefix}${task._id}`;
  }

  return {
    tasks,
    stats,
    notices,
    page: {
      newerHref: tasks.length && hasNewer ? pageLink("before") : null,
      olderHref: tasks.length && hasOlder ? pageLink("after") : null,
      fallbackHref: cursor && !tasks.length ? base : null,
    },
  };
}
