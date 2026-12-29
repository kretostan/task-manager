import type { ReactNode } from "react";
import Socials from "@/components/Auth/Socials";
import Switcher from "@/components/Auth/Switcher";
import Title from "@/components/UI/Title";
import { enabledProviders } from "@/lib/env";

const oauthErrors: Record<string, string> = {
  OAuthAccountNotLinked:
    "An account with this email already exists. Sign in with your existing method and connect your account from the dashboard.",
  OAuthEmailRequired: "Your provider did not supply a valid email address.",
  OAuthRegistrationFailed: "Unable to create the account. Please try again.",
  TooManyRequests: "Too many requests. Please try again later.",
  AccessDenied: "Unable to sign in. Check that your email has been verified.",
};

const AuthCard = ({
  children,
  error,
}: {
  children: ReactNode;
  error?: string;
}) => {
  return (
    <div className="flex flex-col mb-30 bg-neutral rounded-2xl max-w-[26em] w-full overflow-hidden outline-1 outline-primary/20">
      <div className="relative flex flex-col justify-center items-center gap-10 px-8 py-10 max-w-[28em] bg-neutral gradient-auth">
        <div className="flex flex-col gap-2 text-center">
          <h1>
            <Title />
          </h1>
          <p className="text-sm text-text/60">
            Organize your work, amplify your productivity
          </p>
        </div>
        <Switcher />
        <div className="flex flex-col gap-8 w-full">
          {children}
          {error && (
            <p role="alert" className="text-sm text-red-400">
              {Object.hasOwn(oauthErrors, error)
                ? oauthErrors[error]
                : "Unable to sign in. Please try again."}
            </p>
          )}
          <Socials available={enabledProviders} />
        </div>
      </div>
    </div>
  );
};

export default AuthCard;
