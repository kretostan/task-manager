import { NextResponse } from "next/server";
import { emailRequestSchema } from "@/dto/auth";
import { User } from "@/models/user";
import { connectDB } from "../database";
import { sendAuthEmail } from "../mail";
import { allowed, tooManyRequests } from "../rate-limit";
import { generateToken, type TokenPurpose } from "./tokens";

export async function requestAuthLink(request: Request, purpose: TokenPurpose) {
  const result = emailRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!result.success) {
    return NextResponse.json(
      { error: "Invalid email address" },
      { status: 400 },
    );
  }
  const { email } = result.data;
  try {
    await connectDB();
    if (!(await allowed(purpose, email))) return tooManyRequests();
    const { token, hash, expiresAt } = generateToken(purpose);
    const hashKey = `${purpose}TokenHash` as const;
    const expiryKey = `${purpose}TokenExpiresAt` as const;
    const eligibility =
      purpose === "reset"
        ? {
            deleting: { $ne: true },
            emailVerifiedAt: { $ne: null },
            password: { $type: "string" },
          }
        : {
            emailVerifiedAt: null,
            activationDeadline: { $gt: new Date() },
            verificationTokenHash: { $exists: true },
          };
    const previous = await User.findOneAndUpdate(
      { email, ...eligibility },
      { $set: { [hashKey]: hash, [expiryKey]: expiresAt } },
      { new: false },
    )
      .select(`${hashKey} ${expiryKey}`)
      .lean();

    if (previous) {
      try {
        await sendAuthEmail(email, purpose, token);
      } catch {
        // A later request or a successful redemption must win over rollback.
        await User.updateOne(
          { _id: previous._id, [hashKey]: hash },
          previous[hashKey] && previous[expiryKey]
            ? {
                $set: {
                  [hashKey]: previous[hashKey],
                  [expiryKey]: previous[expiryKey],
                },
              }
            : { $unset: { [hashKey]: "", [expiryKey]: "" } },
        );
        console.error(`Error sending ${purpose} email`);
      }
    }
    return NextResponse.json({ success: true });
  } catch {
    console.error(`Error requesting ${purpose} email`);
    return NextResponse.json(
      { error: "Unable to process request" },
      { status: 500 },
    );
  }
}
