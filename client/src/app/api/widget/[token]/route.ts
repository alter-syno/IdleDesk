import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { handleApiError } from "@/Lib/Security/RouteGuard";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { token } = await context.params;
  try {
    const data = await getAgentApi().getPublicWidget(token);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
