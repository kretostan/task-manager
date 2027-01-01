import { AnimatePresence } from "motion/react";
import { useState } from "react";
import { useDashboardView } from "@/hooks/useDashboard";
import type { TaskView } from "@/types/common";
import AddTaskButton from "./AddTaskButton";
import Modal from "./Modal/Modal";
import TaskGrid from "./TaskGrid";
import TaskPagination from "./TaskPagination";
import TaskTabs from "./TaskTabs";

export default function Tasks() {
  const [dialog, setDialog] = useState<"create" | TaskView | null>(null);
  const { params } = useDashboardView();
  return (
    <section
      aria-labelledby="tasks-heading"
      className="flex flex-col gap-5 mb-28"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="tasks-heading" className="text-2xl font-semibold">
          Tasks
        </h2>
        <AddTaskButton onAddTask={() => setDialog("create")} />
      </div>
      <TaskTabs />
      <TaskGrid key={params.status} onEdit={setDialog} />
      <TaskPagination />
      <AnimatePresence>
        {dialog && (
          <Modal
            key={dialog === "create" ? "create" : dialog._id}
            createDestination={
              params.status === "all" ? "/dashboard?status=all" : "/dashboard"
            }
            task={dialog === "create" ? undefined : dialog}
            onClose={() => setDialog(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
