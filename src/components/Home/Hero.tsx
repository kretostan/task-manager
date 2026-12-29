import OutlineButton from "@/components/UI/OutlineButton";
import PrimaryButton from "@/components/UI/PrimaryButton";
import HeroCard from "./HeroCard";

export default function Hero({ firstName }: { firstName?: string }) {
  return (
    <section className="grid w-full max-w-[1200px] items-center gap-12 py-10 md:px-8 lg:grid-cols-2 lg:gap-16 lg:py-24">
      <div className="flex min-w-0 flex-col gap-7 text-center lg:text-left">
        <h1 className="text-4xl font-bold tracking-tight text-balance wrap-anywhere sm:text-5xl lg:text-6xl">
          {firstName ? `Welcome back, ${firstName}.` : "Organize your work."}
          <span className="hero-gradient block pb-2">
            {firstName
              ? "Ready to get things done?"
              : "Amplify your productivity."}
          </span>
        </h1>
        <p className="text-lg text-text/80 md:text-xl">
          {firstName
            ? "Pick up where you left off and see what’s due next."
            : "Keep your tasks, priorities and deadlines in one place."}
        </p>
        <div className="flex flex-col items-center justify-center gap-4 text-sm font-semibold sm:flex-row lg:justify-start">
          <PrimaryButton
            href={firstName ? "/dashboard" : "/auth/register"}
            className="w-full max-w-72 px-6 py-4 sm:w-auto"
          >
            {firstName ? "Go to Dashboard" : "Get Started"}
          </PrimaryButton>
          <OutlineButton
            href="#features"
            className="w-full max-w-72 px-6 py-4 sm:w-auto"
          >
            Explore Features
          </OutlineButton>
        </div>
      </div>
      <HeroCard />
    </section>
  );
}
