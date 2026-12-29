import Link from "next/link";

type Props = {
  children: React.ReactNode;
  className?: string;
} & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

export default function OutlineButton({
  children,
  href,
  onClick,
  className = "",
}: Props) {
  const classes = `relative inline-flex items-center justify-center md:text-base bg-background outline-2 outline-primary/30 hover:outline-primary rounded-xl shine overflow-hidden cursor-pointer transition hover:bg-primary/10 motion-safe:hover:-translate-y-0.5 ${className}`;
  if (href !== undefined)
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  return (
    <button type="button" className={classes} onClick={onClick}>
      {children}
    </button>
  );
}
