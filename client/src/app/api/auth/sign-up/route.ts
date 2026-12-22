import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getDefaultAvatarForUser } from "@/Lib/Auth/Avatars";
import { hashPassword } from "@/Lib/Auth/Password";
import { createVerificationToken, VERIFY_TOKEN_TTL_MINUTES } from "@/Lib/Auth/Tokens";
import { getEnv } from "@/Lib/Config/Env";
import { prisma } from "@/Lib/Database/Prisma";
import { sendVerificationEmail } from "@/Lib/Mail/Brevo";
import { getClientIp } from "@/Lib/Security/Origin";
import { checkRateLimit, RATE_LIMIT_POLICIES } from "@/Lib/Security/RateLimit";
import { errorJson, requireValidOrigin } from "@/Lib/Security/RouteGuard";
import { createAvatarImageSchema, signUpSchema } from "@/Lib/Security/Validation";

export async function POST(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  const env = getEnv();
  if (!env.ALLOW_SIGNUP) {
    return errorJson(403, "SIGNUP_DISABLED", "Sign-ups are currently disabled");
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorJson(400, "INVALID_JSON", "Invalid request body");
  }

  const parsed = signUpSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (key && !fields[key]) {
        fields[key] = issue.message;
      }
    }
    return errorJson(400, "VALIDATION_ERROR", "Please check your details", fields);
  }

  const imageCheck = createAvatarImageSchema().safeParse(parsed.data.image);
  if (!imageCheck.success) {
    return errorJson(400, "VALIDATION_ERROR", "Invalid profile image", {
      image: "Invalid profile image selection",
    });
  }

  const ip = getClientIp(request);
  const ipRate = await checkRateLimit(`signup:ip:${ip}`, RATE_LIMIT_POLICIES.signUp);
  if (!ipRate.allowed) {
    return errorJson(
      429,
      "RATE_LIMITED",
      "Too many sign-up attempts. Please try again later.",
      undefined,
      { "Retry-After": String(ipRate.retryAfterSeconds) }
    );
  }

  const { email, username, name, password } = parsed.data;
  const [existingEmail, existingUsername] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.user.findUnique({ where: { username }, select: { id: true } }),
  ]);

  if (existingEmail) {
    return errorJson(409, "EMAIL_TAKEN", "An account with this email already exists", {
      email: "Email is already registered",
    });
  }
  if (existingUsername) {
    return errorJson(409, "USERNAME_TAKEN", "This username is already taken", {
      username: "Username is already taken",
    });
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email,
      username,
      name,
      passwordHash,
      image: imageCheck.data ?? null,
      profileCompleted: true,
      emailVerified: env.ALLOW_UNVERIFIED_SIGNUP ? new Date() : null,
    },
  });

  if (!user.image) {
    await prisma.user.update({
      where: { id: user.id },
      data: { image: getDefaultAvatarForUser(user.id) },
    });
  }

  await getAgentApi()
    .updateRecipient(user.id, { email: user.email, displayName: name })
    .catch(() => {});

  if (!env.ALLOW_UNVERIFIED_SIGNUP) {
    const token = await createVerificationToken(user.email, "VERIFY", VERIFY_TOKEN_TTL_MINUTES);
    await sendVerificationEmail(user.email, name, token).catch(() => {});
  }

  return NextResponse.json(
    {
      ok: true,
      requiresVerification: !env.ALLOW_UNVERIFIED_SIGNUP,
    },
    { status: 201 }
  );
}
