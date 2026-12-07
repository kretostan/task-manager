import { createHash } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/database";
import { User } from "@/models/user";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  if (
    typeof body !== "object" ||
    body === null ||
    !("token" in body) ||
    typeof body.token !== "string" ||
    !/^[a-f0-9]{64}$/.test(body.token)
  ) {
    return NextResponse.json(
      { error: "Invalid or expired link" },
      { status: 400 },
    );
  }

  try {
    await connectDB();
    const tokenHash = createHash("sha256").update(body.token).digest("hex");
    const result = await User.updateOne(
      {
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: { $gt: new Date() },
        emailVerifiedAt: null,
      },
      {
        $set: { emailVerifiedAt: new Date() },
        $unset: { verificationTokenHash: "", verificationTokenExpiresAt: "" },
      },
    );
    if (!result.matchedCount) {
      return NextResponse.json(
        { error: "Invalid or expired link" },
        { status: 400 },
      );
    }
    return NextResponse.json({ success: true });
  } catch {
    console.error("Error while verifying email");
    return NextResponse.json(
      { error: "Unable to verify email" },
      { status: 500 },
    );
  }
}
