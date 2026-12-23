import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { getSessionUser } from "@/Lib/Auth/Session";
import { prisma } from "@/Lib/Database/Prisma";
import { sendTestEmailAlert } from "@/Lib/Mail/Brevo";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";

export async function POST(request: Request) {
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

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { email: true, name: true, username: true },
    });
    const toEmail = dbUser?.email || user.email;
    const toName = dbUser?.name || dbUser?.username || user.name || "IdleDesk user";

    if (!toEmail) {
      return errorJson(400, "MISSING_EMAIL", "No email address is attached to your account.");
    }

    const prefs = await getAgentApi().getPreferences(user.id);
    const result = await sendTestEmailAlert(toEmail, toName, prefs.timezone);

    if (result.skipped) {
      return errorJson(
        503,
        "EMAIL_NOT_CONFIGURED",
        "Brevo API key or sender address is not configured on this server."
      );
    }

    return NextResponse.json({
      ok: true,
      toEmail,
      status: result.status ?? 201,
      messageId: result.messageId ?? null,
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Brevo")) {
      return errorJson(502, "EMAIL_DELIVERY_FAILED", error.message);
    }
    return handleApiError(error);
  }
}
