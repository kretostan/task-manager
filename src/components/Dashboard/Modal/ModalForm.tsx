import FormField from "@/components/UI/FormField";
import { type CreateTaskDto, priorities } from "@/dto/task";
import { localDate } from "../useRelativeDates";

type ModalFormProps = {
  draft: CreateTaskDto;
  update: (changes: Partial<CreateTaskDto>) => void;
  fieldErrors: Partial<Record<keyof CreateTaskDto, string[]>>;
};

const colors = {
  High: { ring: "ring-warning-1 hover:bg-warning-1", selected: "bg-warning-1" },
  Medium: { ring: "ring-warning hover:bg-warning", selected: "bg-warning" },
  Low: { ring: "ring-success hover:bg-success", selected: "bg-success" },
};

const ModalForm = ({ draft, update, fieldErrors }: ModalFormProps) => {
  return (
    <div className="flex flex-col gap-6 px-4 sm:px-8 w-full text-sm font-semibold">
      <FormField
        name="title"
        type="text"
        placeholder="Enter task title"
        value={draft.title}
        error={fieldErrors.title?.[0]}
        onChange={(e) => update({ title: e.target.value })}
      >
        Task Title
      </FormField>
      <FormField
        textarea
        name="description"
        type="text"
        placeholder="Describe your task in detail..."
        value={draft.description}
        error={fieldErrors.description?.[0]}
        onChange={(e) => update({ description: e.target.value })}
      >
        Description
      </FormField>
      <fieldset>
        <legend className="mb-4">Priority Level</legend>
        <div className="flex flex-col md:flex-row gap-4">
          {priorities.map((priority) => (
            <button
              key={priority}
              type="button"
              aria-pressed={draft.priority === priority}
              className={`py-2.5 w-full ring-2 rounded-lg cursor-pointer transition-colors ${colors[priority].ring} ${draft.priority === priority ? colors[priority].selected : "bg-background"}`}
              onClick={() => update({ priority })}
            >
              {priority}
            </button>
          ))}
        </div>
        {fieldErrors.priority?.[0] && (
          <p className="text-sm text-red-400">{fieldErrors.priority[0]}</p>
        )}
      </fieldset>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <FormField
            name="dueDate"
            type="date"
            value={draft.dueDate}
            error={fieldErrors.dueDate?.[0]}
            onChange={(e) => update({ dueDate: e.target.value })}
          >
            Due Date
          </FormField>
          <button
            type="button"
            className="mt-auto px-4 py-3 bg-tertiary hover:bg-secondary rounded-lg w-full cursor-pointer"
            onClick={() => update({ dueDate: localDate() })}
          >
            Today
          </button>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <FormField
            name="dueTime"
            type="time"
            value={draft.dueTime}
            error={fieldErrors.dueTime?.[0]}
            onChange={(e) => update({ dueTime: e.target.value })}
          >
            Due Time
          </FormField>
          <button
            type="button"
            className="mt-auto py-3 bg-tertiary hover:bg-secondary rounded-lg w-full cursor-pointer"
            onClick={() => update({ dueTime: "18:00" })}
          >
            End of Day
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModalForm;
