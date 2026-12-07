import { createHash, randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/dto/auth";
import { connectDB } from "@/lib/database";
import { sendMail } from "@/lib/mail";
import { createRegistrationNotice } from "@/lib/registration-notice";
import { User } from "@/models/user";

export const POST = async (req: NextRequest) => {
  try {
    const body: unknown = await req.json().catch(() => null);
    const result = registerSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: "Invalid registration data" },
        { status: 400 },
      );
    }

    const { name, email, password } = result.data;
    const baseUrl = process.env.NEXTAUTH_URL;
    if (!baseUrl) throw new Error("NEXTAUTH_URL is required");
    const verificationUrl = new URL("/auth/verify-email", baseUrl);
    if (
      !["http:", "https:"].includes(verificationUrl.protocol) ||
      (process.env.NODE_ENV === "production" &&
        verificationUrl.protocol !== "https:")
    ) {
      throw new Error("Invalid NEXTAUTH_URL");
    }
    await connectDB();

    const isUser = await User.findOne({ email: email });
    if (isUser) {
      return NextResponse.json(
        { success: false, error: "Account with this email already exists" },
        { status: 400 },
      );
    }

    const notice = await createRegistrationNotice(email);
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    verificationUrl.searchParams.set("token", token);
    const user = await new User({
      name,
      email,
      password,
      provider: "local",
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    }).save();
    try {
      await sendMail({
        to: email,
        subject: "Verify your email address",
        text: `Confirm your email address using this link: ${verificationUrl.toString()}\n\nThe link expires in 24 hours.`,
      });
    } catch (error) {
      await User.deleteOne({
        _id: user._id,
        emailVerifiedAt: null,
        verificationTokenHash: tokenHash,
      });
      throw error;
    }
    const response = NextResponse.json({ success: true }, { status: 201 });
    response.cookies.set("registration-notice", notice, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000 &&
      "keyPattern" in error &&
      typeof error.keyPattern === "object" &&
      error.keyPattern !== null &&
      "email" in error.keyPattern
    ) {
      return NextResponse.json(
        { success: false, error: "Unable to create account" },
        { status: 400 },
      );
    }

    console.log("\n", error, "\n");
    console.error("Error while registering user");
    return NextResponse.json(
      { error: "Error while registering user" },
      { status: 500 },
    );
  }
};
