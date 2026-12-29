import { motion, useIsPresent } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { TaskView } from "@/types/common";
import TaskControls from "./TaskControls";

const priorityClasses = {
  High: "bg-warning-1/15 text-red-300",
  Medium: "bg-amber-400/10 text-amber-300",
  Low: "bg-success/15 text-green-300",
};

interface TaskCardProps {
  task: TaskView;
  dates: { today: string; tomorrow: string };
  onEdit: () => void;
}

const TaskCard = ({ task, dates, onEdit }: TaskCardProps) => {
  const isPresent = useIsPresent();
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const completed = task.status === "completed";
  const titleId = `title-${task._id}`;
  const descriptionId = `description-${task._id}`;

  // biome-ignore lint/correctness/useExhaustiveDependencies: Edits can change scrollHeight without resizing the clamped box.
  useEffect(() => {
    const title = titleRef.current;
    const description = descriptionRef.current;
    if (expanded || !title || !description) return;

    const measure = () => {
      setTruncated(
        title.scrollHeight > title.clientHeight ||
          description.scrollHeight > description.clientHeight,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(title);
    observer.observe(description);
    return () => observer.disconnect();
  }, [expanded, task.title, task.description]);

  let due = task.dueDate || "—";
  if (due === dates.today) due = "Today";
  if (due === dates.tomorrow) due = "Tomorrow";
  if (task.dueTime) due += `, ${task.dueTime}`;

  return (
    <motion.article
      inert={!isPresent}
      whileHover={{ y: -3, scale: 1.01 }}
      aria-labelledby={titleId}
      className="flex w-full min-w-0 flex-col gap-3 rounded-xl bg-neutral p-5 outline outline-primary/20 transition-colors hover:outline-primary/60 focus-within:outline-primary/60"
    >
      <header className="-mx-5 -mt-5 flex items-start justify-between gap-3 rounded-t-xl border-b border-primary/15 bg-primary/5 px-5 py-4">
        <div className="flex min-w-0 items-start gap-2">
          {completed && (
            <motion.svg
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="mt-1 size-5 shrink-0 text-success"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12 3 3 5-6" />
            </motion.svg>
          )}
          <h3
            ref={titleRef}
            id={titleId}
            className={`min-w-0 text-lg font-semibold wrap-anywhere ${expanded ? "" : "line-clamp-2"} ${completed ? "text-text/75 line-through" : ""}`}
          >
            {completed && <span className="sr-only">Completed: </span>}
            {task.title}
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${priorityClasses[task.priority]}`}
        >
          {task.priority}
        </span>
      </header>
      <p
        ref={descriptionRef}
        id={descriptionId}
        className={`pt-3 text-sm leading-6 whitespace-pre-wrap wrap-anywhere ${expanded ? "max-h-72 overflow-y-auto" : "line-clamp-4"} ${completed ? "text-text/60" : "text-text/85"}`}
      >
        {task.description}
      </p>
      {(truncated || expanded) && (
        <button
          type="button"
          className="self-start cursor-pointer text-sm text-primary hover:underline"
          aria-expanded={expanded}
          aria-controls={`${titleId} ${descriptionId}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
      <div className="mt-auto pt-3">
        <p className="mb-4 flex items-center gap-2 text-xs text-text/75">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7 3v4m10-4v4M3 10h18" />
          </svg>
          <span className="sr-only">Due:</span>
          {due}
        </p>
        <TaskControls task={task} onEdit={onEdit} />
      </div>
    </motion.article>
  );
};

export default TaskCard;
