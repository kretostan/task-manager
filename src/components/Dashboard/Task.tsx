"use client";

import { useEffect, useState } from "react";
import type { ITask } from "@/types/common";
import Controls from "./TaskControls";

const TaskCard = ({ task }: { task: ITask }) => {
  const [relativeDates, setRelativeDates] = useState({
    today: "",
    tomorrow: "",
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const updateDates = () => {
      clearTimeout(timer);
      const date = new Date();
      const today = date.toLocaleDateString("pl-PL");
      date.setDate(date.getDate() + 1);
      const tomorrow = date.toLocaleDateString("pl-PL");
      date.setHours(0, 0, 0, 0);
      setRelativeDates({ today, tomorrow });
      timer = setTimeout(updateDates, Math.max(0, date.getTime() - Date.now()));
    };
    updateDates();
    document.addEventListener("visibilitychange", updateDates);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateDates);
    };
  }, []);
  let dueDate: string | undefined;
  if (task.dueDate) {
    const [year, month, day] = task.dueDate.split("-").map(Number);
    const localDate = new Date(0);
    localDate.setFullYear(year, month - 1, day);
    dueDate = localDate.toLocaleDateString("pl-PL");
  }
  let due = dueDate ?? "—";
  if (dueDate && dueDate === relativeDates.today) due = "Today";
  if (dueDate && dueDate === relativeDates.tomorrow) due = "Tomorrow";
  if (task.dueTime) due += `, ${task.dueTime}`;

  let priorityBackground = "";
  let priorityText = "";
  switch (task.priority) {
    case "High":
      priorityBackground = "bg-warning-1/20";
      priorityText = "text-warning-1";
      break;
    case "Medium":
      priorityBackground = "bg-warning/20";
      priorityText = "text-warning";
      break;
    case "Low":
      priorityBackground = "bg-success/20";
      priorityText = "text-success";
      break;
  }

  return (
    <>
      <div className="flex justify-between">
        <div>
          <h3 className="font-semibold">{task.title}</h3>
          {task.status === "completed" && (
            <p className="text-sm text-success">Completed</p>
          )}
        </div>
        <p
          className={`flex items-center px-3 py-1 ${priorityText} rounded-xl text-sm ${priorityBackground}`}
        >
          {task.priority}
        </p>
      </div>
      <div className="flex flex-col gap-5">
        <p className="text-sm text-text/70">{task.description}</p>
        <div className="flex justify-between gap-5">
          <p className="text-xs text-text/40">Due: {due}</p>
          <Controls task={task} />
        </div>
      </div>
    </>
  );
};

export default TaskCard;
