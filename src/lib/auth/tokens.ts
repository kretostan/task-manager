import { createHash, randomBytes } from "node:crypto";

export type TokenPurpose = "verification" | "reset";

export function activeVerification(hash: string) {
  const now = new Date();
  return {
    verificationTokenHash: hash,
    verificationTokenExpiresAt: { $gt: now },
    activationDeadline: { $gt: now },
    emailVerifiedAt: null,
  };
}

export function activeReset(hash: string) {
  return {
    deleting: { $ne: true },
    resetTokenHash: hash,
    resetTokenExpiresAt: { $gt: new Date() },
    emailVerifiedAt: { $ne: null },
  };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function generateToken(purpose: TokenPurpose | "account") {
  const token = randomBytes(32).toString("hex");
  const hours = purpose === "verification" ? 24 : 1;
  return {
    token,
    hash: hashToken(token),
    expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
  };
}
