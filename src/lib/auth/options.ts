import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import FacebookProvider from "next-auth/providers/facebook";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { loginSchema } from "@/dto/auth";
import { User } from "@/models/user";
import { connectDB } from "../database";
import { oauth } from "../env";
import { reserveLogin } from "../rate-limit";
import { getSession } from "../require-session";
import { oauthSignIn } from "./oauth-accounts";

export const authOptions: NextAuthOptions = {
  providers: [
    ...(oauth.google ? [GoogleProvider(oauth.google)] : []),
    ...(oauth.facebook ? [FacebookProvider(oauth.facebook)] : []),
    ...(oauth.github ? [GitHubProvider(oauth.github)] : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const result = loginSchema.safeParse(credentials);
        if (!result.success) return null;
        const { email, password } = result.data;
        try {
          await connectDB();
          const release = await reserveLogin(email);
          if (!release) throw new Error("TooManyRequests");
          const user = await User.findOne({ email }).select("+password");
          if (
            !user?.emailVerifiedAt ||
            user.deleting ||
            !user.password ||
            !(await user.comparePassword(password))
          )
            return null;
          await release();
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            sessionVersion: user.sessionVersion ?? 0,
          };
        } catch (error) {
          if (error instanceof Error && error.message === "TooManyRequests")
            throw error;
          // NextAuth sends authorize errors to the browser.
          console.error("Could not process password sign-in");
          throw new Error("SignInUnavailable");
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.sessionVersion = user.sessionVersion;
      return token;
    },
    async signIn({ account, user }) {
      if (account?.type === "credentials") return true;
      if (account?.type !== "oauth") return false;
      try {
        if (await getSession()) return "/account?error=expired";
        return await oauthSignIn(account, user);
      } catch {
        console.error("Error signing in with OAuth");
        return "/auth/login?error=OAuthRegistrationFailed";
      }
    },
  },
  pages: { signIn: "/auth/login", error: "/auth/login" },
};
