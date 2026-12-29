import { motion } from "motion/react";

type AddTaskButtonProps = {
  onAddTask: () => void;
};

const AddTaskButton = ({ onAddTask }: AddTaskButtonProps) => {
  return (
    <motion.button
      type="button"
      aria-label="Add task"
      aria-haspopup="dialog"
      onClick={onAddTask}
      whileHover="hover"
      variants={{ hover: { y: -2, scale: 1.04 } }}
      whileTap={{ scale: 0.94 }}
      className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-500 inline-flex size-14 items-center justify-center gap-2 rounded-full bg-linear-to-br from-primary to-secondary font-semibold text-white shadow-lg shadow-secondary/40 outline outline-white/15 transition-shadow hover:shadow-primary/40 focus-visible:outline-2 focus-visible:outline-primary md:static md:z-auto md:h-11 md:w-auto md:cursor-pointer md:rounded-xl md:px-5"
    >
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        className="size-7 md:size-5"
        variants={{ hover: { rotate: 90 } }}
      >
        <path d="M12 4v16M4 12h16" />
      </motion.svg>
      <span className="hidden md:inline">Add Task</span>
    </motion.button>
  );
};

export default AddTaskButton;
