import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { taskKey, taskWriteOptions } from "@/queries/task-write";
import { useDashboardView } from "./useDashboard";

export function useTaskWrite(id?: string) {
  const client = useQueryClient();
  const { userId } = useDashboardView();
  const filters = { mutationKey: taskKey(userId, id) };
  const busy = useIsMutating(filters) > 0;
  const mutation = useMutation(taskWriteOptions(client, userId, id));
  // A second click can arrive before React has rendered the disabled button.
  return { mutation, busy, canStart: () => !client.isMutating(filters) };
}
