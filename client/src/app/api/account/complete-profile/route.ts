import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { hashPassword } from "@/Lib/Auth/Password";
import { getSessionUser } from "@/Lib/Auth/Session";
import { prisma } from "@/Lib/Database/Prisma";
import { checkRateLimit, RATE_LIMIT_POLICIES } from "@/Lib/Security/RateLimit";
import { errorJson, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { completeProfileSchema, createAvatarImageSchema } from "@/Lib/Security/Validation";

export async function POST(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return errorJson(401, "UNAUTHORIZED", "Sign in required");
  }

  const rate = await checkRateLimit(
    `mutation:user:${sessionUser.id}`,
    RATE_LIMIT_POLICIES.mutation
  );
  if (!rate.allowed) {
    return errorJson(429, "RATE_LIMITED", "Too many requests");
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = completeProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (key && !fields[key]) {
        fields[key] = issue.message;
      }
    }
    return errorJson(400, "VALIDATION_ERROR", "Please complete all required fields", fields);
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { id: true, email: true, image: true },
  });
  if (!existingUser) {
    return errorJson(404, "NOT_FOUND", "Account not found");
  }

  const imageCheck = createAvatarImageSchema(existingUser.image).safeParse(parsed.data.image);
  if (!imageCheck.success) {
    return errorJson(400, "VALIDATION_ERROR", "Invalid profile image selection", {
      image: "Invalid profile image selection",
    });
  }

  const { name, username, password } = parsed.data;
  const taken = await prisma.user.findFirst({
    where: {
      username,
      id: { not: sessionUser.id },
    },
    select: { id: true },
  });
  if (taken) {
    return errorJson(409, "USERNAME_TAKEN", "This username is already taken", {
      username: "Username is already taken",
    });
  }

  const passwordHash = await hashPassword(password);
  const updated = await prisma.user.update({
    where: { id: sessionUser.id },
    data: {
      name,
      username,
      passwordHash,
      image: imageCheck.data ?? existingUser.image,
      profileCompleted: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      username: true,
      image: true,
      profileCompleted: true,
    },
  });

  await getAgentApi()
    .updateRecipient(updated.id, {
      email: updated.email,
      displayName: updated.name ?? updated.username,
    })
    .catch(() => {});

  return NextResponse.json({
    ok: true,
    user: updated,
  });
}
