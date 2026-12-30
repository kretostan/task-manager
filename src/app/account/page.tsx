import Link from "next/link";
import { redirect } from "next/navigation";
import AccountSettings from "@/components/Account/AccountSettings";
import Navigation from "@/components/Navigation/Navigation";
import UserNavigation from "@/components/Navigation/UserNavigation";
import { tokenSchema } from "@/dto/auth";
import { hashToken } from "@/lib/auth/tokens";
import { enabledProviders } from "@/lib/env";
import { getSession } from "@/lib/require-session";
import { User } from "@/models/user";

export const metadata = {
  title: "Account settings | TaskManager",
  referrer: "no-referrer" as const,
  robots: { index: false },
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    connected?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) {
    if (params.token)
      return (
        <p className="max-w-md text-center">
          <Link className="text-primary underline" href="/auth/login">
            Sign in
          </Link>{" "}
          to the account that requested this change, then reopen the link in
          your email.
        </p>
      );
    redirect("/auth/login");
  }
  const user = await User.findOne({
    _id: session.user.id,
    sessionVersion: session.sessionVersion,
    deleting: { $ne: true },
  })
    .select("+password")
    .lean();
  if (!user) redirect("/auth/login");
  const pending = user.accountChange;
  const token = tokenSchema.safeParse(params.token);
  const confirmation =
    token.success &&
    pending &&
    pending.hash === hashToken(token.data) &&
    pending.expiresAt.getTime() > Date.now()
      ? {
          token: token.data,
          action: pending.action,
          email: pending.email,
          provider: pending.provider,
        }
      : undefined;
  const feedback =
    params.token && !confirmation
      ? "This link has expired, was replaced or belongs to another account."
      : params.error === "already-linked"
        ? "This provider account is already connected to another user."
        : params.error
          ? "Could not connect the account. Try again."
          : params.connected === "true"
            ? "Account connected."
            : undefined;
  return (
    <>
      <Navigation>
        <UserNavigation user={session.user} />
      </Navigation>
      <AccountSettings
        key={session.user.id + (confirmation?.token ?? "")}
        user={session.user}
        hasPassword={Boolean(user.password)}
        connected={[...new Set(user.oauthAccounts?.map((a) => a.provider))]}
        available={enabledProviders}
        confirmation={confirmation}
        feedback={feedback}
      />
    </>
  );
}
