import Cta from "@/components/Home/Cta";
import Features from "@/components/Home/Features";
import Hero from "@/components/Home/Hero";
import AuthNavigation from "@/components/Navigation/AuthNavigation";
import Navigation from "@/components/Navigation/Navigation";
import UserNavigation from "@/components/Navigation/UserNavigation";
import { getSession } from "@/lib/require-session";

const HomePage = async () => {
  const session = await getSession();

  return (
    <>
      <Navigation>
        {!session?.user ? (
          <AuthNavigation />
        ) : (
          <UserNavigation user={session.user} />
        )}
      </Navigation>
      <Hero firstName={session?.user.name.split(/\s+/)[0]} />
      <Features />
      {!session && <Cta />}
    </>
  );
};

export default HomePage;
