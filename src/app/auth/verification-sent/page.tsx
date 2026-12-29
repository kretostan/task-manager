import Link from "next/link";

export default function VerificationSentPage() {
  return (
    <div className="flex flex-col items-center gap-6 py-18 text-center">
      <h1 className="text-3xl font-semibold">Check your email</h1>
      <p>
        We sent you a verification link. Use it within 24 hours. Unverified
        accounts expire 48 hours after registration. Wait a minute before
        requesting another link.
      </p>
      <Link href="/auth/verification" className="text-primary">
        Resend verification email
      </Link>
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
