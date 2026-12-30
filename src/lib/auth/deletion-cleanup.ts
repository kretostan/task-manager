import { User } from "@/models/user";
import { connectDB } from "../database";
import { finishDeletion } from "./delete-account";

const intervalMs = 15 * 60 * 1000;

async function retryDeletions() {
  await connectDB();
  // Only confirmed requests have this flag. An emailed link alone is insufficient.
  const accounts = User.find({ deleting: true })
    .select("_id")
    .lean()
    .cursor({ batchSize: 50 });

  for await (const account of accounts) {
    try {
      await finishDeletion(account._id.toString());
    } catch {
      console.error("[account] Could not finish a deletion. Will retry.");
    }
  }
}

const runtime = globalThis as typeof globalThis & {
  accountDeletionTimer?: NodeJS.Timeout;
};

export function startDeletionCleanup() {
  if (runtime.accountDeletionTimer) return;

  let running = false;
  async function run() {
    if (running) return;
    running = true;
    try {
      await retryDeletions();
    } catch {
      console.error(
        "[account] Could not scan for unfinished deletions. Will retry.",
      );
    } finally {
      running = false;
    }
  }

  runtime.accountDeletionTimer = setInterval(run, intervalMs);
  runtime.accountDeletionTimer.unref();
  void run();
}
