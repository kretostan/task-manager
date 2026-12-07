"use client";
import axios from "axios";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { z } from "zod";
import AuthMessage from "@/components/Auth/AuthMessage";
import { type RegisterDto, registerSchema } from "@/dto/auth";
import PrimaryButton from "../UI/PrimaryButton";
import Checkbox from "./Checkbox";
import FormField from "./FormField";

const Form = () => {
  const [isValid, setIsValid] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegisterDto, string[]>>
  >({});
  const router = useRouter();

  const handleSignUp = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const jsonData = {
      ...Object.fromEntries(formData.entries()),
      agreeTerms: formData.get("agreeTerms") === "true",
    };
    setIsValid(null);
    const result = registerSchema.safeParse(jsonData);
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    try {
      const response = await axios.post("/api/auth/register", result.data);
      if (response.status === 201) {
        form.reset();
        router.push("/auth/verification");
        router.refresh();
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMessage = error.response?.data?.error;
        setIsValid(errorMessage);
      } else {
        setIsValid("Unexpected error occurred.");
      }
    }
  };

  return (
    <form
      onSubmit={handleSignUp}
      noValidate
      className="flex flex-col gap-6 w-full"
    >
      {isValid !== null && <AuthMessage>{isValid}</AuthMessage>}
      <FormField
        name="name"
        type="text"
        placeholder="Enter your full name"
        error={fieldErrors.name?.[0]}
      >
        Full Name
      </FormField>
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
        placeholder="Create a password"
        isPassword={true}
        error={fieldErrors.password?.[0]}
      >
        Password
      </FormField>
      <FormField
        name="confirmPassword"
        type="password"
        placeholder="Confirm your password"
        isPassword={true}
        error={fieldErrors.confirmPassword?.[0]}
      >
        Confirm Password
      </FormField>
      <Checkbox name="agreeTerms" error={fieldErrors.agreeTerms?.[0]}>
        I agree to the Terms of Service and Privacy Policy
      </Checkbox>
      <PrimaryButton className="py-3 w-full font-semibold">
        Create Account
      </PrimaryButton>
    </form>
  );
};

export default Form;
