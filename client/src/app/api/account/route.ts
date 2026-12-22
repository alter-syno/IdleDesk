import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { verifyReauth } from "@/Lib/Auth/Reauth";
import { getSessionUser } from "@/Lib/Auth/Session";
import { deleteUserCloudinaryAssets } from "@/Lib/Cloudinary/Upload";
import { prisma } from "@/Lib/Database/Prisma";
import {
  errorJson,
  handleApiError,
  requireMutationRateLimit,
  requireValidOrigin,
} from "@/Lib/Security/RouteGuard";
import { reauthPasswordSchema } from "@/Lib/Security/Validation";

export async function DELETE(request: Request) {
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

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text) {
      body = JSON.parse(text);
    }
  } catch {
    body = {};
  }

  const parsed = reauthPasswordSchema.safeParse(body);
  const reauth = await verifyReauth(user.id, parsed.success ? parsed.data.password : undefined);
  if (!reauth.ok) {
    return errorJson(401, "REAUTH_FAILED", reauth.reason ?? "Re-authentication failed");
  }

  try {
    await getAgentApi().deleteAccount(user.id);
    await deleteUserCloudinaryAssets(user.id);
    await prisma.user.delete({ where: { id: user.id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}
