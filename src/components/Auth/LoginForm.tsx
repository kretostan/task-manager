"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { type SubmitEvent, useState } from "react";
import { z } from "zod";
import AuthMessage from "@/components/Auth/AuthMessage";
import { type LoginDto, loginSchema } from "@/dto/auth";
import PrimaryButton from "../UI/PrimaryButton";
import ForgotPassword from "./ForgotPassword";
import FormField from "./FormField";

const Login = () => {
  const [error, setError] = useState<string>("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof LoginDto, string[]>>
  >({});
  const router = useRouter();

  const handleSignIn = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;
    setError("");
    setNeedsVerification(false);
    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    const response = await signIn("credentials", {
      ...result.data,
      redirect: false,
    });
    if (!response?.ok) {
      if (response?.error === "EmailNotVerified") {
        setError("Please verify your email address before signing in.");
        setNeedsVerification(true);
      } else {
        setError("Invalid credentials");
      }
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <form
      onSubmit={handleSignIn}
      noValidate
      className="flex flex-col gap-6 w-full"
    >
      {error.length > 0 && <AuthMessage>{error}</AuthMessage>}
      {needsVerification && (
        <Link href="/auth/verification" className="text-sm text-primary">
          Resend verification email
        </Link>
      )}
      <FormField
        name="email"
        type="email"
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
      <PrimaryButton className="py-3 w-full font-semibold">
        Sign In
      </PrimaryButton>
      <ForgotPassword />
    </form>
  );
};

export default Login;
