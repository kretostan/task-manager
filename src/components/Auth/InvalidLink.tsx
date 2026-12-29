import Link from "next/link";
import type { TokenPurpose } from "@/lib/auth/tokens";

export default function InvalidLink({ purpose }: { purpose: TokenPurpose }) {
  const reset = purpose === "reset";
  return (
    <div className="flex flex-col gap-6 text-center max-w-md">
      <h1 className="text-3xl font-semibold">Link unavailable</h1>
      <p role="alert">
        This {reset ? "password reset" : "verification"} link is invalid,
        expired or already used.
      </p>
      <Link
        href={reset ? "/auth/forgot-password" : "/auth/verification"}
        className="text-primary"
      >
        Request another link
      </Link>
      {!reset && (
        <p>
          Signed up more than 48 hours ago without verifying?{" "}
          <Link href="/auth/register" className="text-primary">
            Register again
          </Link>
          .
        </p>
      )}
      <Link href="/auth/login" className="text-primary">
        Sign in
      </Link>
    </div>
  );
}
