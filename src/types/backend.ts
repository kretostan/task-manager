import type { Types } from "mongoose";

export interface RegisterRequestBody {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
}

export interface UserRecord {
  provider: string;
  providerId?: string;
  name: string;
  email: string;
  password?: string;
  emailVerifiedAt?: Date | null;
  verificationTokenHash?: string;
  verificationTokenExpiresAt?: Date;
  sessionVersion?: number;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
  oauthAccounts?: {
    provider: string;
    providerAccountId: string;
  }[];
}

export interface UserMethods {
  comparePassword(password: string): Promise<boolean>;
}

export interface TaskRecord {
  title: string;
  description: string;
  priority?: string;
  status?: "in-progress" | "completed";
  dueDate?: string;
  dueTime?: string;
  user: Types.ObjectId;
}
