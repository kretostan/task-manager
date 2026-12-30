import Link from "next/link";

export const metadata = { title: "About | TaskManager" };

export default function AboutPage() {
  return (
    <>
      <h1>About TaskManager</h1>
      <p>
        TaskManager is a personal task list built by Jakub Kret. Use it to plan
        your day, keep notes alongside deadlines and see how much you’ve
        finished.
      </p>
      <h2>One list across your devices</h2>
      <p>
        Sign in on any device to open your dashboard. Each task belongs to your
        account. Assign a priority, choose a due date and add a time if you need
        one.
      </p>
      <p>
        Your dashboard opens with tasks in progress. Switch to Completed to see
        what you finished most recently, or All to see both. Each view shows up
        to 18 tasks at a time. The totals cover your entire list.
      </p>
      <p>
        <Link href="/dashboard">Open your dashboard</Link>,{" "}
        <Link href="/account">manage your account</Link> or{" "}
        <Link href="/contact">get in touch</Link>.
      </p>
    </>
  );
}
