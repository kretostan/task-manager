import Link from "next/link";

export const metadata = { title: "Privacy Policy | TaskManager" };

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>
        Jakub Kret maintains TaskManager. For questions about the processing of
        your personal information, visit <Link href="/contact">Contact</Link>.
      </p>
      <h2>Information we use</h2>
      <p>
        We use your name, email, verification status and record of acceptance of
        the terms to manage your account. For password sign-in we store a
        password hash. Task titles, descriptions, priorities, deadlines and
        completion status are stored in MongoDB to provide your dashboard.
      </p>
      <h2>Sign-in and email</h2>
      <p>
        If you choose Google, GitHub or Facebook, the provider handles
        authentication and shares profile details such as your name, email and
        account identifier. We store the provider and its account identifier to
        recognize your account. Our email service processes your address and
        message content to deliver verification and password reset links.
      </p>
      <h2>Cookies and security</h2>
      <p>
        We use cookies for sign-in sessions, request verification, redirects and
        account linking. To limit repeated requests, we store short-lived
        counters keyed by a protected digest of the relevant email address,
        account identifier, token or, when configured, IP address. Counters
        expire within 15 minutes.
      </p>
      <h2>Retention</h2>
      <p>
        Unverified accounts expire 48 hours after registration. Verification
        links last up to 24 hours within that period. Password reset links last
        one hour. Replacing or using a link invalidates it.
      </p>
      <p>
        For account changes we store the request type, a hash of the
        confirmation token, its expiry and, when needed, the proposed email
        address or provider. Each link expires after one hour. The latest
        request can remain on the account until completed, replaced or cleared
        by a password change or account deletion.
      </p>
      <p>
        We keep active account information and tasks to provide the service.
        Deleted tasks can be restored for 10 seconds. Automatic database cleanup
        of expired accounts, deleted tasks and counters runs periodically, so
        physical removal may happen later. If confirmed account deletion is
        interrupted, the service retries cleanup at startup and every 15 minutes
        while running.
      </p>
      <h2>Your choices</h2>
      <p>
        You can edit and delete tasks on your dashboard. In{" "}
        <Link href="/account">Account settings</Link> you can change your email,
        manage sign-in methods or permanently delete your account and all tasks.
        Changing email requires access to both inboxes. Disconnecting a provider
        or deleting an account requires confirmation from your current inbox.
      </p>
      <p>
        To request a copy or correction of your data, get help with deletion or
        raise a privacy concern,{" "}
        <Link href="/contact">contact the maintainer</Link>.
      </p>
    </>
  );
}
