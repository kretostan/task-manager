import InvalidLink from "@/components/Auth/InvalidLink";
import PasswordForm from "@/components/Auth/PasswordForm";
import { tokenSchema } from "@/dto/auth";
import { activeReset, hashToken } from "@/lib/auth/tokens";
import { connectDB } from "@/lib/database";
import { User } from "@/models/user";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const token = tokenSchema.safeParse((await searchParams).token);
  if (token.success) {
    await connectDB();
    if (await User.exists(activeReset(hashToken(token.data)))) {
      return <PasswordForm mode="reset" token={token.data} />;
    }
  }
  return <InvalidLink purpose="reset" />;
}
