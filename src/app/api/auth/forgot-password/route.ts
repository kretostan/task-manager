import { createHash, randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/database";
import { sendMail } from "@/lib/mail";
import { User } from "@/models/user";

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
});

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const result = requestSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Invalid email address" },
      { status: 400 },
    );
  }

  try {
    const baseUrl = process.env.NEXTAUTH_URL;
    if (!baseUrl) throw new Error("NEXTAUTH_URL is required");
    const url = new URL("/auth/reset-password", baseUrl);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:")
    ) {
      throw new Error("Invalid NEXTAUTH_URL");
    }

    await connectDB();
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const user = await User.findOneAndUpdate(
      {
        email: result.data.email,
        emailVerifiedAt: { $ne: null },
        password: { $type: "string" },
      },
      {
        $set: {
          resetTokenHash: tokenHash,
          resetTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      },
      { new: false },
    );
    if (user) {
      url.searchParams.set("token", token);
      try {
        await sendMail({
          to: result.data.email,
          subject: "Reset your password",
          text: `Reset your password using this link: ${url.toString()}\n\nThe link expires in 1 hour. If you did not request it, you can ignore this email.`,
        });
      } catch {
        await User.updateOne(
          { _id: user._id, resetTokenHash: tokenHash },
          {
            $unset: { resetTokenHash: "", resetTokenExpiresAt: "" },
          },
        );
        console.error("Error while sending password reset email");
      }
    }
    return NextResponse.json({ success: true });
  } catch {
    console.error("Error while requesting password reset");
    return NextResponse.json(
      { error: "Unable to process request" },
      { status: 500 },
    );
  }
}
