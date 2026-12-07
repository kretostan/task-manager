import { decode, encode } from "next-auth/jwt";

export async function createRegistrationNotice(email: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is required");

  return encode({
    secret,
    maxAge: 24 * 60 * 60,
    token: { purpose: "registration-notice", email },
  });
}

export async function registrationNoticeEmail(token?: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || !token) return null;

  try {
    const payload = await decode({ secret, token });
    return payload?.purpose === "registration-notice" &&
      typeof payload.email === "string"
      ? payload.email
      : null;
  } catch {
    return null;
  }
}
