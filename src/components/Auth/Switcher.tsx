import { usePathname, useRouter } from "next/navigation";

const Switcher = () => {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="p-1 w-full bg-background rounded-xl text-text/60">
      <button
        type="button"
        onClick={() => router.push("/auth/login")}
        className={`py-3 w-1/2 text-sm rounded-lg cursor-pointer ${pathname === "/auth/login" && "bg-linear-to-br from-primary to-secondary text-white"}`}
      >
        Sign In
      </button>
      <button
        type="button"
        onClick={() => router.push("/auth/register")}
        className={`py-3 w-1/2 text-sm rounded-lg cursor-pointer ${pathname === "/auth/register" && "bg-linear-to-br from-primary to-secondary text-white"}`}
      >
        Sign Up
      </button>
    </div>
  );
};

export default Switcher;
