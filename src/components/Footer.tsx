import Link from "next/link";
import Title from "./UI/Title";

const links = [
  ["Features", "/#features"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
];

export default function Footer() {
  return (
    <footer className="flex w-full max-w-[1200px] flex-col items-center gap-5 border-t border-primary/15 px-4 py-8 text-center">
      <Link href="/">
        <Title className="text-xl" />
      </Link>
      <nav
        aria-label="Footer"
        className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-text"
      >
        {links.map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className="hover:text-primary hover:underline"
          >
            {label}
          </Link>
        ))}
      </nav>
      <p className="text-sm text-text/70">
        © {new Date().getFullYear()} TaskManager. All rights reserved.
      </p>
    </footer>
  );
}
