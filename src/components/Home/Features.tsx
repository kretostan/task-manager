import FeatureCard from "./FeatureCard";

export default function Features() {
  return (
    <section
      id="features"
      className="w-full scroll-mt-24 bg-neutral/30 text-center"
    >
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 py-20 md:px-8">
        <h2 className="text-4xl font-bold">Features</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard
            icon="📋"
            title="Task management"
            description="Write down a task, add details and mark it complete. Deleted by mistake? Undo it within 10 seconds."
          />
          <FeatureCard
            icon="🎯"
            title="Priority levels"
            description="Use High, Medium and Low labels to spot the work that matters most."
          />
          <FeatureCard
            icon="📅"
            title="Due dates"
            description="Choose a date and an optional time. See what’s due today or tomorrow at a glance."
          />
          <FeatureCard
            icon="📊"
            title="Progress tracking"
            description="See your total, completed and remaining tasks, plus your completion rate across all pages."
          />
          <FeatureCard
            icon="📱"
            title="Access anywhere"
            description="Sign in from a phone, tablet or computer to open the same personal task list."
          />
          <FeatureCard
            icon="🔒"
            title="Account security"
            description="Verify your email, recover your password and connect supported sign-in providers to your account."
          />
        </div>
      </div>
    </section>
  );
}
