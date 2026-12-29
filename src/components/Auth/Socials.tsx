"use client";

import Image from "next/image";
import { signIn } from "next-auth/react";
import { useState } from "react";

const providers = [
  { id: "google", name: "Google", size: 14 },
  { id: "facebook", name: "Facebook", size: 18 },
  { id: "github", name: "GitHub", size: 18 },
];

const Socials = ({
  available,
  linking = false,
}: {
  available: string[];
  linking?: boolean;
}) => {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const enabled = providers.filter((provider) =>
    available.includes(provider.id),
  );
  if (!enabled.length) return linking ? <p>No providers available.</p> : null;

  const start = async (provider: string) => {
    setPending(true);
    setError(false);
    try {
      await signIn(provider, {
        callbackUrl: "/dashboard",
        intent: linking ? "connect" : "login",
      });
    } catch {
      setError(true);
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {!linking && (
        <p className="text-center text-sm text-text/60">Or continue with</p>
      )}
      <div className="flex flex-col sm:flex-row gap-3 w-full">
        {enabled.map((provider) => (
          <button
            key={provider.id}
            type="button"
            className="flex flex-1 justify-center gap-3 py-3 bg-background rounded-xl border-1 border-transparent text-sm cursor-pointer transition hover:border-primary motion-safe:hover:-translate-y-0.5 disabled:opacity-50"
            disabled={pending}
            onClick={() => start(provider.id)}
          >
            <Image
              src={`/icons/${provider.id}.svg`}
              alt=""
              height={provider.size}
              width={provider.size}
            />
            {linking ? `Connect ${provider.name}` : provider.name}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert">Unable to reach the provider. Please try again.</p>
      )}
    </div>
  );
};

export default Socials;
