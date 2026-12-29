import { motion } from "motion/react";
import { useTaskWrite } from "@/hooks/useTaskWrite";
import type { TaskView } from "@/types/common";

type ControlsProps = {
  task: TaskView;
  onEdit: () => void;
};

type Action = "delete" | "complete" | "reopen";

const TaskControls = ({ task, onEdit }: ControlsProps) => {
  const { mutation: write, busy, canStart } = useTaskWrite(task._id);
  const pending = write.isPending ? write.variables.action : null;
  const error =
    write.isError && write.variables.action !== "delete"
      ? `Could not ${write.variables.action} the task. Please try again.`
      : "";
  const completed = task.status === "completed";
  const statusAction = completed ? "reopen" : "complete";
  const statusLabel = completed ? "Reopen" : "Complete";
  const pendingLabel = completed ? "Reopening…" : "Completing…";

  const changeTask = (action: Action) => {
    if (!canStart()) return;
    write.mutate(
      action === "delete"
        ? { action, id: task._id, status: task.status }
        : { action, id: task._id },
    );
  };

  return (
    <>
      <div
        aria-busy={write.isPending}
        className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-sm *:cursor-pointer *:rounded-lg *:transition-colors *:disabled:cursor-not-allowed aria-busy:opacity-50"
      >
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          type="button"
          className={`mr-auto h-10 min-w-24 px-3 font-medium ${completed ? "bg-primary/10 text-primary enabled:hover:bg-primary/20" : "bg-success/15 text-green-300 enabled:hover:bg-success/25"}`}
          disabled={busy}
          onClick={() => changeTask(statusAction)}
        >
          {pending === statusAction ? pendingLabel : statusLabel}
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          type="button"
          aria-label="Edit task"
          title="Edit task"
          className="grid size-10 place-items-center text-text/80 enabled:hover:bg-primary/10 enabled:hover:text-primary"
          disabled={busy}
          onClick={onEdit}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 5 4 4M4 20l5-1L21 7a2.83 2.83 0 0 0-4-4L5 15z" />
          </svg>
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          type="button"
          aria-label={pending === "delete" ? "Deleting task" : "Delete task"}
          title="Delete task"
          className="grid size-10 place-items-center text-red-300 enabled:hover:bg-warning-1/15"
          disabled={busy}
          onClick={() => changeTask("delete")}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 6h18M9 6V3h6v3m-10 0 1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7" />
          </svg>
        </motion.button>
      </div>
      {error && (
        <p role="alert" className="pt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </>
  );
};

export default TaskControls;
