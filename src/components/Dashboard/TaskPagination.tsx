import Link from "next/link";
import { useDashboardView, useVisibleDashboard } from "@/hooks/useDashboard";
import { countField } from "./TaskTabs";

export default function TaskPagination() {
  const { params } = useDashboardView();
  const { data } = useVisibleDashboard((d) => ({
    page: d.page,
    visible: d.tasks.length,
    count: d.stats[countField[params.status]],
  }));
  if (!data || (!data.page.newerHref && !data.page.olderHref)) return null;
  const { page, visible, count } = data;
  return (
    <nav
      aria-label="Task pages"
      className="flex items-center justify-between gap-3 text-sm"
    >
      {page.newerHref ? (
        <Link className="text-primary hover:underline" href={page.newerHref}>
          ← Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="text-text/70">
        {visible} of {count} tasks
      </span>
      {page.olderHref ? (
        <Link className="text-primary hover:underline" href={page.olderHref}>
          Older →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
