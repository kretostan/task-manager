import { z } from "zod";
import { emailSchema, passwordSchema, tokenSchema } from "./auth";

export const invalidConfirmation =
  "This confirmation link is invalid or expired.";

export type AccountFields = Partial<
  Record<"email" | "currentPassword" | "password" | "confirmPassword", string[]>
>;

const required = (message: string) =>
  z.string({ error: message }).min(1, message);

const accountSchema = z
  .discriminatedUnion("action", [
    z.strictObject({
      action: z.literal("password"),
      currentPassword: required("Enter your current password.").pipe(
        passwordSchema,
      ),
      password: required("Enter a new password.").pipe(
        passwordSchema.min(12, "Password must contain at least 12 characters."),
      ),
      confirmPassword: required("Confirm your new password."),
    }),
    z.strictObject({
      action: z.literal("email"),
      email: z
        .string({ error: "Enter your new email address." })
        .trim()
        .min(1, "Enter your new email address.")
        .pipe(emailSchema),
    }),
    z.strictObject({ action: z.literal("delete") }),
    z.strictObject({
      action: z.literal("disconnect"),
      provider: z.enum(["google", "facebook", "github"]),
    }),
    z.strictObject({ action: z.literal("confirm"), token: tokenSchema }),
  ])
  .refine(
    (data) =>
      data.action !== "password" ||
      !data.confirmPassword ||
      !data.password ||
      data.password === data.confirmPassword,
    {
      path: ["confirmPassword"],
      message: "Passwords do not match.",
    },
  )
  .refine(
    (data) =>
      data.action !== "password" ||
      !data.password ||
      data.currentPassword !== data.password,
    {
      path: ["password"],
      message: "Choose a different password.",
    },
  );

export function validateAccount(input: unknown, currentEmail: string) {
  const result = accountSchema.safeParse(input);
  if (!result.success) {
    const fieldErrors: Record<string, string[] | undefined> = z.flattenError(
      result.error,
    ).fieldErrors;
    const fields: AccountFields = {};
    for (const name of [
      "email",
      "currentPassword",
      "password",
      "confirmPassword",
    ] as const) {
      if (fieldErrors[name]) fields[name] = fieldErrors[name];
    }
    if (Object.keys(fields).length)
      return {
        success: false as const,
        error: "Check the highlighted fields.",
        fields,
      };
    const error = fieldErrors.token
      ? invalidConfirmation
      : fieldErrors.provider
        ? "Choose a valid sign-in provider."
        : "Invalid account request.";
    return { success: false as const, error };
  }
  if (result.data.action === "email" && result.data.email === currentEmail) {
    const error = "Enter a different email address.";
    return { success: false as const, error, fields: { email: [error] } };
  }
  return result;
}
