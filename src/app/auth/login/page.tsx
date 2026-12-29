import { redirect } from "next/navigation";
import AuthCard from "@/components/Auth/AuthCard";
import LoginForm from "@/components/Auth/LoginForm";
import { getSession } from "@/lib/require-session";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  if (await getSession()) redirect("/dashboard");
  const { error } = await searchParams;

  return (
    <AuthCard error={typeof error === "string" ? error : undefined}>
      <LoginForm />
    </AuthCard>
  );
}
