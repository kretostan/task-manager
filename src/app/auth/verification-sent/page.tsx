import Link from "next/link";

export default function VerificationSentPage() {
  return (
    <div className="flex flex-col items-center gap-6 py-18 text-center">
      <h1 className="text-3xl font-semibold">Check your email</h1>
      <p>Use the verification link in your email before signing in.</p>
      <Link href="/auth/verification" className="text-primary">
        Resend verification email
      </Link>
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
