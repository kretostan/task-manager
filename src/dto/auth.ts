import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(
    z
      .email("Enter a valid email address")
      .max(254, "Email must not exceed 254 characters"),
  );
export const emailRequestSchema = z.object({ email: emailSchema });
export const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/, "Invalid link");

export const passwordSchema = z
  .string()
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "Password must not exceed 72 bytes",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema.min(1, "Enter your password"),
});

const agreeTerms = z.literal(true, "Accept the terms to continue");

export const registerSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(32, "Name must not exceed 32 characters"),
  email: emailSchema,
  agreeTerms,
});

export const passwordLinkSchema = z
  .strictObject({
    token: tokenSchema,
    password: passwordSchema.min(
      12,
      "Password must contain at least 12 characters",
    ),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const oauthVerificationSchema = z.strictObject({
  token: tokenSchema,
  agreeTerms,
});
export const verificationSchema = z.union([
  passwordLinkSchema,
  oauthVerificationSchema,
]);

export type LoginDto = z.input<typeof loginSchema>;
export type RegisterDto = z.input<typeof registerSchema>;
