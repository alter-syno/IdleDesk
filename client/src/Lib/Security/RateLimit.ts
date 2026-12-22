import { prisma } from "@/Lib/Database/Prisma";

export interface RateLimitPolicy {
  limit: number;
  windowMs: number;
}

export const RATE_LIMIT_POLICIES = {
  signIn: { limit: 5, windowMs: 15 * 60 * 1000 },
  signUp: { limit: 3, windowMs: 60 * 60 * 1000 },
  passwordReset: { limit: 3, windowMs: 60 * 60 * 1000 },
  mutation: { limit: 60, windowMs: 60 * 1000 },
} as const satisfies Record<string, RateLimitPolicy>;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function checkRateLimit(
  key: string,
  policy: RateLimitPolicy
): Promise<RateLimitResult> {
  const now = new Date();
  const windowCutoff = new Date(now.getTime() - policy.windowMs);

  const rows = await prisma.$queryRaw<Array<{ count: number; windowStart: Date }>>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE
    SET
      "count" = CASE
        WHEN "RateLimit"."windowStart" < ${windowCutoff} THEN 1
        ELSE "RateLimit"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "RateLimit"."windowStart" < ${windowCutoff} THEN ${now}
        ELSE "RateLimit"."windowStart"
      END
    RETURNING "count", "windowStart"
  `;

  const row = rows[0];
  const count = Number(row?.count ?? 1);
  const windowStart = row?.windowStart ? new Date(row.windowStart) : now;
  const resetAtMs = windowStart.getTime() + policy.windowMs;
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - now.getTime()) / 1000));

  return {
    allowed: count <= policy.limit,
    remaining: Math.max(0, policy.limit - count),
    retryAfterSeconds,
  };
}
