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
  const body: { email: string } = await request.json().catch(() => null);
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
    const url = new URL("/auth/verify-email", baseUrl);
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
        emailVerifiedAt: null,
        verificationTokenHash: { $exists: true },
      },
      {
        $set: {
          verificationTokenHash: tokenHash,
          verificationTokenExpiresAt: new Date(
            Date.now() + 24 * 60 * 60 * 1000,
          ),
        },
      },
      { new: false },
    ).exec();

    if (user) {
      url.searchParams.set("token", token);
      try {
        console.log("Wysyłam...", "\n");
        await sendMail({
          to: result.data.email,
          subject: "Verify your email address",
          text: `Confirm your email address using this link: ${url.toString()}\n\nThe link expires in 24 hours. \nThis new link replaces any previous verification links.`,
          html: `Confirm your email address using this link: <a href="${url.toString()}">Activate</a>\n\nThe link expires in 24 hours. \nThis new link replaces any previous verification links.`,
        });
      } catch {
        await User.updateOne(
          {
            _id: user._id,
            emailVerifiedAt: null,
            verificationTokenHash: tokenHash,
          },
          {
            $set: {
              verificationTokenHash: user.verificationTokenHash,
              verificationTokenExpiresAt: user.verificationTokenExpiresAt,
            },
          },
        );
        console.error("Error while sending verification email");
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    console.error("Error while requesting verification email");
    return NextResponse.json(
      { error: "Unable to process request" },
      { status: 500 },
    );
  }
}
