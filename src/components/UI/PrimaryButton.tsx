import Link from "next/link";

type Props = {
  children: React.ReactNode;
  className?: string;
} & ({ href: string; disabled?: never } | { href?: never; disabled?: boolean });

export default function PrimaryButton({
  children,
  href,
  className = "",
  disabled,
}: Props) {
  const classes = `relative inline-flex items-center justify-center md:text-base bg-linear-to-br from-primary to-secondary rounded-xl shine overflow-hidden cursor-pointer transition hover:shadow-[0_10px_30px_var(--primary)] motion-safe:hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed ${className}`;
  if (href !== undefined)
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  return (
    <button type="submit" className={classes} disabled={disabled}>
      {children}
    </button>
  );
}
