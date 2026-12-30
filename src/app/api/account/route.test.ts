import { beforeEach, expect, it, vi } from "vitest";
import { hashToken } from "@/lib/auth/tokens";
import { ownerHeader } from "@/lib/dashboard-session";
import { POST } from "./route";

const db = vi.hoisted(() => ({
  findOne: vi.fn(),
  exists: vi.fn(),
  updateOne: vi.fn(),
  deleteOne: vi.fn(),
  deleteMany: vi.fn(),
}));
const mail = vi.hoisted(() => vi.fn());
const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/env", () => ({
  enabledProviders: ["github", "google"],
  serverConfig: () => ({ NEXTAUTH_URL: "https://example.org" }),
}));
vi.mock("@/lib/mail", () => ({ sendAuthEmail: mail }));
vi.mock("@/lib/require-session", () => ({ requireSession: current }));
vi.mock("@/lib/rate-limit", () => ({ allowed: async () => true }));
vi.mock("@/models/task", () => ({ Task: db }));
vi.mock("@/models/user", () => ({
  User: db,
  hashPassword: async () => "hashed",
}));

const user = { id: "owner", email: "owner@example.org" };
const token = "a".repeat(64);
const pending = {
  hash: hashToken(token),
  expiresAt: new Date(Date.now() + 3600000),
};
const confirm = { action: "confirm", token };
const password = {
  action: "password",
  currentPassword: "previous password",
  password: "new password here",
  confirmPassword: "new password here",
};
function send(body: object, origin = "https://example.org") {
  return POST(
    new Request("https://example.org/api/account", {
      method: "POST",
      headers: {
        origin,
        [ownerHeader]: user.id,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }),
  );
}
function account(fields: object) {
  db.findOne.mockReturnValue({ select: async () => fields });
}
beforeEach(() => {
  vi.resetAllMocks();
  current.mockResolvedValue({ session: { user, sessionVersion: 3 } });
  db.updateOne.mockResolvedValue({ matchedCount: 1 });
  account({});
});

it("requires the application origin and a valid session", async () => {
  expect(
    (await send({ action: "delete" }, "https://other.example.org")).status,
  ).toBe(403);
  current.mockResolvedValueOnce({
    response: new Response(null, { status: 401 }),
  });
  expect((await send({ action: "delete" })).status).toBe(401);
  expect(db.findOne).not.toHaveBeenCalled();
});
it("requires a matching new password and the correct current password", async () => {
  account({ password: "hash", comparePassword: async () => false });
  expect((await send({ ...password, confirmPassword: "wrong" })).status).toBe(
    400,
  );
  expect((await send(password)).status).toBe(400);
  expect(db.updateOne).not.toHaveBeenCalled();
});
it("changes the password and invalidates outstanding links and sessions", async () => {
  account({ password: "hash", comparePassword: async () => true });
  expect(await (await send(password)).json()).toEqual({ signOut: true });
  expect(db.updateOne).toHaveBeenCalledWith(
    expect.objectContaining({ _id: user.id, sessionVersion: 3 }),
    {
      $set: { password: "hashed" },
      $inc: { sessionVersion: 1 },
      $unset: {
        accountChange: "",
        resetTokenHash: "",
        resetTokenExpiresAt: "",
      },
    },
  );
});
it("verifies the old and new inboxes in order before changing email", async () => {
  const email = "new@example.org";
  expect(
    (await send({ action: "email", email: " New@example.org " })).status,
  ).toBe(200);
  expect(mail).toHaveBeenCalledWith(user.email, "email", expect.any(String));
  for (const action of ["email", "verifyEmail"]) {
    const change = db.updateOne.mock.lastCall?.[1].$set.accountChange;
    const link = mail.mock.lastCall?.[2];
    expect(change).toMatchObject({ email, action, hash: hashToken(link) });
    expect(db.updateOne.mock.lastCall?.[1].$set.email).toBeUndefined();
    account({ accountChange: change });
    expect((await send({ action: "confirm", token: link })).status).toBe(200);
  }
  expect(mail).toHaveBeenCalledTimes(2);
  expect(mail).toHaveBeenLastCalledWith(
    email,
    "verifyEmail",
    expect.any(String),
  );
  expect(db.updateOne.mock.lastCall?.[1]).toMatchObject({
    $set: { email },
    $inc: { sessionVersion: 1 },
  });
});
it("rejects a new email taken before final confirmation", async () => {
  account({
    accountChange: {
      ...pending,
      action: "verifyEmail",
      email: "taken@example.org",
    },
  });
  db.exists.mockResolvedValueOnce({ _id: "other" });
  expect((await send(confirm)).status).toBe(409);
  expect(db.updateOne).not.toHaveBeenCalled();
});
it("rolls back a failed delivery only if the new link is still current", async () => {
  mail.mockRejectedValueOnce(new Error("SMTP"));
  expect((await send({ action: "delete" })).status).toBe(503);
  expect(db.updateOne.mock.lastCall?.[0]["accountChange.hash"]).toBe(
    hashToken(mail.mock.lastCall?.[2]),
  );
  expect(db.updateOne.mock.lastCall?.[1]).toEqual({
    $unset: { accountChange: "" },
  });
});
it("requires a remaining enabled sign-in method even at confirmation", async () => {
  account({
    oauthAccounts: [{ provider: "github" }, { provider: "facebook" }],
    accountChange: { ...pending, action: "disconnect", provider: "github" },
  });
  expect(
    (await send({ action: "disconnect", provider: "github" })).status,
  ).toBe(400);
  expect((await send(confirm)).status).toBe(400);
  expect(db.updateOne).not.toHaveBeenCalled();
});
it("only disconnects the confirmed provider", async () => {
  account({
    password: "hash",
    oauthAccounts: [{ provider: "github" }],
    accountChange: { ...pending, action: "disconnect", provider: "github" },
  });
  expect((await send(confirm)).status).toBe(200);
  expect(db.updateOne.mock.lastCall?.[1]).toMatchObject({
    $pull: { oauthAccounts: { provider: "github" } },
    $inc: { sessionVersion: 1 },
  });
});
it("does not delete anything when requesting a link", async () => {
  expect((await send({ action: "delete" })).status).toBe(200);
  expect(mail).toHaveBeenCalledWith(user.email, "delete", expect.any(String));
  expect(db.deleteMany).not.toHaveBeenCalled();
  expect(db.deleteOne).not.toHaveBeenCalled();
});
it("rejects expired, replaced and already consumed deletion links", async () => {
  for (const change of [
    { ...pending, expiresAt: new Date(0) },
    { ...pending, hash: "old" },
    pending,
  ]) {
    account({ accountChange: { ...change, action: "delete" } });
    db.updateOne.mockResolvedValue({ matchedCount: 0 });
    expect((await send(confirm)).status).toBe(409);
  }
  expect(db.updateOne).toHaveBeenCalledOnce();
  expect(db.deleteMany).not.toHaveBeenCalled();
});
it("claims the token once and removes all owner tasks before deleting the profile", async () => {
  account({ accountChange: { ...pending, action: "delete" } });
  expect(await (await send(confirm)).json()).toEqual({ deleted: true });
  expect(db.updateOne.mock.calls[0][0]).toMatchObject({
    _id: user.id,
    "accountChange.hash": pending.hash,
    "accountChange.expiresAt": { $gt: expect.any(Date) },
  });
  expect(db.updateOne.mock.calls[0][1].$set.deleting).toBe(true);
  expect(db.deleteMany).toHaveBeenCalledWith({ user: user.id });
  expect(db.deleteOne).toHaveBeenCalledWith({ _id: user.id, deleting: true });
  expect(db.deleteMany).toHaveBeenCalledBefore(db.deleteOne);
});
it("keeps the deletion marker if removing tasks fails", async () => {
  account({ accountChange: { ...pending, action: "delete" } });
  db.deleteMany.mockRejectedValueOnce(new Error("offline"));
  expect((await send(confirm)).status).toBe(503);
  expect(db.deleteOne).not.toHaveBeenCalled();
});

it("does not replace a link that changed while the request was in flight", async () => {
  account({
    accountChange: { ...pending, action: "email", email: "new@example.org" },
  });
  db.updateOne.mockResolvedValueOnce({ matchedCount: 0 });
  expect((await send({ action: "delete" })).status).toBe(409);
  expect(db.updateOne.mock.calls[0][0]["accountChange.hash"]).toBe(
    pending.hash,
  );
  expect(mail).not.toHaveBeenCalled();
});

it("reports every empty password field before querying the account", async () => {
  const response = await send({
    action: "password",
    currentPassword: "",
    password: "",
    confirmPassword: "",
  });
  expect(response.status).toBe(400);
  expect((await response.json()).fields).toEqual({
    currentPassword: ["Enter your current password."],
    password: ["Enter a new password."],
    confirmPassword: ["Confirm your new password."],
  });
  expect(db.findOne).not.toHaveBeenCalled();
});
it.each([
  ["  ", "Enter your new email address."],
  ["invalid", "Enter a valid email address"],
  [" OWNER@example.org ", "Enter a different email address."],
])(
  "reports email validation on the email input for %s",
  async (email, message) => {
    const response = await send({ action: "email", email });
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual({ email: [message] });
    expect(db.findOne).not.toHaveBeenCalled();
  },
);
it("marks the email field if the address is taken", async () => {
  db.exists.mockResolvedValueOnce({ _id: "other" });
  const response = await send({ action: "email", email: "taken@example.org" });
  expect(response.status).toBe(409);
  expect((await response.json()).fields).toEqual({
    email: ["That email address is already in use."],
  });
});
it.each([
  [
    { password: "short", confirmPassword: "short" },
    "password",
    "Password must contain at least 12 characters.",
  ],
  [
    { confirmPassword: "different" },
    "confirmPassword",
    "Passwords do not match.",
  ],
  [
    { currentPassword: password.password },
    "password",
    "Choose a different password.",
  ],
] as const)(
  "identifies the password field for %j",
  async (changes, field, message) => {
    const response = await send({ ...password, ...changes });
    expect((await response.json()).fields).toEqual({ [field]: [message] });
    expect(db.findOne).not.toHaveBeenCalled();
  },
);
it("checks short current passwords against the stored password", async () => {
  const comparePassword = vi.fn().mockResolvedValue(false);
  account({ password: "hash", comparePassword });
  const response = await send({ ...password, currentPassword: "short" });
  expect(comparePassword).toHaveBeenCalledWith("short");
  expect((await response.json()).fields).toEqual({
    currentPassword: ["Incorrect current password."],
  });
});
it("shows a malformed confirmation link error outside the input fields", async () => {
  const response = await send({ ...confirm, token: "bad" });
  expect(await response.json()).toEqual({
    error: "This confirmation link is invalid or expired.",
  });
});
