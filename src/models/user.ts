import bcrypt from "bcryptjs";
import { type Model, model, models, Schema } from "mongoose";
import type { UserMethods, UserRecord } from "@/types/backend";

type UserModel = Model<UserRecord, object, UserMethods>;

const userSchema = new Schema<UserRecord, UserModel, UserMethods>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, select: false },
  emailVerifiedAt: { type: Date, default: null },
  termsAcceptedAt: Date,
  activationDeadline: Date,
  verificationTokenHash: String,
  verificationTokenExpiresAt: Date,
  sessionVersion: { type: Number, default: 0 },
  resetTokenHash: String,
  resetTokenExpiresAt: Date,
  deleting: Boolean,
  accountChange: {
    type: new Schema(
      {
        action: {
          type: String,
          required: true,
          enum: ["email", "verifyEmail", "delete", "disconnect"],
        },
        hash: { type: String, required: true },
        expiresAt: { type: Date, required: true },
        email: String,
        provider: String,
      },
      { _id: false },
    ),
  },
  oauthAccounts: {
    type: [
      {
        _id: false,
        provider: { type: String, required: true },
        providerAccountId: { type: String, required: true },
      },
    ],
    default: [],
  },
});

userSchema.index(
  { deleting: 1 },
  { partialFilterExpression: { deleting: true } },
);
userSchema.index({ verificationTokenHash: 1 }, { sparse: true });
userSchema.index({ resetTokenHash: 1 }, { sparse: true });
userSchema.index(
  { activationDeadline: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { emailVerifiedAt: null } },
);

userSchema.index(
  { "oauthAccounts.provider": 1, "oauthAccounts.providerAccountId": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "oauthAccounts.provider": { $exists: true },
      "oauthAccounts.providerAccountId": { $exists: true },
    },
  },
);

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

userSchema.methods.comparePassword = async function (password: string) {
  if (!this.password) return false;
  return bcrypt.compare(password, this.password);
};

export const User =
  (models.User as UserModel) ||
  model<UserRecord, UserModel>("User", userSchema);
