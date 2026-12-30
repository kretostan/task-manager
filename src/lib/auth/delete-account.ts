import { Task } from "@/models/task";
import { User } from "@/models/user";

// Only a confirmed, irreversible deletion can set this flag. Both steps are retryable.
export async function finishDeletion(id: string) {
  await Task.deleteMany({ user: id });
  await User.deleteOne({ _id: id, deleting: true });
}
