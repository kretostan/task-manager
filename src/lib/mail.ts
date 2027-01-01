import nodemailer from "nodemailer";
import { serverConfig, smtpConfig } from "./env";

const messages = {
  email: {
    path: "/account",
    subject: "Approve your email change",
    action: "Review email change",
    details:
      "Check the proposed address before approving. You will also need to verify the new inbox.",
  },
  verifyEmail: {
    path: "/account",
    subject: "Verify your new email address",
    action: "Review new email address",
    details:
      "Confirm this address to finish updating your TaskManager account.",
  },
  disconnect: {
    path: "/account",
    subject: "Review a sign-in method removal",
    action: "Review connected account",
    details: "Confirm only if you requested to disconnect this sign-in method.",
  },
  delete: {
    path: "/account",
    subject: "Confirm permanent account deletion",
    action: "Review account deletion",
    details:
      "Confirming permanently deletes your TaskManager account and all tasks. This cannot be undone.",
  },
  verification: {
    path: "/auth/verify-email",
    subject: "Verify your email address",
    action: "Confirm your email address",
    details:
      "Use the latest link within 24 hours and no later than 48 hours after signing up. Unverified accounts expire after 48 hours. If you did not sign up, ignore this email.",
  },
  reset: {
    path: "/auth/reset-password",
    subject: "Reset your password",
    action: "Reset your password",
    details:
      "This link expires in 1 hour. If you did not request it, you can ignore this email.",
  },
};

function createTransport() {
  const {
    SMTP_HOST: host,
    SMTP_PORT: port,
    SMTP_USER: user,
    SMTP_PASSWORD: pass,
  } = smtpConfig();
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

let transport: ReturnType<typeof createTransport> | undefined;

export async function sendAuthEmail(
  to: string,
  purpose: keyof typeof messages,
  token: string,
) {
  const { path, subject, action, details } = messages[purpose];
  const info =
    path === "/account"
      ? details +
        " Sign in to the requesting account before opening this link. It expires in one hour. Ignore this message if you did not request it."
      : details;
  const url = new URL(path, serverConfig().NEXTAUTH_URL);
  url.searchParams.set("token", token);
  transport ??= createTransport();
  await transport.sendMail({
    from: smtpConfig().SMTP_FROM,
    to,
    subject,
    text: `${action}: ${url}\n\n${info}`,
    html: `<p><a href="${url}">${action}</a></p><p>${info}</p>`,
  });
}
