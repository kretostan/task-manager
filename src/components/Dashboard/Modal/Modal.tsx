import { motion, useIsPresent } from "motion/react";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useLayoutEffect, useRef, useState } from "react";
import { z } from "zod";
import { type CreateTaskDto, createTaskSchema } from "@/dto/task";
import { useTaskWrite } from "@/hooks/useTaskWrite";
import type { TaskView } from "@/types/common";
import { localDate } from "../useRelativeDates";
import ModalButtons from "./ModalButtons";
import ModalForm from "./ModalForm";
import ModalHeader from "./ModalHeader";

type ModalProps = {
  onClose: () => void;
  createDestination: string;
  task?: TaskView;
};

const Modal = ({ onClose, task, createDestination }: ModalProps) => {
  const router = useRouter();
  const isPresent = useIsPresent();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof CreateTaskDto, string[]>>
  >({});
  const [saveError, setSaveError] = useState("");
  const { mutation: write, busy, canStart } = useTaskWrite(task?._id);
  const isSaving = write.isPending;
  const [draft, setDraft] = useState<CreateTaskDto>(() => ({
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? "Low",
    dueDate: task?.dueDate ?? localDate(),
    dueTime: task ? (task.dueTime ?? "") : "18:00",
  }));

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canStart() || !isPresent) return;
    setSaveError("");
    const result = createTaskSchema.safeParse(draft);
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    const body = task
      ? Object.fromEntries(
          Object.entries(result.data).filter(
            ([field, value]) =>
              value !== (task[field as keyof CreateTaskDto] ?? ""),
          ),
        )
      : result.data;
    if (!Object.keys(body).length) return onClose();
    try {
      await write.mutateAsync(
        task
          ? { action: "edit", id: task._id, body }
          : { action: "create", body: result.data },
      );
      onClose();
      if (
        !task &&
        window.location.pathname + window.location.search !== createDestination
      ) {
        router.replace(createDestination);
      }
    } catch {
      setSaveError("Could not save the task. Please try again.");
    }
  };

  return (
    <motion.dialog
      ref={dialogRef}
      initial={{ opacity: 0, scale: 0.94, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.15 } }}
      aria-labelledby="task-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSaving) onClose();
      }}
      className="fixed top-5 md:top-25 mx-auto open:flex flex-col items-center gap-8 py-8 w-[90%] md:max-w-[600px] max-h-[85dvh] overflow-y-auto bg-neutral outline outline-primary/30 text-white rounded-2xl backdrop:bg-black/40"
    >
      <ModalHeader onClose={onClose} isEdit={!!task} disabled={isSaving} />
      <form onSubmit={save} noValidate className="w-full min-w-0">
        <fieldset disabled={isSaving} className="min-w-0">
          <ModalForm
            draft={draft}
            update={(changes) =>
              setDraft((current) => ({ ...current, ...changes }))
            }
            fieldErrors={fieldErrors}
          />
          {saveError && (
            <p role="alert" className="px-8 pt-4 text-sm text-red-400">
              {saveError}
            </p>
          )}
          <ModalButtons
            onClose={onClose}
            isEdit={!!task}
            isSaving={isSaving}
            busy={busy}
          />
        </fieldset>
      </form>
    </motion.dialog>
  );
};

export default Modal;
