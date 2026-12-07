"use client";
import axios from "axios";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ITask } from "@/types/common";
import Modal from "./Modal/Modal";

type ControlsProps = {
  task: ITask;
};

const Controls = ({ task }: ControlsProps) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"delete" | "complete" | null>(null);

  const handleDeleteTask = async () => {
    if (pending) return;
    setError("");
    setPending("delete");
    try {
      await axios.delete(`/api/tasks/${task._id}`);
      router.refresh();
    } catch {
      setError("Could not delete the task. Please try again.");
    } finally {
      setPending(null);
    }
  };

  const handleCompleteTask = async () => {
    if (pending) return;
    setError("");
    setPending("complete");
    try {
      await axios.post(`/api/tasks/${task._id}/complete`);
      router.refresh();
    } catch {
      setError("Could not complete the task. Please try again.");
    } finally {
      setPending(null);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 text-xs">
        {task.status !== "completed" && (
          <motion.button
            whileHover={{ y: -2 }}
            className="px-3 py-1.5 bg-success rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={pending !== null}
            onClick={handleCompleteTask}
          >
            {pending === "complete" ? "Completing..." : "Complete"}
          </motion.button>
        )}
        <motion.button
          whileHover={{ y: -2 }}
          className="px-3 py-1.5 bg-tertiary rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={pending !== null}
          onClick={() => setIsOpen(true)}
        >
          Edit
        </motion.button>
        <motion.button
          whileHover={{ y: -2 }}
          className="px-3 py-1.5 bg-warning-1 rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={pending !== null}
          onClick={handleDeleteTask}
        >
          {pending === "delete" ? "Deleting..." : "Delete"}
        </motion.button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <Modal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        task={task}
        isEdit={true}
      />
    </>
  );
};

export default Controls;
