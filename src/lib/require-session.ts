import { isObjectIdOrHexString } from "mongoose";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { User } from "@/models/user";
import { finishDeletion } from "./auth/delete-account";
import { ownerHeader, sessionChanged } from "./dashboard-session";
import { connectDB } from "./database";
import { serverConfig } from "./env";

export async function getSession() {
  const cookie = (await headers()).get("cookie");
  if (!cookie) return null;
  const { NEXTAUTH_URL, NEXTAUTH_SECRET } = serverConfig();
  // Only accept the browser session cookie, including NextAuth's chunked cookies.
  const token = await getToken({
    req: new NextRequest(NEXTAUTH_URL, { headers: { cookie } }),
    secret: NEXTAUTH_SECRET,
  });
  if (
    !token?.sub ||
    !isObjectIdOrHexString(token.sub) ||
    typeof token.exp !== "number" ||
    typeof token.sessionVersion !== "number"
  )
    return null;

  // Keep database failures outside NextAuth's invalid-token catch block.
  await connectDB();
  const user = await User.findById(token.sub)
    .select("name email sessionVersion emailVerifiedAt deleting")
    .lean();
  if (user?.deleting) {
    // Resume an already confirmed deletion if a previous cleanup was interrupted.
    await finishDeletion(token.sub);
    return null;
  }
  if (
    !user?.emailVerifiedAt ||
    (user.sessionVersion ?? 0) !== token.sessionVersion ||
    !user.name?.trim() ||
    !user.email?.trim()
  )
    return null;
  return {
    user: { id: token.sub, name: user.name.trim(), email: user.email.trim() },
    sessionVersion: token.sessionVersion,
    expires: new Date(token.exp * 1000).toISOString(),
  };
}

export async function requireSession(request?: Request) {
  try {
    const session = await getSession();
    const expected = request?.headers.get(ownerHeader);
    if (session && expected != null && expected !== session.user.id) {
      return {
        session: null,
        response: NextResponse.json(
          { error: "Account changed" },
          {
            status: sessionChanged,
            headers: { "Cache-Control": "private, no-store" },
          },
        ),
      };
    }
    if (session) return { session, response: null };
    return {
      session: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  } catch {
    console.error("Could not check the current session");
    return {
      session: null,
      response: NextResponse.json(
        { error: "Session unavailable" },
        { status: 503 },
      ),
    };
  }
}
