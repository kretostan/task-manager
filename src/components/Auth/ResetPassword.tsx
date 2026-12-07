"use client";

import Link from "next/link";
import { type SubmitEvent, useState } from "react";
import { z } from "zod";
import { resetPasswordSchema } from "@/dto/auth";
import FormField from "./FormField";

export default function ResetPassword({ token }: { token: string }) {
  const [errors, setErrors] = useState<
    Partial<Record<"token" | "password" | "confirmPassword", string[]>>
  >({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = resetPasswordSchema.safeParse({
      token,
      password: data.get("password"),
      confirmPassword: data.get("confirmPassword"),
    });
    setMessage("");
    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      if (response.ok) setSuccess(true);
      else
        setMessage(
          "Unable to reset password. The link may be invalid or expired.",
        );
    } catch {
      setMessage("Unable to reset password. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 py-18 w-full max-w-md">
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      {success ? (
        <p role="status">
          Your password has been changed. Please sign in again.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <FormField
            name="password"
            type="password"
            isPassword
            error={errors.password?.[0]}
          >
            New password
          </FormField>
          <FormField
            name="confirmPassword"
            type="password"
            isPassword
            error={errors.confirmPassword?.[0]}
          >
            Confirm password
          </FormField>
          {(message || errors.token?.[0]) && (
            <p role="alert" className="text-red-400">
              {message || errors.token?.[0]}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="px-8 py-4 bg-primary rounded-xl disabled:opacity-50"
          >
            {pending ? "Saving..." : "Reset password"}
          </button>
        </form>
      )}
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
