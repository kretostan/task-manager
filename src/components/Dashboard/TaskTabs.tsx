import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useDashboardView, useVisibleDashboard } from "@/hooks/useDashboard";
import { dashboardHref } from "@/lib/dashboard-params";
import { dashboardOptions } from "@/queries/dashboard";
import type { TaskFilter } from "@/types/common";

export const countField = {
  "in-progress": "inProgress",
  completed: "completed",
  all: "total",
} as const;

const tabs = [
  { status: "in-progress", label: "In Progress" },
  { status: "completed", label: "Completed" },
  { status: "all", label: "All" },
] as const;

function TaskCount({ status }: { status: TaskFilter }) {
  const field = countField[status];
  const { data } = useVisibleDashboard((d) => d.stats[field], field);
  return (
    <span className="inline-block min-w-[3ch] text-center">{data ?? "…"}</span>
  );
}

export default function TaskTabs() {
  const client = useQueryClient();
  const {
    userId,
    params: { status: filter },
  } = useDashboardView();
  const preload = (status: TaskFilter) => {
    if (status !== filter)
      void client.prefetchQuery(dashboardOptions(userId, { status }));
  };
  return (
    <nav
      aria-label="Task filters"
      className="flex items-center gap-2 min-[360px]:gap-4 border-b border-white/10 sm:gap-8"
    >
      {tabs.map(({ status, label }) => (
        <a
          key={status}
          href={dashboardHref(status)}
          onPointerEnter={() => preload(status)}
          onFocus={() => preload(status)}
          onClick={(event) => {
            if (
              event.button !== 0 ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.preventDefault();
            const href = dashboardHref(status);
            // Next synchronizes useSearchParams with the native history API.
            if (location.pathname + location.search !== href)
              window.history.pushState(null, "", href);
          }}
          aria-current={filter === status ? "page" : undefined}
          className="relative flex min-h-11 min-w-0 flex-wrap items-center justify-center gap-1.5 py-3 text-xs font-medium text-text/65 transition-colors hover:text-white aria-[current=page]:text-primary sm:gap-2 sm:text-sm"
        >
          {label}
          <span
            className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${filter === status ? "bg-primary/15" : "bg-white/5"}`}
          >
            <TaskCount status={status} />
          </span>
          {filter === status && (
            <motion.span
              layoutId="task-filter"
              className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
            />
          )}
        </a>
      ))}
    </nav>
  );
}
