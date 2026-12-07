import { createHash } from "node:crypto";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import FacebookProvider from "next-auth/providers/facebook";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { loginSchema } from "@/dto/auth";
import { connectDB } from "@/lib/database";
import {
  createOAuthUser,
  findUserByOAuthAccount,
  isOAuthProvider,
  linkOAuthAccount,
} from "@/lib/oauth-accounts";
import { User } from "@/models/user";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: String(process.env.GOOGLE_CLIENT_ID),
      clientSecret: String(process.env.GOOGLE_CLIENT_SECRET),
    }),
    FacebookProvider({
      clientId: String(process.env.FACEBOOK_CLIENT_ID),
      clientSecret: String(process.env.FACEBOOK_CLIENT_SECRET),
    }),
    GitHubProvider({
      clientId: String(process.env.AUTH_GITHUB_CLIENT_ID),
      clientSecret: String(process.env.AUTH_GITHUB_CLIENT_SECRET),
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const result = loginSchema.safeParse(credentials);
        if (!result.success) return null;

        await connectDB();
        const user = await User.findOne({ email: result.data.email });
        if (!user?.password) return null;

        const compare = await user.comparePassword(result.data.password);
        if (!compare) return null;
        if (!user.emailVerifiedAt) throw new Error("EmailNotVerified");

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          sessionVersion: user.sessionVersion ?? 0,
        };
      },
    }),
    CredentialsProvider({
      id: "verify-email",
      name: "Email verification",
      credentials: {
        token: { label: "Verification token", type: "text" },
      },
      async authorize(credentials) {
        const token = credentials?.token;
        if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;

        await connectDB();
        const tokenHash = createHash("sha256").update(token).digest("hex");
        const user = await User.findOneAndUpdate(
          {
            verificationTokenHash: tokenHash,
            verificationTokenExpiresAt: { $gt: new Date() },
            emailVerifiedAt: null,
          },
          {
            $set: { emailVerifiedAt: new Date() },
            $unset: {
              verificationTokenHash: "",
              verificationTokenExpiresAt: "",
            },
          },
          { new: true },
        );
        if (!user) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          sessionVersion: user.sessionVersion ?? 0,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (account && isOAuthProvider(account.provider)) {
        const linkedUser = await findUserByOAuthAccount({
          provider: account.provider,
          providerAccountId: account.providerAccountId,
        });
        if (!linkedUser?.emailVerifiedAt)
          throw new Error("OAuth account unavailable");
        token.sub = linkedUser._id.toString();
        token.name = linkedUser.name;
        token.email = linkedUser.email;
        token.sessionVersion = linkedUser.sessionVersion ?? 0;
      } else if (user) {
        token.sessionVersion = user.sessionVersion;
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.sub || typeof token.sessionVersion !== "number") {
        return { expires: session.expires };
      }

      await connectDB();
      const user = await User.findById(token.sub)
        .select("sessionVersion emailVerifiedAt")
        .lean()
        .exec();
      if (
        !session.user ||
        !user?.emailVerifiedAt ||
        (user.sessionVersion ?? 0) !== token.sessionVersion
      ) {
        return { expires: session.expires };
      }
      session.user.id = user._id.toString();
      return session;
    },
    async signIn({ account, user }) {
      if (
        account?.provider === "credentials" ||
        account?.provider === "verify-email"
      )
        return true;
      if (!account || !isOAuthProvider(account.provider)) return false;

      const identity = {
        provider: account.provider,
        providerAccountId: account.providerAccountId,
      };
      const linkedUser = await findUserByOAuthAccount(identity);
      const currentSession = await getServerSession(authOptions);
      const currentUserId = currentSession?.user?.id;

      if (currentUserId) {
        if (linkedUser && linkedUser._id.toString() !== currentUserId) {
          return "/auth/connect?error=already-linked";
        }
        const linked = await linkOAuthAccount(currentUserId, identity);
        return linked ? "/dashboard" : false;
      }

      if (linkedUser) return Boolean(linkedUser.emailVerifiedAt);

      try {
        const result = await createOAuthUser(identity, user);
        if (result === "created") return "/auth/verification-sent";
        if (result === "email-in-use") {
          return "/auth/login?error=OAuthAccountNotLinked";
        }
        return "/auth/login?error=OAuthEmailRequired";
      } catch {
        console.error("Error while creating OAuth account");
        return "/auth/login?error=OAuthRegistrationFailed";
      }
    },
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
};
