"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import Login from "@/components/Auth/LoginForm";
import Socials from "@/components/Auth/Socials";
import Switcher from "@/components/Auth/Switcher";
import Title from "@/components/UI/Title";

const oauthErrors: Record<string, string> = {
  OAuthAccountNotLinked:
    "An account with this email already exists. Sign in with your existing method and connect your account from the dashboard.",
  OAuthEmailRequired: "Your provider did not supply a valid email address.",
  OAuthRegistrationFailed: "Unable to create the account. Please try again.",
  AccessDenied: "Unable to sign in. Check that your email has been verified.",
};

const LoginPage = ({ error }: { error?: string }) => {
  const { data: session } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (session?.user) router.push("/dashboard");
  }, [router, session]);

  if (session?.user) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col mb-30 bg-neutral rounded-2xl max-w-[26em] w-full overflow-hidden outline-1 outline-primary/20"
    >
      <div className="relative flex flex-col justify-center items-center gap-10 px-8 py-10 max-w-[28em] bg-neutral gradient-auth">
        <div className="flex flex-col gap-2 text-center">
          <Title />
          <p className="text-sm text-text/60">
            Organize your work, amplify your productivity
          </p>
        </div>
        <Switcher />
        <div className="flex flex-col gap-8 w-full">
          <Login />
          {error && (
            <p role="alert" className="text-sm text-red-400">
              {oauthErrors[error] ?? "Unable to sign in. Please try again."}
            </p>
          )}
          <Socials />
        </div>
      </div>
    </motion.div>
  );
};

export default LoginPage;
