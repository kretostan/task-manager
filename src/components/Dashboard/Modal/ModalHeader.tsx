import { motion } from "motion/react";
import Image from "next/image";

type ModalHeaderProps = {
  onClose: () => void;
  isEdit: boolean;
  disabled: boolean;
};

const ModalHeader = ({ onClose, isEdit, disabled }: ModalHeaderProps) => {
  return (
    <div className="flex flex-col justify-center gap-4 px-8 pb-6 w-full border-b-1 border-primary/20">
      <div className="flex justify-between items-center">
        <h3
          id="task-dialog-title"
          className="title-gradient font-semibold text-2xl"
        >
          {isEdit ? "Update" : "Add New"} Task
        </h3>
        <motion.button
          disabled={disabled}
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          className="flex justify-center items-center h-9 w-9 rounded-full cursor-pointer bg-primary/20 transition-colors enabled:hover:bg-primary disabled:opacity-50"
          type="button"
          onClick={onClose}
        >
          <Image src="/icons/close.svg" alt="Close" height="15" width="15" />
        </motion.button>
      </div>
      <p className="text-sm text-text/50">
        {isEdit ? "Update a task" : "Create a new task"} to stay organized and
        productive
      </p>
    </div>
  );
};

export default ModalHeader;
