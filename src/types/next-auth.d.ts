import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    sessionVersion?: number;
  }

  interface Session {
    user: {
      id: string;
      name?: string;
      email?: string;
      image?: string;
    } & DefaultSession["user"];
  }
}
