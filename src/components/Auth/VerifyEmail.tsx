"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";

export default function VerifyEmail({ token }: { token: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<
    "ready" | "pending" | "success" | "error"
  >("ready");

  const verify = async () => {
    setStatus("pending");
    try {
      const response = await signIn("verify-email", {
        token,
        redirect: false,
      });
      if (response?.ok && !response.error) {
        setStatus("success");
        await fetch("/api/auth/registration-notice", { method: "POST" }).catch(
          () => {},
        );
        router.replace("/dashboard");
        router.refresh();
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 py-18 text-center">
      <h1 className="text-3xl font-semibold">Verify your email</h1>
      {status === "success" ? (
        <>
          <p>Your email address has been verified.</p>
          <Link href="/auth/login" className="text-primary">
            Sign in
          </Link>
        </>
      ) : (
        <>
          <p>Confirm that you want to verify this email address.</p>
          {status === "error" && (
            <>
              <p role="alert" className="text-red-400">
                Unable to verify this link or sign in. If your email is already
                verified, try signing in instead.
              </p>
              <Link href="/auth/verification" className="text-primary">
                Request another verification link
              </Link>
            </>
          )}
          <button
            type="button"
            disabled={status === "pending" || !token}
            onClick={verify}
            className="px-8 py-4 bg-primary rounded-xl disabled:opacity-50"
          >
            {status === "pending" ? "Verifying..." : "Verify email"}
          </button>
        </>
      )}
    </div>
  );
}
