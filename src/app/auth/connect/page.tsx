import Link from "next/link";
import { redirect } from "next/navigation";
import Socials from "@/components/Auth/Socials";
import { requireSession } from "@/lib/require-session";

export default async function ConnectAccounts({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { session } = await requireSession();
  if (!session) redirect("/auth/login");
  const { error } = await searchParams;

  return (
    <div className="flex flex-col gap-6 py-18 w-full max-w-lg">
      <h1 className="text-3xl font-semibold">Connect accounts</h1>
      <p>Connect an OAuth provider to sign in with it later.</p>
      {error === "already-linked" && (
        <p role="alert" className="text-red-400">
          This provider account is already connected to another user.
        </p>
      )}
      <Socials linking />
      <Link href="/dashboard" className="text-primary">
        Back to dashboard
      </Link>
    </div>
  );
}
