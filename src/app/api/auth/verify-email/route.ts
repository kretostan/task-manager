import { NextResponse } from "next/server";
import { verificationSchema } from "@/dto/auth";
import { activeVerification, hashToken } from "@/lib/auth/tokens";
import { connectDB } from "@/lib/database";
import { allowed, tooManyRequests } from "@/lib/rate-limit";
import { hashPassword, User } from "@/models/user";

function invalidLink() {
  return NextResponse.json(
    { error: "Invalid or expired link" },
    { status: 400 },
  );
}

export async function POST(request: Request) {
  const result = verificationSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!result.success) return invalidLink();
  const data = result.data;
  const hash = hashToken(data.token);
  try {
    await connectDB();
    if (!(await allowed("verify-email", hash))) return tooManyRequests();
    // The stored identity decides whether a password is required.
    const filter = () => ({
      ...activeVerification(hash),
      "oauthAccounts.0": { $exists: !("password" in data) },
    });
    const fields: { password?: string; termsAcceptedAt?: Date } = {};
    if ("password" in data) {
      if (!(await User.exists(filter()))) return invalidLink();
      fields.password = await hashPassword(data.password);
    } else {
      fields.termsAcceptedAt = new Date();
    }
    const update = await User.updateOne(filter(), {
      $set: { ...fields, emailVerifiedAt: new Date() },
      $unset: {
        verificationTokenHash: "",
        verificationTokenExpiresAt: "",
        activationDeadline: "",
      },
    });
    if (!update.matchedCount) return invalidLink();
    return NextResponse.json({ success: true });
  } catch {
    console.error("Could not verify the email address");
    return NextResponse.json(
      { error: "Verification unavailable" },
      { status: 503 },
    );
  }
}
