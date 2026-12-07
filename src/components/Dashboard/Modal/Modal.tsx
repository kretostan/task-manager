"use client";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
  type SubmitEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { z } from "zod";
import ModalButtons from "@/components/Dashboard/Modal/ModalButtons";
import ModalForm from "@/components/Dashboard/Modal/ModalForm";
import ModalHeader from "@/components/Dashboard/Modal/ModalHeader";
import { type CreateTaskDto, createTaskSchema } from "@/dto/task";
import type { ITask } from "@/types/common";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  task?: ITask;
  isEdit: boolean;
};

const createDefaultTask = (): ITask => ({
  title: "",
  description: "",
  priority: "Low",
  dueDate: new Date().toLocaleDateString("en-CA"),
  dueTime: "18:00",
  _id: "",
});

const Modal = ({ open, onClose, task, isEdit }: ModalProps) => {
  const router = useRouter();
  const [modalContainer, setModalContainer] = useState<HTMLElement | null>(
    null,
  );
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof CreateTaskDto, string[]>>
  >({});
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [newTask, setNewTask] = useState<ITask>(
    () => task ?? createDefaultTask(),
  );

  useEffect(() => {
    const modal = document.getElementById("modal");
    setModalContainer(modal);
  }, []);

  const handleCloseModal = useCallback((ref: HTMLDialogElement) => {
    formRef.current?.reset();
    ref.close();
  }, []);

  const handleSubmitTask = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    setSaveError("");
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const jsonData = Object.fromEntries(formData.entries());
    const data = {
      ...jsonData,
      priority: newTask.priority,
    };
    const result = createTaskSchema.safeParse(data);
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    setIsSaving(true);
    try {
      if (isEdit) {
        const response = await axios.patch(
          `/api/tasks/${task?._id}`,
          result.data,
        );
        if (response.status === 200 && dialogRef.current) {
          handleCloseModal(dialogRef.current);
          router.refresh();
        }
      } else {
        const response = await axios.post("/api/tasks", result.data);
        if (response.status === 201 && dialogRef.current) {
          handleCloseModal(dialogRef.current);
          router.refresh();
        }
      }
    } catch {
      setSaveError("Could not save the task. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (!modalContainer) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        setNewTask(task ? { ...task } : createDefaultTask());
        setFieldErrors({});
        setSaveError("");
        dialog.showModal();
      }
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previousOverflow;
      };
    }
  }, [open, task, modalContainer]);

  if (!open) return null;
  if (!modalContainer) return null;

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/25 z-1050"></div>
      <dialog
        ref={dialogRef}
        onClose={onClose}
        className="fixed top-5 md:top-25  left-1/2 -translate-x-1/2 flex flex-col items-center gap-8 py-8 w-[90%] md:max-w-[600px] bg-neutral outline outline-primary/30 text-white rounded-2xl z-1051"
      >
        <ModalHeader
          ref={dialogRef}
          closeModal={handleCloseModal}
          isEdit={isEdit}
        />
        <form
          ref={formRef}
          onSubmit={handleSubmitTask}
          noValidate
          className="w-full"
        >
          <ModalForm
            newTask={newTask}
            setNewTask={setNewTask}
            fieldErrors={fieldErrors}
          />
          {saveError && (
            <p role="alert" className="px-8 pt-4 text-sm text-red-400">
              {saveError}
            </p>
          )}
          <ModalButtons
            ref={dialogRef}
            closeModal={handleCloseModal}
            isEdit={isEdit}
            isSaving={isSaving}
          />
        </form>
      </dialog>
    </>,
    modalContainer,
  );
};

export default Modal;
