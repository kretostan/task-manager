import { createHash, randomBytes } from "node:crypto";
import { isObjectIdOrHexString } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/database";
import { sendMail } from "@/lib/mail";
import { User } from "@/models/user";

export type OAuthProvider = "google" | "github" | "facebook";

export function isOAuthProvider(provider: string): provider is OAuthProvider {
  return ["google", "github", "facebook"].includes(provider);
}

type OAuthIdentity = {
  provider: OAuthProvider;
  providerAccountId: string;
};

async function prepareAccountLookup(identity: OAuthIdentity) {
  if (
    !isOAuthProvider(identity.provider) ||
    typeof identity.providerAccountId !== "string" ||
    !identity.providerAccountId ||
    identity.providerAccountId.length > 255
  ) {
    throw new Error("Invalid OAuth identity");
  }

  await connectDB();
  await User.collection.createIndex(
    { "oauthAccounts.provider": 1, "oauthAccounts.providerAccountId": 1 },
    {
      unique: true,
      partialFilterExpression: {
        "oauthAccounts.provider": { $exists: true },
        "oauthAccounts.providerAccountId": { $exists: true },
      },
    },
  );
}

export async function findUserByOAuthAccount(identity: OAuthIdentity) {
  await prepareAccountLookup(identity);
  const { provider, providerAccountId } = identity;
  return User.findOne({
    oauthAccounts: { $elemMatch: { provider, providerAccountId } },
  }).exec();
}

export async function linkOAuthAccount(
  userId: string,
  identity: OAuthIdentity,
) {
  if (!isObjectIdOrHexString(userId)) throw new Error("Invalid user ID");
  await prepareAccountLookup(identity);
  const { provider, providerAccountId } = identity;
  const account = { provider, providerAccountId };

  const result = await User.updateOne(
    {
      _id: userId,
      emailVerifiedAt: { $ne: null },
      oauthAccounts: { $not: { $elemMatch: account } },
    },
    { $push: { oauthAccounts: account } },
    { runValidators: true },
  ).exec();

  if (result.matchedCount > 0) return true;
  return Boolean(
    await User.exists({
      _id: userId,
      emailVerifiedAt: { $ne: null },
      oauthAccounts: { $elemMatch: account },
    }),
  );
}

export async function createOAuthUser(
  identity: OAuthIdentity,
  profile: { email?: string | null; name?: string | null },
) {
  const parsedEmail = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email().max(254))
    .safeParse(profile.email);
  if (!parsedEmail.success) return "email-required";

  const baseUrl = process.env.NEXTAUTH_URL;
  if (!baseUrl) throw new Error("NEXTAUTH_URL is required");
  const url = new URL("/auth/verify-email", baseUrl);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    (process.env.NODE_ENV === "production" && url.protocol !== "https:")
  ) {
    throw new Error("Invalid NEXTAUTH_URL");
  }

  await prepareAccountLookup(identity);
  await User.collection.createIndex({ email: 1 }, { unique: true });

  if (await User.exists({ email: parsedEmail.data })) return "email-in-use";

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { provider, providerAccountId } = identity;
  const user = await new User({
    name: profile.name?.trim().slice(0, 32) || "User",
    email: parsedEmail.data,
    provider,
    oauthAccounts: [{ provider, providerAccountId }],
    verificationTokenHash: tokenHash,
    verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  }).save();

  url.searchParams.set("token", token);
  try {
    await sendMail({
      to: parsedEmail.data,
      subject: "Verify your email address",
      text: `Confirm your email address using this link: ${url.toString()}\n\nThe link expires in 24 hours.`,
    });
  } catch (error) {
    await User.deleteOne({
      _id: user._id,
      emailVerifiedAt: null,
      verificationTokenHash: tokenHash,
    });
    throw error;
  }

  return "created";
}
