# Task Manager

Next.js App Router, TanStack Query v5, NextAuth v4, MongoDB/Mongoose, Tailwind CSS and Motion.

## Tests

`pnpm test` runs Vitest.

## Local development

Use Node.js 26 and pnpm 12.31.0. With Corepack installed, run
`corepack enable` to use the package manager pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
cp example.env .env.development
```

Fill in `.env.development`, then run `pnpm dev` and open <http://localhost:3000>.

| Variable                                                            | Value                                                                                                                                                         |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MONGO_URI`                                                         | Include the database name in the MongoDB URI, e.g. `mongodb://localhost:27017/task-manager-dev`. Use a separate database for production.                      |
| `NEXTAUTH_SECRET`                                                   | Stable, random secret, e.g. the output of `openssl rand -base64 32`.                                                                                          |
| `NEXTAUTH_URL`                                                      | Browser-visible origin without a path. Use HTTPS in production.                                                                                               |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Authenticated SMTP transport and sender address. Port 465 uses implicit TLS; other ports require STARTTLS. Use a test inbox such as Ethereal for development. |
| `TRUSTED_IP_HEADER`                                                 | Optional. Set only if a trusted reverse proxy replaces this header with a single client IP.                                                                   |
| `CONTACT_EMAIL`                                                     | Optional public mailbox for account and privacy requests. If omitted, `/contact` links to the maintainer's GitHub profile.                                    |

Development can start without SMTP credentials, but registration and recovery
need mail delivery. Production checks the configuration at startup.
`GET /api/health` is a liveness check; it does not contact MongoDB or SMTP.

### OAuth (optional)

Set both credentials for each enabled provider. Register its callback URL
with the provider, using the same origin as `NEXTAUTH_URL`.

| Provider | Credential prefix                                    | Callback path                 |
| -------- | ---------------------------------------------------- | ----------------------------- |
| Google   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`           | `/api/auth/callback/google`   |
| GitHub   | `AUTH_GITHUB_CLIENT_ID`, `AUTH_GITHUB_CLIENT_SECRET` | `/api/auth/callback/github`   |
| Facebook | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`       | `/api/auth/callback/facebook` |

The app sends mail directly through Nodemailer. It does not use NextAuth's
optional email provider, which declares a different Nodemailer peer range.

## Accounts and tasks

- Local registration accepts `name`, `email` and `agreeTerms`. Set the password
  from the verification email. OAuth users accept the terms on the verification
  page without creating a password. See `/terms` and `/privacy`.
  Verification does not replace an existing session.
- A pending registration expires 48 hours after signup. Requesting a replacement
  link does not extend this deadline. Verification links last up to 24 hours
  and can be requested once per minute. Password reset links last one hour.
  Only the latest link can be used, once. Resetting the password invalidates
  existing sessions.
- Open **Account settings** (`/account`) from the user menu. Local accounts
  can change their password by entering the current password. OAuth-only users
  manage passwords with their provider. Connecting a provider does not merge
  accounts with matching email addresses. Disconnecting requires another
  available sign-in method and removes every link to that provider.
- To change your email, approve the new address in your current inbox, then
  verify the new inbox. Disconnecting a provider or deleting an account
  requires confirmation in your current inbox. Sign in to the requesting
  account and explicitly confirm each step. Each link lasts one hour. Only
  the latest account settings link works. Changing a password or email, or
  disconnecting a provider, invalidates existing sessions and reset links.
- **Delete account** permanently removes the profile, linked identities and
  all tasks, including those still eligible for Undo. Confirmed accounts are
  marked for deletion before removing tasks. If cleanup is interrupted, each
  running Node.js server retries confirmed deletions at startup and every
  15 minutes. A session check with an existing cookie can also resume cleanup.
  A pending email request alone never triggers deletion. See `http/account.http`
  for authenticated request examples.
- The dashboard opens on **In Progress**. **In Progress** and **All** show the
  newest tasks first. **Completed** shows the most recently completed tasks
  first. Each view shows up to 18 tasks per page; statistics cover all tasks.
  The `before` and `after` cursors are task IDs, prefixed with the completion
  timestamp in milliseconds and a hyphen in the completed view.
- Use **Undo** within 10 seconds of completing a task or **Reopen** at any
  time. Deleted tasks disappear from the list and statistics immediately. Use **Undo**
  or `POST /api/tasks/:id/restore` within 10 seconds to restore one.
  See `http/` for request examples.
- MongoDB TTL indexes remove expired registrations and deleted tasks asynchronously.
  The application enforces both deadlines independently of the TTL sweep. The
  database user needs permission to create indexes.

## Containers

The Makefile uses Podman and a Compose provider. MongoDB and SMTP must be
reachable from the container.

| Target         | Configuration                                                 | Browser URL                               |
| -------------- | ------------------------------------------------------------- | ----------------------------------------- |
| `make dev-up`  | `.env.development`, with `NEXTAUTH_URL` overridden by Compose | <http://localhost:3000>                   |
| `make prod-up` | `.env.production`, production standalone image                | <http://localhost:8080> for local preview |

To preview the production image locally, copy `example.env` to
`.env.production`, fill in the required values, set `LOCAL_PREVIEW=true`
and `NEXTAUTH_URL=http://localhost:8080`. Point `MONGO_URI` in `.env.production`
to a separate preview database, e.g. `task-manager-preview`. The app uses the
database specified in the URI regardless of `NODE_ENV`.
For a public deployment omit
`LOCAL_PREVIEW` and set `NEXTAUTH_URL` to the public HTTPS origin.
The Quadlet deployment reads `/opt/apps/task-manager/.env` on the host.

Use `make dev-down` or `make prod-down` to remove the corresponding container.

## Checks

```sh
pnpm check
pnpm exec tsc --noEmit
pnpm test
pnpm build
```
