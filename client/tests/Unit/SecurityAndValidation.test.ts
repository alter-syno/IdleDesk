import { describe, expect, it } from "vitest";
import { parseEnv } from "@/Lib/Config/Env";
import { isAllowedAvatarImage } from "@/Lib/Auth/Avatars";
import { ALLOWED_AVATAR_FORMATS, MAX_AVATAR_BYTES } from "@/Lib/Cloudinary/Upload";
import { verifyOrigin } from "@/Lib/Security/Origin";
import { createAgentSchema, passwordSchema, signUpSchema } from "@/Lib/Security/Validation";
import { MockAgentApi } from "@/Lib/Api/MockAgentApi";
import {
  ANTIGRAVITY_PLANS,
  isFreeAntigravityPlan,
  migrateAntigravityAgent,
} from "@/Lib/Limits/AntigravityRules";

describe("Environment validation", () => {
  const validEnv = {
    APP_NAME: "IdleDesk",
    NEXT_PUBLIC_APP_NAME: "IdleDesk",
    APP_URL: "https://idledesk.vercel.app",
    DATABASE_URL: "postgresql://localhost:5432/db",
    DIRECT_URL: "postgresql://localhost:5432/db",
    AUTH_SECRET: "super-secret-value",
    API_MODE: "mock",
  };

  it("accepts valid mock config", () => {
    const parsed = parseEnv(validEnv);
    expect(parsed.APP_NAME).toBe("IdleDesk");
  });

  it("fails naming the missing variable", () => {
    const { AUTH_SECRET, ...rest } = validEnv;
    expect(AUTH_SECRET).toBeDefined();
    expect(() => parseEnv(rest)).toThrow(/AUTH_SECRET/);
  });

  it("requires http backend vars when API_MODE=http", () => {
    expect(() => parseEnv({ ...validEnv, API_MODE: "http" })).toThrow(/JWT_PRIVATE_KEY/);
  });
});

describe("Security & validation", () => {
  it("enforces minimum 12-character password", () => {
    expect(passwordSchema.safeParse("short123").success).toBe(false);
    expect(passwordSchema.safeParse("valid-password-123").success).toBe(true);
  });

  it("rejects malformed sign-up payloads", () => {
    const result = signUpSchema.safeParse({
      email: "not-an-email",
      username: "x",
      name: "",
      password: "123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects disguised SVG or external avatar URLs", () => {
    expect(isAllowedAvatarImage("/Avatars/Female01.svg", "mycloud")).toBe(true);
    expect(
      isAllowedAvatarImage(
        "https://res.cloudinary.com/mycloud/image/upload/v1/avatar.png",
        "mycloud"
      )
    ).toBe(true);
    expect(isAllowedAvatarImage("https://evil.example/a.svg", "mycloud")).toBe(false);
    expect(
      isAllowedAvatarImage("https://res.cloudinary.com/othercloud/image/upload/v1/a.png", "mycloud")
    ).toBe(false);
    expect(ALLOWED_AVATAR_FORMATS).not.toContain("svg");
    expect(MAX_AVATAR_BYTES).toBe(2 * 1024 * 1024);
  });

  it("rejects oversized or malformed agent payloads", () => {
    const tooLongName = "a".repeat(81);
    const res = createAgentSchema.safeParse({
      name: tooLongName,
      presetKey: "claude-code",
      plan: "pro",
      purchaseDate: new Date().toISOString(),
      limits: [],
    });
    expect(res.success).toBe(false);
  });

  it("verifies same-origin on state-changing requests", () => {
    process.env.APP_URL = "https://idledesk.vercel.app";
    process.env.APP_NAME = "IdleDesk";
    process.env.NEXT_PUBLIC_APP_NAME = "IdleDesk";
    process.env.DATABASE_URL = "postgresql://localhost:5432/db";
    process.env.DIRECT_URL = "postgresql://localhost:5432/db";
    process.env.AUTH_SECRET = "secret";
    process.env.API_MODE = "mock";

    const good = new Request("https://idledesk.vercel.app/api/agents", {
      method: "POST",
      headers: { origin: "https://idledesk.vercel.app" },
    });
    const evil = new Request("https://idledesk.vercel.app/api/agents", {
      method: "POST",
      headers: { origin: "https://attacker.example" },
    });
    expect(verifyOrigin(good)).toBe(true);
    expect(verifyOrigin(evil)).toBe(false);
  });
});

describe("MockAgentApi user isolation & state machine", () => {
  it("isolates created agents per userId and returns 404 for cross-user access", async () => {
    const api = new MockAgentApi();
    const created = await api.createAgent("user-a-isolated", {
      name: "Private Agent",
      presetKey: "claude-code",
      plan: "pro",
      logoUrl: null,
      purchaseDate: new Date().toISOString(),
      limits: [{ type: "FIVE_HOUR", scope: "Session", nextResetAt: null }],
    });
    await expect(api.getAgent("user-b-isolated", created.id)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("starts FIVE_HOUR limit and rejects future startedAt", async () => {
    const api = new MockAgentApi();
    const created = await api.createAgent("user-start-test", {
      name: "Test Agent",
      presetKey: "claude-code",
      plan: "pro",
      logoUrl: null,
      purchaseDate: new Date().toISOString(),
      limits: [{ type: "FIVE_HOUR", scope: "Session", nextResetAt: null }],
    });
    const fiveHour = created.limits.find((l) => l.type === "FIVE_HOUR");
    expect(fiveHour).toBeDefined();
    const started = await api.startLimit("user-start-test", created.id, fiveHour!.id, {});
    expect(started.limits[0].status).toBe("COOLING");
    expect(started.limits[0].nextResetAt).not.toBeNull();
    await expect(
      api.startLimit("user-start-test", created.id, fiveHour!.id, {})
    ).rejects.toMatchObject({ status: 409 });
    const futureIso = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await expect(
      api.startLimit("user-start-test", created.id, fiveHour!.id, {
        startedAt: futureIso,
      })
    ).rejects.toMatchObject({ status: 409 });
  });
});

describe("Antigravity limit rules & migration", () => {
  it("enforces Free/AI Plus as weekly Gemini only and Pro/Ultra as 4 separate limits", () => {
    const free = ANTIGRAVITY_PLANS.find((p) => p.key === "free");
    const plus = ANTIGRAVITY_PLANS.find((p) => p.key === "ai-plus");
    const pro = ANTIGRAVITY_PLANS.find((p) => p.key === "ai-pro");
    const ultra = ANTIGRAVITY_PLANS.find((p) => p.key === "ai-ultra");

    expect(isFreeAntigravityPlan("free")).toBe(true);
    expect(isFreeAntigravityPlan("ai-plus")).toBe(true);
    expect(isFreeAntigravityPlan("ai-pro")).toBe(false);

    expect(free?.limits).toHaveLength(1);
    expect(free?.limits[0]).toMatchObject({ type: "WEEKLY", scope: "Gemini models" });
    expect(plus?.limits).toHaveLength(1);
    expect(plus?.limits[0]).toMatchObject({ type: "WEEKLY", scope: "Gemini models" });

    expect(pro?.limits).toHaveLength(4);
    expect(ultra?.limits).toHaveLength(4);
  });

  it("migrates legacy standard Antigravity agents without losing reset times", () => {
    const future = new Date(Date.now() + 3600_000).toISOString();
    const migrated = migrateAntigravityAgent({
      id: "ag-1",
      name: "Antigravity",
      presetKey: "antigravity",
      plan: "standard",
      logoUrl: null,
      purchaseDate: "2026-01-01T00:00:00.000Z",
      limits: [
        {
          id: "l1",
          type: "FIVE_HOUR",
          scope: "Quota",
          anchor: "FIRST_USE",
          windowMinutes: 300,
          nextResetAt: future,
          status: "COOLING",
          alertsEnabled: true,
        },
        {
          id: "l2",
          type: "WEEKLY",
          scope: "Weekly pool",
          anchor: "FIXED",
          windowMinutes: null,
          nextResetAt: future,
          status: "COOLING",
          alertsEnabled: false,
        },
      ],
    });
    expect(migrated.plan).toBe("ai-pro");
    expect(migrated.limits).toHaveLength(4);
    expect(migrated.limits[0].nextResetAt).toBe(future);
    expect(migrated.limits[1].nextResetAt).toBe(future);
    expect(migrated.limits[1].alertsEnabled).toBe(false);
  });
});
