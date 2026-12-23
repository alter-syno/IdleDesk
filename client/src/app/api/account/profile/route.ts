import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import { prisma } from "@/Lib/Database/Prisma";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";
import { createAvatarImageSchema, updateProfileSchema } from "@/Lib/Security/Validation";

async function extractGooglePicture(userId: string): Promise<string | null> {
  const googleAccount = await prisma.account.findFirst({
    where: { userId, provider: "google" },
    select: { id_token: true, access_token: true },
  });
  if (!googleAccount) return null;

  if (googleAccount.id_token) {
    try {
      const parts = googleAccount.id_token.split(".");
      if (parts.length >= 2 && parts[1]) {
        const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
          picture?: unknown;
        };
        if (typeof payload.picture === "string" && payload.picture.startsWith("https://")) {
          return payload.picture;
        }
      }
    } catch {}
  }

  if (googleAccount.access_token) {
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${googleAccount.access_token}` },
      });
      if (res.ok) {
        const info = (await res.json()) as { picture?: unknown };
        if (typeof info.picture === "string" && info.picture.startsWith("https://")) {
          return info.picture;
        }
      }
    } catch {}
  }

  return null;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  const [dbUser, googleImage] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        image: true,
        passwordHash: true,
      },
    }),
    extractGooglePicture(user.id),
  ]);
  if (!dbUser) {
    return errorJson(404, "NOT_FOUND", "User not found");
  }
  return NextResponse.json({
    id: dbUser.id,
    email: dbUser.email,
    username: dbUser.username,
    name: dbUser.name ?? dbUser.username,
    image: dbUser.image ?? user.image,
    hasPassword: Boolean(dbUser.passwordHash),
    googleImage,
  });
}

export async function PATCH(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }

  const rateError = await requireMutationRateLimit(user.id);
  if (rateError) {
    return rateError;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const [currentUser, googleImage] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { image: true },
    }),
    extractGooglePicture(user.id),
  ]);

  const allowedGoogleOrCurrent =
    parsed.data.image && googleImage && parsed.data.image === googleImage
      ? googleImage
      : (currentUser?.image ?? user.image ?? null);

  const imageCheck = createAvatarImageSchema(allowedGoogleOrCurrent).safeParse(parsed.data.image);
  if (!imageCheck.success) {
    return errorJson(400, "VALIDATION_ERROR", "Invalid profile image selection");
  }

  const existingUsername = await prisma.user.findFirst({
    where: {
      username: parsed.data.username,
      NOT: { id: user.id },
    },
    select: { id: true },
  });
  if (existingUsername) {
    return errorJson(409, "USERNAME_TAKEN", "Username is already taken", {
      username: "Username is already taken",
    });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        username: parsed.data.username,
        ...(parsed.data.image !== undefined ? { image: imageCheck.data ?? null } : {}),
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        image: true,
      },
    });

    await getAgentApi()
      .updateRecipient(user.id, {
        email: updated.email,
        displayName: updated.name ?? updated.username,
      })
      .catch(() => {});

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
