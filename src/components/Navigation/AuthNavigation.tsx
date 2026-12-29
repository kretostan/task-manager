import OutlineButton from "../UI/OutlineButton";
import PrimaryButton from "../UI/PrimaryButton";

const AuthNavigation = () => {
  return (
    <div className="flex gap-2 sm:gap-4 text-sm font-semibold">
      <OutlineButton href="/auth/login" className="px-3 sm:px-5 py-3">
        Sign In
      </OutlineButton>
      <PrimaryButton href="/auth/register" className="px-3 sm:px-5 py-3">
        Get Started
      </PrimaryButton>
    </div>
  );
};

export default AuthNavigation;
