import LoginPage from "@/components/Auth/LoginPage";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { error } = await searchParams;

  return <LoginPage error={typeof error === "string" ? error : undefined} />;
}
