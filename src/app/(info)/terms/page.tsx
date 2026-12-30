import Link from "next/link";

export const metadata = { title: "Terms of Service | TaskManager" };

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p>
        These terms cover the use of TaskManager, a personal task management
        service maintained by Jakub Kret. Read the{" "}
        <Link href="/privacy">Privacy Policy</Link> for details about your
        information.
      </p>
      <h2>Your account</h2>
      <p>
        Use an email address you control. Verify it within 48 hours of
        registration or the pending account will expire. Keep your password and
        linked sign-in accounts secure. Only connect accounts that belong to
        you.
      </p>
      <h2>Using the service</h2>
      <p>
        You keep ownership of your content. You allow TaskManager to store,
        process and display it to operate your task list. Only enter content you
        have the right to use. Do not misuse the service, disrupt it or attempt
        to access another person’s data.
      </p>
      <h2>Availability and deletion</h2>
      <p>
        Maintenance and outages can interrupt access. Keep a separate copy of
        information you cannot afford to lose. You have 10 seconds to undo a
        task deletion. After that, the task cannot be restored through
        TaskManager.
      </p>
      <p>
        To close your account, open{" "}
        <Link href="/account">Account settings</Link>, choose Delete account and
        request a confirmation email. Open the link while signed in and confirm
        permanent deletion. This removes your TaskManager profile, linked
        sign-ins and all tasks, including tasks still within the undo period.
        You cannot undo account deletion. Your accounts with external sign-in
        providers are unaffected.
      </p>
      <p>
        If you cannot access your account or inbox,{" "}
        <Link href="/contact">contact the maintainer</Link> for help.
      </p>
    </>
  );
}
