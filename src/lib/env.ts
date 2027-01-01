import { z } from "zod";

const required = z.string().trim().min(1);
const serverSchema = z.object({
  MONGO_URI: required.regex(/^mongodb(\+srv)?:\/\//),
  NEXTAUTH_SECRET: z.string().regex(/\S/),
  NEXTAUTH_URL: z.string().refine((value) => {
    const url = URL.parse(value);
    // NextAuth also reads the raw environment variable, without normalizing it.
    if (!url || (value !== url.origin && value !== `${url.origin}/`))
      return false;
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return (
      process.env.NODE_ENV !== "production" ||
      url.protocol === "https:" ||
      (process.env.LOCAL_PREVIEW === "true" &&
        url.origin === "http://localhost:8080")
    );
  }),
  TRUSTED_IP_HEADER: z.string().trim().optional(),
  CONTACT_EMAIL: z.union([z.email(), z.literal("")]).optional(),
});

const smtpSchema = z.object({
  SMTP_HOST: required,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535),
  SMTP_USER: required,
  SMTP_PASSWORD: z.string().min(1),
  SMTP_FROM: required,
});

function readConfig<T>(schema: z.ZodType<T>): T {
  const result = schema.safeParse(process.env);
  if (result.success) return result.data;
  const fields = result.error.issues.map((issue) => issue.path.join("."));
  throw new Error(`Missing or invalid configuration: ${fields.join(", ")}`);
}

let server: z.infer<typeof serverSchema> | undefined;
let smtp: z.infer<typeof smtpSchema> | undefined;

export function serverConfig() {
  server ??= readConfig(serverSchema);
  return server;
}

export function smtpConfig() {
  smtp ??= readConfig(smtpSchema);
  return smtp;
}

function credentials(prefix: string) {
  const clientId = process.env[`${prefix}_CLIENT_ID`]?.trim();
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`]?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export const oauth = {
  google: credentials("GOOGLE"),
  facebook: credentials("FACEBOOK"),
  github: credentials("AUTH_GITHUB"),
};

export const enabledProviders = Object.entries(oauth)
  .filter(([, config]) => config)
  .map(([id]) => id);

export function validateEnvironment() {
  serverConfig();
  try {
    smtpConfig();
  } catch (error) {
    if (process.env.NODE_ENV === "production") throw error;
    if (error instanceof Error) console.error("[mail]", error.message);
  }
  for (const [provider, config] of Object.entries(oauth)) {
    if (config) continue;
    const prefix =
      provider === "github" ? "AUTH_GITHUB" : provider.toUpperCase();
    const missing = ["CLIENT_ID", "CLIENT_SECRET"]
      .map((key) => `${prefix}_${key}`)
      .filter((key) => !process.env[key]?.trim());
    const message = `[auth] ${provider} OAuth disabled: missing ${missing.join(", ")}`;
    if (missing.length === 1) console.error(message);
    else console.info(message);
  }
}
