import { type NextRequest, NextResponse } from "next/server";
import { passwordLinkSchema } from "@/dto/auth";
import { activeReset, hashToken } from "@/lib/auth/tokens";
import { connectDB } from "@/lib/database";
import { allowed, tooManyRequests } from "@/lib/rate-limit";
import { hashPassword, User } from "@/models/user";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const result = passwordLinkSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: "Invalid reset data" }, { status: 400 });
  }

  try {
    await connectDB();
    const tokenHash = hashToken(result.data.token);
    if (!(await allowed("reset-password", tokenHash))) return tooManyRequests();
    if (!(await User.exists(activeReset(tokenHash)))) {
      return NextResponse.json(
        { error: "Invalid or expired link" },
        { status: 400 },
      );
    }
    const passwordHash = await hashPassword(result.data.password);
    const update = await User.updateOne(activeReset(tokenHash), {
      $set: { password: passwordHash },
      $unset: {
        resetTokenHash: "",
        resetTokenExpiresAt: "",
        accountChange: "",
      },
      $inc: { sessionVersion: 1 },
    });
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
