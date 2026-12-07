"use client";

import Link from "next/link";
import { type SubmitEvent, useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setMessage(
        response.ok
          ? "If your account is eligible, a password reset link may be sent to your email."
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
      <h1 className="text-3xl font-semibold">Reset your password</h1>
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
          className="px-8 py-4 bg-primary rounded-xl disabled:opacity-50"
        >
          {pending ? "Sending..." : "Send reset link"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
