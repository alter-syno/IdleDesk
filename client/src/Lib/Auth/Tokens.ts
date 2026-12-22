import crypto from "node:crypto";
import type { Purpose } from "@prisma/client";
import { prisma } from "@/Lib/Database/Prisma";

export const VERIFY_TOKEN_TTL_MINUTES = 24 * 60;
export const RESET_TOKEN_TTL_MINUTES = 30;

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createVerificationToken(
  identifier: string,
  purpose: Purpose,
  ttlMinutes: number
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({
      where: { identifier, purpose },
    }),
    prisma.verificationToken.create({
      data: {
        tokenHash,
        identifier,
        purpose,
        expiresAt,
      },
    }),
  ]);

  return rawToken;
}

export async function consumeVerificationToken(
  rawToken: string,
  purpose: Purpose
): Promise<string | null> {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.purpose !== purpose) {
    return null;
  }

  const deleted = await prisma.verificationToken.deleteMany({
    where: { id: record.id, tokenHash },
  });

  if (deleted.count === 0) {
    return null;
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  return record.identifier;
}
