"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { type SubmitEvent, useState } from "react";
import { type AccountFields, validateAccount } from "@/dto/account";
import { ownerHeader } from "@/lib/dashboard-session";
import Socials from "../Auth/Socials";
import FormField from "../UI/FormField";

type Props = {
  user: { id: string; name: string; email: string };
  hasPassword: boolean;
  connected: string[];
  available: string[];
  confirmation?: {
    token: string;
    action: "email" | "verifyEmail" | "disconnect" | "delete";
    email?: string;
    provider?: string;
  };
  feedback?: string;
};
const names: Record<string, string> = {
  google: "Google",
  github: "GitHub",
  facebook: "Facebook",
};
const card =
  "flex flex-col gap-4 rounded-2xl bg-neutral p-5 sm:p-7 border border-white/10";
const button =
  "self-start rounded-xl bg-primary px-5 py-3 font-semibold text-background cursor-pointer disabled:opacity-50";
const danger =
  "self-start rounded-xl border border-warning-1 px-5 py-3 text-red-300 font-semibold cursor-pointer disabled:opacity-50";
const heading = "text-xl font-semibold text-white";

function confirmationText(change: NonNullable<Props["confirmation"]>) {
  switch (change.action) {
    case "delete":
      return "Permanently delete this account and all its tasks? This cannot be undone.";
    case "disconnect":
      return `Disconnect all ${names[change.provider ?? ""]} sign-ins and sign out of all sessions?`;
    case "email":
      return `Send a verification link to ${change.email}? Your current address will still work until you confirm the new one.`;
    case "verifyEmail":
      return `Change your sign-in email to ${change.email} and sign out of all sessions?`;
  }
}

export default function AccountSettings({
  user,
  hasPassword,
  connected,
  available,
  confirmation,
  feedback,
}: Props) {
  const router = useRouter();
  const [fields, setFields] = useState<AccountFields>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    section: string;
    message: string;
    error?: boolean;
  }>();
  const [deleting, setDeleting] = useState(false);
  const [used, setUsed] = useState(false);
  const [finished, setFinished] = useState<"deleted" | "changed">();
  const message = (section: string) =>
    result?.section === section ? (
      <p
        role={result.error ? "alert" : "status"}
        className={result.error ? "text-red-300" : "text-green-300"}
      >
        {result.message}
      </p>
    ) : null;
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const action = form.name;
    const data = Object.fromEntries(new FormData(form));
    const section = action === "disconnect" ? String(data.provider) : action;
    setResult(undefined);
    const parsed = validateAccount({ action, ...data }, user.email);
    if (!parsed.success) {
      if (parsed.fields) setFields(parsed.fields);
      else setResult({ section, message: parsed.error, error: true });
      return;
    }
    setFields({});
    setBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", [ownerHeader]: user.id },
        body: JSON.stringify(parsed.data),
        signal: AbortSignal.timeout(60000),
      });
      const body = await response.json();
      if (!response.ok) {
        if (response.status === 401 || response.status === 412) {
          window.location.replace("/account");
          return;
        }
        if (body.fields) {
          setFields(body.fields);
          return;
        }
        setResult({
          section,
          message: body.error || "Please try again.",
          error: true,
        });
        return;
      }
      if (body.signOut || body.deleted) {
        setFinished(body.deleted ? "deleted" : "changed");
        const destination = body.deleted ? "/" : "/auth/login";
        try {
          await signOut({ redirect: false });
        } finally {
          window.location.replace(destination);
        }
        return;
      }
      form.reset();
      setResult({ section, message: body.message });
      if (action === "confirm") {
        setUsed(true);
        window.history.replaceState(null, "", "/account");
      }
    } catch {
      setResult({
        section,
        message:
          "Could not confirm the result. Reload your account before retrying.",
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }
  if (finished)
    return (
      <p role="status">
        {finished === "deleted" ? "Account deleted." : "Account updated."}{" "}
        Signing out…
      </p>
    );
  const remaining = available.filter((p) => !connected.includes(p));
  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl pb-16 text-text">
      <header className="flex flex-col gap-2">
        <Link className="text-primary self-start" href="/dashboard">
          ← Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-white">Account settings</h1>
        <p className="wrap-anywhere">
          {user.name} · {user.email}
        </p>
      </header>
      {feedback && <p role="status">{feedback}</p>}
      {confirmation ? (
        <form method="post" name="confirm" onSubmit={submit} className={card}>
          <input type="hidden" name="token" value={confirmation.token} />
          <h2 className={heading}>Confirm account change</h2>
          {!used && (
            <>
              <p className="wrap-anywhere">{confirmationText(confirmation)}</p>
              <button
                type="submit"
                disabled={busy}
                className={confirmation.action === "delete" ? danger : button}
              >
                {confirmation.action === "delete"
                  ? "Permanently delete account"
                  : confirmation.action === "email"
                    ? "Send verification link"
                    : "Confirm and sign out"}
              </button>
            </>
          )}
          {message("confirm")}
          <button
            disabled={busy}
            className="text-primary self-start cursor-pointer"
            type="button"
            onClick={() => router.replace("/account")}
          >
            Back to settings
          </button>
        </form>
      ) : (
        <>
          <form
            method="post"
            noValidate
            name="email"
            onSubmit={submit}
            className={card}
          >
            <h2 className={heading}>Email address</h2>
            <p>
              Approve the change in your current inbox, then verify the new
              address. This signs you out on all devices.
            </p>
            <FormField
              name="email"
              error={fields.email?.[0]}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            >
              New email address
            </FormField>
            <button className={button} disabled={busy} type="submit">
              Change email
            </button>
            {message("email")}
          </form>
          <section className={card}>
            <h2 className={heading}>Password</h2>
            {hasPassword ? (
              <form
                method="post"
                name="password"
                noValidate
                onSubmit={submit}
                className="flex flex-col gap-4"
              >
                <p>
                  Use at least 12 characters and at most 72 bytes. Changing your
                  password signs you out on all devices.
                </p>
                <FormField
                  name="currentPassword"
                  error={fields.currentPassword?.[0]}
                  type="password"
                  isPassword
                  autoComplete="current-password"
                >
                  Current password
                </FormField>
                <FormField
                  name="password"
                  error={fields.password?.[0]}
                  type="password"
                  isPassword
                >
                  New password
                </FormField>
                <FormField
                  name="confirmPassword"
                  error={fields.confirmPassword?.[0]}
                  type="password"
                  isPassword
                >
                  Confirm new password
                </FormField>
                <button className={button} type="submit" disabled={busy}>
                  Change password
                </button>
                {message("password")}
              </form>
            ) : (
              <p>
                You sign in through a connected account. Manage your password
                with your sign-in provider.
              </p>
            )}
          </section>
          <section id="connections" className={card}>
            <h2 className={heading}>Connected accounts</h2>
            {connected.map((provider) => {
              const canRemove =
                hasPassword ||
                connected.some((p) => p !== provider && available.includes(p));
              return (
                <form
                  method="post"
                  key={provider}
                  name="disconnect"
                  onSubmit={submit}
                  className="flex flex-col gap-2"
                >
                  <input type="hidden" name="provider" value={provider} />
                  <div className="flex justify-between gap-2 items-center">
                    <span>
                      {names[provider] ?? provider}
                      {available.includes(provider) ? "" : " (unavailable)"}
                    </span>
                    <button
                      type="submit"
                      className="text-primary cursor-pointer disabled:opacity-50"
                      disabled={busy || !canRemove}
                    >
                      Disconnect
                    </button>
                  </div>
                  {!canRemove && (
                    <p className="text-sm">
                      Keep at least one sign-in method connected.
                    </p>
                  )}
                  {message(provider)}
                </form>
              );
            })}
            {connected.length > 0 && (
              <p className="text-sm">
                Confirm removal by email. This disconnects all accounts for that
                provider and signs you out everywhere.
              </p>
            )}
            {remaining.length > 0 ? (
              <Socials available={remaining} linking />
            ) : (
              !connected.length && <p>No providers available.</p>
            )}
          </section>
          <section className={`${card} border-warning-1/50`}>
            <h2 className="text-xl font-semibold text-red-300">Danger zone</h2>
            <p>
              Deleting your account permanently removes your profile, connected
              sign-ins and all tasks, including recently deleted tasks. There is
              no Undo.
            </p>
            {deleting ? (
              <form
                method="post"
                name="delete"
                onSubmit={submit}
                className="flex flex-col gap-4"
              >
                <p>
                  Send a confirmation link to {user.email}? Your account stays
                  active until you confirm.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button className={danger} disabled={busy} type="submit">
                    Send deletion link
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="cursor-pointer"
                    onClick={() => setDeleting(false)}
                  >
                    Cancel
                  </button>
                </div>
                {message("delete")}
              </form>
            ) : (
              <button
                className={danger}
                type="button"
                disabled={busy}
                onClick={() => setDeleting(true)}
              >
                Delete account
              </button>
            )}
          </section>
        </>
      )}
    </div>
  );
}
