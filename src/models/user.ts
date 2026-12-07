import bcrypt from "bcryptjs";
import { type Model, model, models, Schema } from "mongoose";
import type { UserMethods, UserRecord } from "@/types/backend";

type UserModel = Model<UserRecord, object, UserMethods>;

const userSchema = new Schema<UserRecord, UserModel, UserMethods>({
  provider: { type: String, required: true, default: "local" },
  providerId: String,
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: String,
  emailVerifiedAt: { type: Date, default: null },
  verificationTokenHash: String,
  verificationTokenExpiresAt: Date,
  sessionVersion: { type: Number, default: 0 },
  resetTokenHash: String,
  resetTokenExpiresAt: Date,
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
  { "oauthAccounts.provider": 1, "oauthAccounts.providerAccountId": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "oauthAccounts.provider": { $exists: true },
      "oauthAccounts.providerAccountId": { $exists: true },
    },
  },
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  if (!this.password) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (password: string) {
  if (!this.password) return false;
  return await bcrypt.compare(password, this.password);
};

export const User = (models.User ||
  model<UserRecord, UserModel>("User", userSchema)) as UserModel;
