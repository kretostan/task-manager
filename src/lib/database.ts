import mongoose from "mongoose";
import { serverConfig } from "./env";

// Share the initial connection across route bundles and development reloads.
const db = globalThis as typeof globalThis & {
  taskManagerConnection?: Promise<typeof mongoose>;
};

export function connectDB() {
  // After first connection the driver recovers from outages on its own.
  db.taskManagerConnection ??= mongoose
    .connect(serverConfig().MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    })
    .catch((error) => {
      db.taskManagerConnection = undefined;
      throw error;
    });
  return db.taskManagerConnection;
}
