import { mongo } from "mongoose";
import { NextResponse } from "next/server";
import {
  type AccountFields,
  invalidConfirmation,
  validateAccount,
} from "@/dto/account";
import { finishDeletion } from "@/lib/auth/delete-account";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { ownerHeader } from "@/lib/dashboard-session";
import { enabledProviders, serverConfig } from "@/lib/env";
import { sendAuthEmail } from "@/lib/mail";
import { allowed, tooManyRequests } from "@/lib/rate-limit";
import { requireSession } from "@/lib/require-session";
import { hashPassword, User } from "@/models/user";
import type { UserRecord } from "@/types/backend";

type Change = NonNullable<UserRecord["accountChange"]>;

function fail(error: string, status = 400, fields?: AccountFields) {
  return NextResponse.json({ error, fields }, { status });
}
const expired = () =>
  fail("This request has expired or been replaced. Start again.", 409);
function taken(showField: boolean) {
  const error = "That email address is already in use.";
  return fail(error, 409, showField ? { email: [error] } : undefined);
}

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
      new URL(serverConfig().NEXTAUTH_URL).origin ||
    !request.headers.get(ownerHeader) ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return fail("Invalid request origin or headers.", 403);
  const { session, response } = await requireSession(request);
  if (!session) return response;
  const result = validateAccount(
    await request.json().catch(() => null),
    session.user.email,
  );
  if (!result.success) return fail(result.error, 400, result.fields);
  const data = result.data;
  const { id, email } = session.user;
  const owner = {
    _id: id,
    email,
    sessionVersion: session.sessionVersion,
    deleting: { $ne: true },
  };
  const revoke = {
    $inc: { sessionVersion: 1 },
    $unset: { accountChange: "", resetTokenHash: "", resetTokenExpiresAt: "" },
  };
  try {
    if (
      !(await allowed(
        data.action === "email" ||
          data.action === "delete" ||
          data.action === "disconnect"
          ? "account-mail"
          : "account",
        id,
      ))
    )
      return tooManyRequests();
    const user = await User.findOne(owner).select("+password");
    if (!user) return expired();

    if (data.action === "password") {
      if (
        !user.password ||
        !(await user.comparePassword(data.currentPassword))
      ) {
        const error = "Incorrect current password.";
        return fail(error, 400, { currentPassword: [error] });
      }
      const password = await hashPassword(data.password);
      const updated = await User.updateOne(owner, {
        ...revoke,
        $set: { password },
      });
      if (!updated.matchedCount) return expired();
      return NextResponse.json({ signOut: true });
    }

    const pending = user.accountChange;
    const confirm = data.action === "confirm";
    if (
      confirm &&
      (!pending ||
        pending.hash !== hashToken(data.token) ||
        pending.expiresAt.getTime() <= Date.now())
    )
      return fail(invalidConfirmation, 409);
    const filter = confirm
      ? {
          ...owner,
          "accountChange.hash": hashToken(data.token),
          "accountChange.expiresAt": { $gt: new Date() },
        }
      : { ...owner, "accountChange.hash": pending?.hash ?? null };

    if (confirm && pending?.action === "delete") {
      const claimed = await User.updateOne(filter, {
        ...revoke,
        $set: { deleting: true },
      });
      if (!claimed.matchedCount) return expired();
      await finishDeletion(id);
      return NextResponse.json({ deleted: true });
    }

    const provider =
      data.action === "disconnect"
        ? data.provider
        : confirm && pending?.action === "disconnect"
          ? pending.provider
          : undefined;
    if (provider) {
      const linked = user.oauthAccounts ?? [];
      if (!linked.some((a) => a.provider === provider))
        return fail("This provider is not connected.");
      if (
        !user.password &&
        !linked.some(
          (a) =>
            a.provider !== provider && enabledProviders.includes(a.provider),
        )
      )
        return fail("Keep at least one available sign-in method.");
      if (confirm) {
        const updated = await User.updateOne(filter, {
          ...revoke,
          $pull: { oauthAccounts: { provider } },
        });
        if (!updated.matchedCount) return expired();
        return NextResponse.json({ signOut: true });
      }
    }

    const nextEmail =
      data.action === "email"
        ? data.email
        : confirm
          ? pending?.email
          : undefined;
    if (nextEmail) {
      if (nextEmail === email) return fail("Enter a different email address.");
      if (await User.exists({ email: nextEmail }))
        return taken(data.action === "email");
      if (confirm && pending?.action === "verifyEmail") {
        const updated = await User.updateOne(filter, {
          ...revoke,
          $set: { email: nextEmail, emailVerifiedAt: new Date() },
        });
        if (!updated.matchedCount) return expired();
        return NextResponse.json({ signOut: true });
      }
    }

    if (confirm && (pending?.action !== "email" || !nextEmail))
      return expired();
    const action = confirm ? "verifyEmail" : data.action;
    const { token, hash, expiresAt } = generateToken("account");
    const change: Change = {
      action,
      hash,
      expiresAt,
      email: nextEmail,
      provider,
    };
    const updated = await User.updateOne(filter, {
      $set: { accountChange: change },
    });
    if (!updated.matchedCount) return expired();
    try {
      await sendAuthEmail(
        confirm && nextEmail ? nextEmail : email,
        action,
        token,
      );
    } catch {
      // Restore only the request this operation replaced. A later request wins.
      await User.updateOne(
        { ...owner, "accountChange.hash": hash },
        pending
          ? { $set: { accountChange: pending } }
          : { $unset: { accountChange: "" } },
      );
      return fail(
        "Could not send the confirmation email. Please try again.",
        503,
      );
    }
    return NextResponse.json({
      message: confirm
        ? "Check your new inbox to finish changing your email."
        : "Check your current inbox to confirm. Only the latest account settings link works.",
    });
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === 11000)
      return taken(data.action === "email");
    return fail(
      "Unable to finish the request. Reload your account and try again.",
      503,
    );
  }
}
