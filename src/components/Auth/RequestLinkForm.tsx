"use client";
import Link from "next/link";
import { type SubmitEvent, useState } from "react";

export default function RequestLinkForm({
  purpose,
}: {
  purpose: "verification" | "reset";
}) {
  const verification = purpose === "verification";
  const endpoint = verification
    ? "/api/auth/resend-verification"
    : "/api/auth/forgot-password";
  const successMessage = verification
    ? "If your account requires verification, a link may be sent to your email."
    : "If your account is eligible, a password reset link may be sent to your email.";
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setMessage(
        response.status === 429
          ? "Too many requests. Please try again later."
          : response.ok
            ? successMessage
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
        {verification ? "Email verification required" : "Reset your password"}
      </h1>
      {verification && (
        <p>
          Use your latest verification email or request a new link below. If 48
          hours have passed since you signed up without verifying,{" "}
          <Link className="text-primary" href="/auth/register">
            register again
          </Link>
          .
        </p>
      )}
      <form method="post" onSubmit={submit} className="flex flex-col gap-4">
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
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
          {pending
            ? "Sending..."
            : verification
              ? "Resend verification email"
              : "Send reset link"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
