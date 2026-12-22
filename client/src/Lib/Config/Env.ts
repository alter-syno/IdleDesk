import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const requiredString = z.preprocess(emptyToUndefined, z.string().min(1));
const requiredUrl = z.preprocess(emptyToUndefined, z.string().url());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalEmail = z.preprocess(emptyToUndefined, z.string().email().optional());

const booleanWithDefault = (defaultValue: boolean) =>
  z.preprocess((value) => {
    if (
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "")
    ) {
      return defaultValue;
    }
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (normalized === "true" || normalized === "1" || normalized === "yes") {
        return true;
      }
      if (normalized === "false" || normalized === "0" || normalized === "no") {
        return false;
      }
    }
    return value;
  }, z.boolean());

const envSchema = z
  .object({
    APP_NAME: requiredString,
    NEXT_PUBLIC_APP_NAME: requiredString,
    APP_URL: requiredUrl,
    DATABASE_URL: requiredString,
    DIRECT_URL: requiredString,
    AUTH_SECRET: requiredString,
    AUTH_GOOGLE_ID: optionalString,
    AUTH_GOOGLE_SECRET: optionalString,
    ALLOW_SIGNUP: booleanWithDefault(true),
    ALLOW_UNVERIFIED_SIGNUP: booleanWithDefault(false),
    API_MODE: z.enum(["mock", "http"]),
    API_URL: optionalUrl,
    JWT_PRIVATE_KEY: optionalString,
    JWT_ISSUER: optionalString,
    JWT_AUDIENCE: optionalString,
    CLOUDINARY_CLOUD_NAME: optionalString,
    CLOUDINARY_API_KEY: optionalString,
    CLOUDINARY_API_SECRET: optionalString,
    BREVO_API_KEY: optionalString,
    BREVO_SENDER_EMAIL: optionalEmail,
    BREVO_SENDER_NAME: optionalString,
  })
  .superRefine((data, ctx) => {
    if (data.API_MODE === "http") {
      const httpRequired: Array<keyof typeof data> = [
        "API_URL",
        "JWT_PRIVATE_KEY",
        "JWT_ISSUER",
        "JWT_AUDIENCE",
      ];
      for (const key of httpRequired) {
        if (!data[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required when API_MODE is http`,
          });
        }
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function parseEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}

export function getEnv(): Env {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function isGoogleConfigured(env: Env = getEnv()): boolean {
  return Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
}

export function isCloudinaryConfigured(env: Env = getEnv()): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

export function isBrevoConfigured(env: Env = getEnv()): boolean {
  return Boolean(env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL && env.BREVO_SENDER_NAME);
}
