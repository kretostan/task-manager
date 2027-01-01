import Link from "next/link";
import type { ReactNode } from "react";

export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <article className="mb-20 flex w-full max-w-2xl flex-col gap-4 wrap-anywhere text-text [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h1]:mb-2 [&_h1]:text-4xl [&_h1]:font-bold [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold">
      <Link href="/" className="mb-5 self-start">
        ← TaskManager
      </Link>
      {children}
    </article>
  );
}
