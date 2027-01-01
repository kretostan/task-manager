"use client";

import { useRouter } from "next/navigation";
import OutlineButton from "@/components/UI/OutlineButton";
import PrimaryButton from "@/components/UI/PrimaryButton";

export default function NotFound() {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center gap-10 py-18 w-full">
      <div className="flex flex-col items-center gap-8 max-w-175 text-5xl text-center">
        <p className="text-8xl sm:text-9xl shimmer-text font-bold">404</p>
        <h1 className="font-bold">Oops! Page Not Found</h1>
        <p className="text-text/70 text-xl">
          The page you&apos;re looking for seems to have wandered off into the
          task void. Don&apos;t worry, we&apos;ll help you find your way back!
        </p>
      </div>
      <div className="grid gap-5 max-w-137.5 w-full sm:grid-cols-3">
        <PrimaryButton href="/" className="py-4">
          🏠 Go Home
        </PrimaryButton>
        <OutlineButton onClick={() => router.back()} className="py-4">
          ← Go Back
        </OutlineButton>
        <OutlineButton href="/dashboard" className="py-4">
          📊 Dashboard
        </OutlineButton>
      </div>
    </div>
  );
}
