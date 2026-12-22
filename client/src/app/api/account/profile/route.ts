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

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      image: true,
      passwordHash: true,
    },
  });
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

  const imageCheck = createAvatarImageSchema().safeParse(parsed.data.image);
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
