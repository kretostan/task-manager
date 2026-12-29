import { AnimatePresence, motion } from "motion/react";
import { useDashboardView, useVisibleDashboard } from "@/hooks/useDashboard";
import type { TaskView } from "@/types/common";
import TaskCard from "./Task";
import { useRelativeDates } from "./useRelativeDates";

type TaskGridProps = {
  onEdit: (task: TaskView) => void;
};

// popLayout removes an exiting row immediately. Let the scroll limit shrink
// gradually instead of clamping the viewport to the new bottom in one frame.
function trackGridHeight(grid: HTMLDivElement | null) {
  const wrapper = grid?.parentElement;
  if (!grid || !wrapper) return;
  let previousWidth = 0;
  const observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    wrapper.style.transitionDuration =
      width === previousWidth ? "240ms" : "0ms";
    wrapper.style.height = `${height}px`;
    previousWidth = width;
  });
  observer.observe(grid);
  return () => observer.disconnect();
}

const TaskGrid = ({ onEdit }: TaskGridProps) => {
  const dates = useRelativeDates();
  const {
    params: { status: filter },
  } = useDashboardView();
  const { data } = useVisibleDashboard((d) => ({
    tasks: d.tasks,
    total: d.stats.total > 0,
  }));
  if (!data) return null;
  const { tasks, total } = data;

  return (
    <div className="transition-[height] ease-in-out motion-reduce:transition-none">
      <div
        ref={trackGridHeight}
        className="relative grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {/* Keep hover on the article so pointer leave can't interrupt the wrapper's exit. */}
          {tasks.map((task) => (
            <motion.div
              key={task._id}
              layout="position"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: 0.94,
                pointerEvents: "none",
                transition: { duration: 0.18 },
              }}
              className="flex min-w-0"
            >
              <TaskCard task={task} dates={dates} onEdit={() => onEdit(task)} />
            </motion.div>
          ))}
          {!tasks.length && (
            <motion.div
              key={filter}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="col-span-full rounded-xl border border-dashed border-primary/30 px-4 py-14 text-center"
            >
              {filter === "completed" ? (
                <>
                  <h3 className="text-xl font-semibold">
                    No completed tasks yet
                  </h3>
                  <p className="mt-2 text-text/70">
                    Tasks you complete will appear here.
                  </p>
                </>
              ) : total ? (
                <>
                  <p aria-hidden="true" className="mb-3 text-3xl">
                    🎉
                  </p>
                  <h3 className="text-xl font-semibold">
                    You’re all caught up!
                  </h3>
                  <p className="mt-2 text-text/70">
                    All your tasks are complete. Enjoy the break.
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-xl font-semibold">No tasks yet.</h3>
                  <p className="mt-2 text-text/70">
                    Use the + button to add your first task.
                  </p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TaskGrid;
