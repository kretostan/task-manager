import { z } from "zod";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const passwordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters")
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "Password must not exceed 72 bytes",
  });

export const loginSchema = z.object({
  email: z
    .string()
    .transform(normalizeEmail)
    .pipe(z.string().min(1, "Enter your email")),
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter your name")
      .max(32, "Name must not exceed 32 characters"),
    email: z
      .string()
      .transform(normalizeEmail)
      .pipe(
        z
          .email("Enter a valid email address")
          .max(254, "Email must not exceed 254 characters"),
      ),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
    agreeTerms: z.literal(true, "Accept the terms to continue"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid reset link"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type LoginDto = z.input<typeof loginSchema>;
export type RegisterDto = z.input<typeof registerSchema>;
