import { mongo } from "mongoose";
import { User } from "@/models/user";
import type { UserRecord } from "@/types/backend";
import { connectDB } from "../database";
import { sendAuthEmail } from "../mail";
import { allowed, beginVerificationWindow } from "../rate-limit";
import { generateToken } from "./tokens";

type Registration = Pick<UserRecord, "name" | "email" | "oauthAccounts">;

export async function registerUser(data: Registration) {
  await connectDB();
  if (!(await allowed("register", data.email))) return "limited";
  await User.init();

  // Release the address even if the asynchronous TTL sweep hasn't run yet.
  await User.deleteOne({
    email: data.email,
    emailVerifiedAt: null,
    activationDeadline: { $lte: new Date() },
  });
  // A duplicate signup must not use up a pending account's resend window.
  // The unique index below still handles concurrent registrations.
  if (await User.exists({ email: data.email })) return "email-in-use";
  await beginVerificationWindow(data.email);
  const { token, hash, expiresAt } = generateToken("verification");
  const user = new User({
    ...data,
    termsAcceptedAt: data.oauthAccounts?.length ? undefined : new Date(),
    activationDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000),
    verificationTokenHash: hash,
    verificationTokenExpiresAt: expiresAt,
  });
  try {
    await user.save();
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      return "email-in-use";
    }
    throw error;
  }
  try {
    await sendAuthEmail(data.email, "verification", token);
  } catch (error) {
    await User.deleteOne({
      _id: user._id,
      emailVerifiedAt: null,
      verificationTokenHash: hash,
    });
    throw error;
  }
  return "created";
}
