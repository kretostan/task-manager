"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

type PrimaryButtonProps = {
  children: React.ReactNode;
  path?: string;
  className?: string;
  disabled?: boolean;
};

const PrimaryButton = ({
  children,
  path,
  className,
  disabled,
}: PrimaryButtonProps) => {
  const router = useRouter();

  return (
    <motion.button
      initial={{ y: 0 }}
      disabled={disabled}
      whileHover={{
        y: -3,
        boxShadow: "0px 10px 30px var(--primary)",
      }}
      onClick={() => path && router.push(path)}
      className={`relative md:text-base bg-linear-to-br from-primary to-secondary rounded-xl shine overflow-hidden cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </motion.button>
  );
};

export default PrimaryButton;
