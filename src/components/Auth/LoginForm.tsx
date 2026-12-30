"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { type SubmitEvent, useState } from "react";
import { z } from "zod";
import AuthMessage from "@/components/Auth/AuthMessage";
import { type LoginDto, loginSchema } from "@/dto/auth";
import FormField from "../UI/FormField";
import PrimaryButton from "../UI/PrimaryButton";

const LoginForm = () => {
  const [error, setError] = useState<string>("");
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof LoginDto, string[]>>
  >({});
  const router = useRouter();

  const handleSignIn = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setError("");
    const result = loginSchema.safeParse(Object.fromEntries(form));
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    setPending(true);
    try {
      const response = await signIn("credentials", {
        ...result.data,
        redirect: false,
        callbackUrl: "/dashboard",
      });
      if (
        response?.ok &&
        !response.error &&
        response.url &&
        new URL(response.url, window.location.origin).pathname === "/dashboard"
      ) {
        router.replace("/dashboard");
        router.refresh();
      } else if (response?.error === "TooManyRequests") {
        setError("Too many attempts. Please try again later.");
      } else if (response?.error === "CredentialsSignin") {
        setError("Invalid email or password.");
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      method="post"
      onSubmit={handleSignIn}
      noValidate
      className="flex flex-col gap-6 w-full"
    >
      {error.length > 0 && <AuthMessage>{error}</AuthMessage>}
      <FormField
        name="email"
        type="email"
        autoComplete="username"
        placeholder="Enter your email"
        error={fieldErrors.email?.[0]}
      >
        Email Address
      </FormField>
      <FormField
        name="password"
        type="password"
        placeholder="Enter your password"
        isPassword={true}
        autoComplete="current-password"
        error={fieldErrors.password?.[0]}
      >
        Password
      </FormField>
      <PrimaryButton disabled={pending} className="py-3 w-full font-semibold">
        {pending ? "Signing in..." : "Sign In"}
      </PrimaryButton>
      <div className="flex flex-wrap justify-between gap-3 text-sm text-primary">
        <Link href="/auth/forgot-password">Forgot your password?</Link>
        <Link href="/auth/verification">Resend verification email</Link>
      </div>
    </form>
  );
};

export default LoginForm;
