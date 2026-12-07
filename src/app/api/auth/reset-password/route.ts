import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { type NextRequest, NextResponse } from "next/server";
import { resetPasswordSchema } from "@/dto/auth";
import { connectDB } from "@/lib/database";
import { User } from "@/models/user";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const result = resetPasswordSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: "Invalid reset data" }, { status: 400 });
  }

  try {
    const tokenHash = createHash("sha256")
      .update(result.data.token)
      .digest("hex");
    const passwordHash = await bcrypt.hash(result.data.password, 10);
    await connectDB();
    const update = await User.updateOne(
      {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: new Date() },
        emailVerifiedAt: { $ne: null },
      },
      {
        $set: { password: passwordHash },
        $unset: { resetTokenHash: "", resetTokenExpiresAt: "" },
        $inc: { sessionVersion: 1 },
      },
    );
    if (!update.matchedCount) {
      return NextResponse.json(
        { error: "Invalid or expired link" },
        { status: 400 },
      );
    }
    return NextResponse.json({ success: true });
  } catch {
    console.error("Error while resetting password");
    return NextResponse.json(
      { error: "Unable to reset password" },
      { status: 500 },
    );
  }
}
