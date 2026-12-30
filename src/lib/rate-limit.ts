import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { RateLimit } from "@/models/rate-limit";
import { serverConfig } from "./env";

const limits = {
  login: 10,
  register: 5,
  account: 10,
  "account-mail": 5,
  verification: 5,
  reset: 5,
  "reset-password": 5,
  "verify-email": 5,
};

function counterId(key: string) {
  return createHmac("sha256", serverConfig().NEXTAUTH_SECRET)
    .update(key)
    .digest("hex");
}

async function consume(key: string, limit: number, seconds: number) {
  const now = new Date();
  // TTL cleanup is asynchronous. Reset expired counters in the same atomic write.
  const expired = { $lte: [{ $ifNull: ["$expiresAt", now] }, now] };
  const result = await RateLimit.findOneAndUpdate(
    { _id: counterId(key) },
    [
      {
        $set: {
          count: { $cond: [expired, 1, { $add: ["$count", 1] }] },
          expiresAt: {
            $cond: [
              expired,
              new Date(now.getTime() + seconds * 1000),
              "$expiresAt",
            ],
          },
        },
      },
    ],
    { upsert: true, new: true },
  ).lean();
  return result.count <= limit ? result : null;
}

async function allowedIP(action: keyof typeof limits) {
  await RateLimit.init();
  // Only trust a header explicitly overwritten by the deployment's reverse proxy.
  const header = serverConfig().TRUSTED_IP_HEADER;
  const ip = header && (await headers()).get(header);
  return !ip || !isIP(ip) || !!(await consume(`ip:${action}:${ip}`, 30, 60));
}

// Reserve before bcrypt so concurrent attempts cannot bypass the limit.
export async function reserveLogin(email: string) {
  if (!(await allowedIP("login"))) return null;
  const attempt = await consume(`login:${email}`, limits.login, 15 * 60);
  if (!attempt) return null;
  return () =>
    RateLimit.updateOne(
      { _id: attempt._id, expiresAt: attempt.expiresAt, count: { $gt: 0 } },
      { $inc: { count: -1 } },
    );
}

const cooldownSeconds = 60;

export async function beginVerificationWindow(email: string) {
  // Start a fresh window even if an earlier registration has just expired.
  await RateLimit.updateOne(
    { _id: counterId(`cooldown:verification:${email}`) },
    {
      $set: {
        count: 1,
        expiresAt: new Date(Date.now() + cooldownSeconds * 1000),
      },
    },
    { upsert: true },
  );
}

export async function allowed(
  action: Exclude<keyof typeof limits, "login">,
  subject: string,
) {
  if (!(await allowedIP(action))) return false;
  if (action === "verification" || action === "reset") {
    if (!(await consume(`cooldown:${action}:${subject}`, 1, cooldownSeconds)))
      return false;
  }
  return !!(await consume(`${action}:${subject}`, limits[action], 15 * 60));
}

export function tooManyRequests() {
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    { status: 429 },
  );
}
