"use client";

import Link from "next/link";
import { type SubmitEvent, useState } from "react";
import { z } from "zod";
import { oauthVerificationSchema, passwordLinkSchema } from "@/dto/auth";
import FormField from "../UI/FormField";
import TermsCheckbox from "./TermsCheckbox";

type PasswordFormProps = {
  token: string;
  mode: "reset" | "activate" | "oauth";
  email?: string;
  provider?: string;
};

export default function PasswordForm({
  token,
  mode,
  email,
  provider,
}: PasswordFormProps) {
  const reset = mode === "reset";
  const oauth = mode === "oauth";
  const action = reset
    ? "Reset password"
    : oauth
      ? "Verify email"
      : "Set password and verify email";
  const [errors, setErrors] = useState<
    Partial<
      Record<"token" | "password" | "confirmPassword" | "agreeTerms", string[]>
    >
  >({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const result = oauth
      ? oauthVerificationSchema.safeParse({
          token,
          agreeTerms: data.get("agreeTerms") === "true",
        })
      : passwordLinkSchema.safeParse({
          token,
          password: data.get("password"),
          confirmPassword: data.get("confirmPassword"),
        });
    setMessage("");
    if (!result.success) {
      setErrors(z.flattenError<unknown>(result.error).fieldErrors);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const response = await fetch(
        reset ? "/api/auth/reset-password" : "/api/auth/verify-email",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(result.data),
        },
      );
      if (response.ok) setSuccess(true);
      else if (response.status === 429)
        setMessage("Too many requests. Please try again later.");
      else if (response.status === 400)
        setMessage("This link is invalid or expired.");
      else setMessage("Unable to process your request. Please try again.");
    } catch {
      setMessage("Unable to process your request. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 py-18 w-full max-w-md">
      <h1 className="text-3xl font-semibold">
        {reset ? "Choose a new password" : "Verify your email"}
      </h1>
      {success ? (
        <p role="status">
          {reset
            ? "Your password has been changed. Please sign in again."
            : "Your email has been verified. You can now sign in."}
        </p>
      ) : (
        <form
          method="post"
          onSubmit={submit}
          noValidate
          className="flex flex-col gap-4"
        >
          {!reset && (
            <p className="wrap-anywhere">
              {oauth
                ? `Confirm your ${provider} registration for ${email}.`
                : `Create a password for ${email}.`}
            </p>
          )}
          {oauth ? (
            <TermsCheckbox error={errors.agreeTerms?.[0]} />
          ) : (
            <>
              <p className="text-sm text-text/70">
                Use at least 12 characters (up to 72 bytes).
              </p>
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
            </>
          )}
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
            {pending ? "Saving..." : action}
          </button>
        </form>
      )}
      {!success && (
        <Link
          href={reset ? "/auth/forgot-password" : "/auth/verification"}
          className="text-primary"
        >
          Request another link
        </Link>
      )}
      <Link href="/auth/login" className="text-primary">
        Back to sign in
      </Link>
    </div>
  );
}
