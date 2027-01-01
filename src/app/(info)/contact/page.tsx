import Link from "next/link";
import { connection } from "next/server";
import { serverConfig } from "@/lib/env";

export const metadata = { title: "Contact | TaskManager" };

export default async function ContactPage() {
  await connection();
  const { CONTACT_EMAIL } = serverConfig();
  return (
    <>
      <h1>Contact</h1>
      <p>TaskManager is maintained by Jakub Kret.</p>
      <h2>Account and privacy requests</h2>
      <p>
        Visit <Link href="/account">Account settings</Link> to change your email
        or password, manage connected accounts or delete your account. If you
        cannot access your inbox or need help, use the contact details below.
      </p>
      {CONTACT_EMAIL ? (
        <p>
          For help with your account, access to your data, corrections or
          deletion requests, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the
          address associated with your account.
        </p>
      ) : (
        <p>
          Use the contact details on{" "}
          <a
            href="https://github.com/Kretostan"
            target="_blank"
            rel="noopener noreferrer"
          >
            the maintainer’s GitHub profile
          </a>{" "}
          to request a private channel for account, privacy or deletion
          requests.
        </p>
      )}
      <p>
        Never share a password, sign-in cookie, password reset link or account
        confirmation link.
      </p>
      <h2>Feedback and bug reports</h2>
      <p>
        Visit the{" "}
        <a
          href="https://github.com/Kretostan/task-manager"
          target="_blank"
          rel="noopener noreferrer"
        >
          TaskManager project on GitHub
        </a>
        . Include the steps to reproduce the issue and your browser version.
        Keep account information and private task details out of public reports.
      </p>
    </>
  );
}
