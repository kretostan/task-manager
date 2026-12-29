"use client";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { z } from "zod";
import AuthMessage from "@/components/Auth/AuthMessage";
import { type RegisterDto, registerSchema } from "@/dto/auth";
import FormField from "../UI/FormField";
import PrimaryButton from "../UI/PrimaryButton";
import TermsCheckbox from "./TermsCheckbox";

const RegisterForm = () => {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegisterDto, string[]>>
  >({});
  const router = useRouter();

  const handleSignUp = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const jsonData = {
      ...Object.fromEntries(formData.entries()),
      agreeTerms: formData.get("agreeTerms") === "true",
    };
    setError("");
    const result = registerSchema.safeParse(jsonData);
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    setPending(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      if (!response.ok) {
        const body = await response.json();
        setError(body.error || "Unable to register. Please try again.");
        return;
      }
      form.reset();
      router.replace("/auth/verification-sent");
    } catch {
      setError("Unable to register. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      method="post"
      onSubmit={handleSignUp}
      noValidate
      className="flex flex-col gap-6 w-full"
    >
      {error && <AuthMessage>{error}</AuthMessage>}
      <FormField
        name="name"
        autoComplete="name"
        type="text"
        placeholder="Enter your full name"
        error={fieldErrors.name?.[0]}
      >
        Full Name
      </FormField>
      <FormField
        name="email"
        autoComplete="email"
        type="email"
        placeholder="Enter your email"
        error={fieldErrors.email?.[0]}
      >
        Email Address
      </FormField>
      <p className="text-sm text-text/70">
        We’ll email you a link to set your password. Finish signing up within 48
        hours.
      </p>
      <TermsCheckbox error={fieldErrors.agreeTerms?.[0]} />
      <PrimaryButton disabled={pending} className="py-3 w-full font-semibold">
        {pending ? "Sending..." : "Send verification link"}
      </PrimaryButton>
    </form>
  );
};

export default RegisterForm;
