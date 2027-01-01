import type { Types } from "mongoose";
import type { CreateTaskDto, TaskStatus } from "@/dto/task";

export interface UserRecord {
  name: string;
  email: string;
  password?: string;
  emailVerifiedAt?: Date | null;
  termsAcceptedAt?: Date;
  activationDeadline?: Date;
  verificationTokenHash?: string;
  verificationTokenExpiresAt?: Date;
  sessionVersion?: number;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
  deleting?: boolean;
  accountChange?: {
    action: "email" | "verifyEmail" | "delete" | "disconnect";
    hash: string;
    expiresAt: Date;
    email?: string;
    provider?: string;
  };
  oauthAccounts?: {
    provider: string;
    providerAccountId: string;
  }[];
}

export interface UserMethods {
  comparePassword(password: string): Promise<boolean>;
}

export interface TaskRecord extends CreateTaskDto {
  status: TaskStatus;
  user: Types.ObjectId;
  completedAt?: Date;
  deletedAt?: Date;
}
