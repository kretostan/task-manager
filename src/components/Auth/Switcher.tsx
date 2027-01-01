"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const Switcher = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Account"
      className="flex p-1 w-full bg-background rounded-xl text-text/60 text-center"
    >
      {["/auth/login", "/auth/register"].map((href) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="py-3 w-1/2 text-sm rounded-lg aria-[current=page]:bg-linear-to-br from-primary to-secondary aria-[current=page]:text-white"
        >
          {href === "/auth/login" ? "Sign In" : "Sign Up"}
        </Link>
      ))}
    </nav>
  );
};

export default Switcher;
