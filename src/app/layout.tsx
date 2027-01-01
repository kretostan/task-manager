import type { Metadata } from "next";
import "./globals.css";
import AnimatedBackground from "@/components/AnimatedBackground";
import Footer from "@/components/Footer";
import MotionProvider from "@/components/MotionProvider";

export const metadata: Metadata = {
  title: "Task Manager",
  description: "Task Manager by Jakub Kret",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex flex-col justify-center items-center min-h-screen antialiased">
        <AnimatedBackground />
        <main className="flex min-w-0 flex-1 flex-col justify-center items-center px-4 md:px-0 pt-32 w-full">
          <MotionProvider>{children}</MotionProvider>
        </main>
        <Footer />
      </body>
    </html>
  );
}
