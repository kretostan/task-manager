import { mongo } from "mongoose";
import type { Account, User as AuthUser } from "next-auth";
import { emailSchema } from "@/dto/auth";
import { User } from "@/models/user";
import { connectDB } from "../database";
import { oauth } from "../env";
import { registerUser } from "./registration";

export function isOAuthProvider(
  provider: string,
): provider is keyof typeof oauth {
  return (
    Object.hasOwn(oauth, provider) &&
    Boolean(oauth[provider as keyof typeof oauth])
  );
}

export async function oauthSignIn(
  account: Account,
  profile: AuthUser,
  linkUserId?: string,
) {
  const { provider, providerAccountId } = account;
  if (
    !isOAuthProvider(provider) ||
    !providerAccountId ||
    providerAccountId.length > 255
  ) {
    return false;
  }
  const identity = { provider, providerAccountId };
  await connectDB();
  const accountFilter = { oauthAccounts: { $elemMatch: identity } };
  const clearExpiredIdentity = () =>
    User.deleteOne({
      ...accountFilter,
      emailVerifiedAt: null,
      activationDeadline: { $lte: new Date() },
    });
  if (linkUserId) {
    try {
      // The unique multikey index prevents linking an identity to two users.
      await User.init();
      await clearExpiredIdentity();
      const result = await User.updateOne(
        { _id: linkUserId, emailVerifiedAt: { $ne: null } },
        { $addToSet: { oauthAccounts: identity } },
        { runValidators: true },
      );
      return result.matchedCount
        ? "/auth/connect?connected=true"
        : "/auth/connect?error=failed";
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        return "/auth/connect?error=already-linked";
      }
      return "/auth/connect?error=failed";
    }
  }

  const user = await User.findOne(accountFilter)
    .select("name email emailVerifiedAt sessionVersion activationDeadline")
    .lean();
  if (user?.emailVerifiedAt) {
    // Without an adapter NextAuth passes this same profile to the JWT callback.
    profile.id = user._id.toString();
    profile.name = user.name;
    profile.email = user.email;
    profile.sessionVersion = user.sessionVersion ?? 0;
    return true;
  }
  if (user) {
    if (!user.activationDeadline || user.activationDeadline > new Date())
      return "/auth/verification";
    await clearExpiredIdentity();
  }

  const email = emailSchema.safeParse(profile.email);
  if (!email.success) return "/auth/login?error=OAuthEmailRequired";
  const result = await registerUser({
    email: email.data,
    name: profile.name?.trim().slice(0, 32) || "User",
    oauthAccounts: [identity],
  });
  if (result === "created") return "/auth/verification-sent";
  if (result === "limited") return "/auth/login?error=TooManyRequests";
  return "/auth/login?error=OAuthAccountNotLinked";
}
