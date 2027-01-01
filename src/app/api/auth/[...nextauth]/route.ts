import { type NextRequest, NextResponse } from "next/server";
import NextAuth from "next-auth";
import { beginConnection, finishConnection } from "@/lib/auth/link-intent";
import { isOAuthProvider } from "@/lib/auth/oauth-accounts";
import { authOptions } from "@/lib/auth/options";
import { getSession } from "@/lib/require-session";

type Context = { params: Promise<{ nextauth: string[] }> };

async function handler(request: NextRequest, context: Context) {
  const {
    nextauth: [action, provider],
  } = await context.params;
  if (action === "session") {
    const headers = { "Cache-Control": "private, no-store" };
    try {
      const current = await getSession();
      if (!current) return NextResponse.json({}, { headers });
      // Let NextAuth handle renewal and CSRF only after the account check.
      return await NextAuth(request, context, {
        ...authOptions,
        callbacks: {
          ...authOptions.callbacks,
          session: ({ session }) => ({ ...session, user: current.user }),
        },
      });
    } catch {
      return NextResponse.json(
        { error: "Session unavailable" },
        { status: 503, headers },
      );
    }
  }
  if (isOAuthProvider(provider)) {
    const run = () => NextAuth(request, context, authOptions);
    if (action === "signin" && request.method === "POST") {
      return beginConnection(request, provider, run);
    }
    if (action === "callback" && request.method === "GET") {
      return finishConnection(request, provider, (options) =>
        NextAuth(request, context, options),
      );
    }
  }
  return NextAuth(request, context, authOptions);
}

export { handler as GET, handler as POST };
