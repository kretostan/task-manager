import { redirect } from "next/navigation";
import AuthCard from "@/components/Auth/AuthCard";
import RegisterForm from "@/components/Auth/RegisterForm";
import { getSession } from "@/lib/require-session";

const RegisterPage = async () => {
  if (await getSession()) redirect("/dashboard");
  return (
    <AuthCard>
      <RegisterForm />
    </AuthCard>
  );
};

export default RegisterPage;
