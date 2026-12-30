import type { DefaultSession } from "next-auth";

declare module "next-auth/jwt" {
  interface JWT {
    sessionVersion?: number;
  }
}

declare module "next-auth" {
  interface User {
    sessionVersion?: number;
  }

  interface Session {
    user: { id: string; name: string; email: string } & DefaultSession["user"];
  }
}
