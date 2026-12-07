"use client";
import Link from "next/link";
import { type SubmitEvent, useState } from "react";

export default function Verification({
  initialEmail,
}: {
  initialEmail: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setMessage(
        response.ok
          ? "If your account requires verification, a link may be sent to your email."
          : "Unable to process your request. Please check your email and try again.",
      );
    } catch {
      setMessage("Unable to process your request. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 py-18 w-full max-w-md">
      <h1 className="text-3xl font-semibold">
        {initialEmail ? "Check your email" : "Resend verification email"}
      </h1>
      {initialEmail && (
        <p>
          We sent you a verification link. If you did not receive it, you can
          request another one below.
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="bg-background px-4 py-3 outline outline-primary/30 rounded-lg"
        />
        <button
          type="submit"
          disabled={pending}
          className="px-8 py-4 bg-primary rounded-xl disabled:opacity-50 cursor-pointer"
        >
          {pending ? "Sending..." : "Send verification link"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
