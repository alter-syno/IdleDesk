import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAgentApi } from "@/Lib/Api/Client";
import { prisma } from "@/Lib/Database/Prisma";

function secureEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  const expected = process.env.TICK_SECRET || process.env.CRON_SECRET || "";
  if (!expected) {
    return NextResponse.json({ error: "TICK_SECRET not configured" }, { status: 503 });
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token || !secureEqual(token, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await prisma.mockWorkspace.findMany({
    select: { userId: true },
  });

  const api = getAgentApi();
  let processedUsers = 0;
  for (const row of rows) {
    await api.listAgents(row.userId);
    processedUsers += 1;
  }

  return NextResponse.json({ ok: true, processedUsers });
}
