import InvalidLink from "@/components/Auth/InvalidLink";
import PasswordForm from "@/components/Auth/PasswordForm";
import { tokenSchema } from "@/dto/auth";
import { activeVerification, hashToken } from "@/lib/auth/tokens";
import { connectDB } from "@/lib/database";
import { User } from "@/models/user";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const token = tokenSchema.safeParse((await searchParams).token);
  if (token.success) {
    await connectDB();
    const user = await User.findOne(activeVerification(hashToken(token.data)))
      .select("email oauthAccounts.provider")
      .lean();
    if (user) {
      const provider = user.oauthAccounts?.[0]?.provider;
      return (
        <PasswordForm
          token={token.data}
          mode={provider ? "oauth" : "activate"}
          email={user.email}
          provider={provider}
        />
      );
    }
  }
  return <InvalidLink purpose="verification" />;
}
