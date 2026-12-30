"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useId, useRef, useState } from "react";

const itemClass =
  "block w-full rounded-lg px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-primary/10 focus-visible:bg-primary/10";

interface UserNavigationProps {
  user: { name: string; email: string };
}

const UserNavigation = ({ user }: UserNavigationProps) => {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const firstName = user.name.split(" ")[0];
  const firstLetter = firstName.charAt(0).toUpperCase();

  const primaryLink = pathname.startsWith("/dashboard")
    ? { href: "/", label: "Home" }
    : { href: "/dashboard", label: "Dashboard" };

  useEffect(() => {
    if (!open) return;

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative min-w-0 max-w-sm">
      <motion.button
        ref={buttonRef}
        whileTap={{ scale: 0.96 }}
        type="button"
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-label="User menu"
        onClick={() => setOpen((prev) => !prev)}
        className="flex max-w-full cursor-pointer items-center justify-center gap-3 rounded-4xl border border-transparent text-sm font-semibold outline-none transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary md:bg-neutral md:px-4 md:py-2"
      >
        <span className="hidden truncate md:block">
          Welcome back, {firstName}
        </span>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-tertiary text-lg">
          {firstLetter}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={menuId}
            initial={{ opacity: 0, scale: 0.94, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.96,
              y: -6,
              pointerEvents: "none",
              transition: { duration: 0.14 },
            }}
            className="absolute right-0 top-full z-10 mt-2 flex w-max min-w-[min(14rem,100vw-2.5rem)] max-w-[min(20rem,100vw-2.5rem)] origin-top-right flex-col gap-1 rounded-xl border border-primary/20 bg-neutral p-2 shadow-xl"
          >
            <li className="mb-1 border-b border-primary/10 px-3 pt-2 pb-4">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs opacity-50">{user.email}</p>
            </li>
            <li>
              <Link
                href={primaryLink.href}
                onClick={() => setOpen(false)}
                className={itemClass}
              >
                {primaryLink.label}
              </Link>
            </li>
            <li>
              <Link
                href="/auth/connect"
                onClick={() => setOpen(false)}
                className={itemClass}
              >
                Connect accounts
              </Link>
            </li>
            <li className="mt-1 border-t border-primary/10 pt-2">
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className={`${itemClass} text-warning-1 hover:bg-warning-1/10 focus-visible:bg-warning-1/10 cursor-pointer`}
              >
                Logout
              </button>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserNavigation;
