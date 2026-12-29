import OutlineButton from "@/components/UI/OutlineButton";
import PrimaryButton from "@/components/UI/PrimaryButton";

const Cta = () => {
  return (
    <section className="w-full bg-linear-to-br from-primary/10 to-secondary/10">
      <div className="flex flex-col gap-8 px-4 py-24 text-center">
        <h2 className="flex flex-col title-gradient text-4xl font-bold">
          Ready to get organized?
        </h2>
        <p className="opacity-80">
          Create your free account and start managing your tasks today.
        </p>
        <div className="flex flex-col md:flex-row justify-center items-center gap-6 text-sm md:text-base font-semibold">
          <PrimaryButton
            href="/auth/register"
            className="px-7 py-4 w-full max-w-72 md:w-auto"
          >
            Create Account
          </PrimaryButton>
          <OutlineButton
            href="/auth/login"
            className="px-7 py-4 w-full max-w-72 md:w-auto"
          >
            Sign In
          </OutlineButton>
        </div>
      </div>
    </section>
  );
};

export default Cta;
