import { NextResponse } from "next/server";
import { getSessionUser } from "@/Lib/Auth/Session";
import { createCloudinarySignature } from "@/Lib/Cloudinary/Upload";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";
import { errorJson, requireMutationRateLimit, requireValidOrigin } from "@/Lib/Security/RouteGuard";

export async function POST(request: Request) {
  const originError = requireValidOrigin(request);
  if (originError) {
    return originError;
  }

  if (!isCloudinaryConfigured()) {
    return errorJson(404, "NOT_CONFIGURED", "Image upload is not configured");
  }

  const user = await getSessionUser();
  if (!user) {
    return errorJson(401, "UNAUTHORIZED", "Authentication required");
  }

  const rateError = await requireMutationRateLimit(user.id);
  if (rateError) {
    return rateError;
  }

  const payload = createCloudinarySignature(user.id);
  return NextResponse.json(payload);
}
