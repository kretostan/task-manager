import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Title from "../UI/Title";

const Navigation = ({ children }: { children: ReactNode }) => {
  return (
    <nav className="fixed inset-x-0 top-0 flex justify-center items-center px-4 sm:px-10 py-5 h-[90px] border-b-1 border-primary/10 z-1000 backdrop-blur-lg bg-background">
      <div className="flex justify-between max-w-[1200px] w-full">
        <Link href="/" className="flex justify-center items-center gap-2">
          <Image
            src="/logo.png"
            alt="Task Manager logo"
            height={42}
            width={42}
          />
          <Title className="hidden text-3xl sm:block" />
        </Link>
        {children}
      </div>
    </nav>
  );
};

export default Navigation;
