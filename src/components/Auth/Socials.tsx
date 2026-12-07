"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { getProviders, signIn } from "next-auth/react";
import { useEffect, useState } from "react";

const providers = [
  { id: "google", name: "Google", size: 14 },
  { id: "facebook", name: "Facebook", size: 18 },
  { id: "github", name: "GitHub", size: 18 },
];

const Socials = ({ linking = false }: { linking?: boolean }) => {
  const [available, setAvailable] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void getProviders()
      .then((result) => {
        if (active && result) setAvailable(Object.keys(result));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const enabled = providers.filter((provider) =>
    available.includes(provider.id),
  );
  if (!enabled.length) return null;

  return (
    <div className="flex flex-col gap-3 w-full">
      {!linking && (
        <p className="text-center text-sm text-text/60">Or continue with</p>
      )}
      <div className="flex flex-col sm:flex-row gap-3 w-full">
        {enabled.map((provider) => (
          <motion.button
            key={provider.id}
            type="button"
            initial={{ y: 0 }}
            whileHover={{
              y: -3,
              borderColor: "var(--primary)",
              transition: { type: "spring" },
            }}
            className="flex flex-1 justify-center gap-3 py-3 bg-background rounded-xl border-1 border-transparent text-sm cursor-pointer"
            onClick={() => signIn(provider.id, { callbackUrl: "/dashboard" })}
          >
            <Image
              src={`/icons/${provider.id}.svg`}
              alt=""
              height={provider.size}
              width={provider.size}
            />
            {linking ? `Connect ${provider.name}` : provider.name}
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default Socials;
