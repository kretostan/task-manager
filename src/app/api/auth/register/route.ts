import { type NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/dto/auth";
import { registerUser } from "@/lib/auth/registration";
import { tooManyRequests } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const result = registerSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!result.success) {
    return NextResponse.json(
      { error: "Invalid registration data" },
      { status: 400 },
    );
  }
  const { name, email } = result.data;
  try {
    const outcome = await registerUser({ name, email });
    if (outcome === "limited") return tooManyRequests();
    if (outcome === "email-in-use") {
      return NextResponse.json(
        { error: "Account with this email already exists" },
        { status: 400 },
      );
    }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    console.error("Error while registering user");
    return NextResponse.json(
      { error: "Error while registering user" },
      { status: 500 },
    );
  }
}
