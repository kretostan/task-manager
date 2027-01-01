"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 32,
        opacity: { duration: 0.16 },
      }}
    >
      {children}
    </MotionConfig>
  );
}
