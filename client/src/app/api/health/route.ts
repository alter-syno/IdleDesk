import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { handleApiError } from "@/Lib/Security/RouteGuard";

export async function GET() {
  try {
    await getAgentApi().health();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
