import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import type { NextAuthOptions } from "next-auth";
import { decode, encode } from "next-auth/jwt";
import { serverConfig } from "../env";
import { getSession } from "../require-session";
import { oauthSignIn } from "./oauth-accounts";
import { authOptions } from "./options";

const cookie = { name: "oauth-link", path: "/api/auth/callback" };
const maxAge = 15 * 60;
const failed = "/account?error=failed";

export async function beginConnection(
  request: NextRequest,
  provider: string,
  signIn: () => Promise<Response>,
) {
  const store = await cookies();
  store.delete(cookie);
  const form = await request
    .clone()
    .formData()
    .catch(() => null);
  if (form?.get("intent") !== "connect") return signIn();
  const session = await getSession();
  if (!session)
    return NextResponse.json({ url: "/auth/login" }, { status: 401 });

  // Only bind an intent after NextAuth has checked CSRF and generated state.
  const response = await signIn();
  const result = await response
    .clone()
    .json()
    .catch(() => null);
  const state =
    result?.url && new URL(result.url, request.url).searchParams.get("state");
  if (!response.ok || !state)
    return NextResponse.json({ url: failed }, { status: 400 });
  const value = await encode({
    secret: serverConfig().NEXTAUTH_SECRET,
    salt: cookie.name,
    token: {
      sub: session.user.id,
      provider,
      state,
      sessionVersion: session.sessionVersion,
    },
    maxAge,
  });
  store.set({
    ...cookie,
    value,
    maxAge,
    httpOnly: true,
    sameSite: "lax",
    secure: serverConfig().NEXTAUTH_URL.startsWith("https:"),
  });
  return response;
}

export async function finishConnection(
  request: NextRequest,
  provider: string,
  callback: (options: NextAuthOptions) => Promise<Response>,
) {
  const intent = request.cookies.get(cookie.name)?.value;
  if (!intent) return callback(authOptions);
  (await cookies()).delete(cookie);
  const link = await decode({
    secret: serverConfig().NEXTAUTH_SECRET,
    salt: cookie.name,
    token: intent,
  }).catch(() => null);
  const response = await callback({
    ...authOptions,
    callbacks: {
      ...authOptions.callbacks,
      async signIn({ account, user }) {
        const session = await getSession();
        if (
          !session ||
          !link ||
          link.sub !== session.user.id ||
          link.sessionVersion !== session.sessionVersion ||
          link.provider !== provider ||
          account?.provider !== provider ||
          link.state !== request.nextUrl.searchParams.get("state")
        ) {
          return "/account?error=expired";
        }
        return oauthSignIn(account, user, {
          id: session.user.id,
          sessionVersion: session.sessionVersion,
        });
      },
    },
  });
  // Provider cancellation and callback failures otherwise go to the login page.
  if (!response.headers.get("location")?.startsWith("/account?")) {
    response.headers.set("location", failed);
  }
  return response;
}
