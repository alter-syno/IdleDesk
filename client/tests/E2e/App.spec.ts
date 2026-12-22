import http from "node:http";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile", width: 320, height: 640 },
  { name: "tablet", width: 768, height: 900 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const vp of VIEWPORTS) {
  test(`landing and auth pages render cleanly at ${vp.width}px`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    if (vp.width === 1440) {
      const demoBtn = page.getByRole("button", { name: "I hit my limit" });
      await expect(demoBtn).toBeVisible();
      await demoBtn.click();
      await expect(page.getByRole("button", { name: "5-hour timer running" })).toBeVisible({
        timeout: 10000,
      });
    }

    await page.goto("/sign-in");
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await page.getByRole("button", { name: /Sign in with email/i }).click();
    await expect(page.locator("input[type='email']")).toBeVisible();
    await expect(page.locator("input[type='password']")).toBeVisible();

    await page.goto("/sign-up");
    await expect(page.locator("input[type='email']")).toBeVisible();
  });
}

test("embed route allows framing and handles invalid token", async ({ page }) => {
  const response = await page.goto("/embed/invalid-token");
  expect(response?.status()).toBe(200);
  const headers = response?.headers() ?? {};
  expect(headers["content-security-policy"]).toContain("frame-ancestors *");
});

test("unauthenticated API routes return 401", async ({ request }) => {
  const agents = await request.get("/api/agents");
  expect(agents.status()).toBe(401);
  const notifs = await request.get("/api/notifications");
  expect(notifs.status()).toBe(401);
});

test("widget token create, cross-origin iframe embed, and revoke flow", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const suffix = Date.now().toString(36);
  const email = `e2e_${suffix}@example.com`;
  const username = `e2e_${suffix}`;
  const password = "e2e-strong-password-123";

  const signUpRes = await page.request.post("/api/auth/sign-up", {
    headers: {
      Origin: "http://127.0.0.1:3000",
      "X-Forwarded-For": `198.51.100.${(Date.now() % 200) + 1}`,
    },
    data: {
      name: "E2E Tester",
      username,
      email,
      password,
      image: "/Avatars/Female01.svg",
    },
  });
  expect([200, 201]).toContain(signUpRes.status());

  await page.goto("/sign-in");
  await page.getByRole("button", { name: /Sign in with email/i }).click();
  await page.fill("#signin-email", email);
  await page.fill("#signin-password", password);
  await page.click("button[type='submit']");
  await page.waitForURL("**/dashboard", { timeout: 15000 });

  const createAgentRes = await page.request.post("/api/agents", {
    headers: { Origin: "http://127.0.0.1:3000" },
    data: {
      name: "Claude Code",
      presetKey: "claude-code",
      plan: "pro",
      logoUrl: null,
      purchaseDate: new Date().toISOString(),
      limits: [
        {
          type: "FIVE_HOUR",
          scope: "Session",
          nextResetAt: new Date(Date.now() + 90 * 60 * 1000).toISOString(),
        },
      ],
    },
  });
  expect(createAgentRes.status()).toBe(201);

  for (let i = 2; i <= 5; i++) {
    const extraRes = await page.request.post("/api/agents", {
      headers: { Origin: "http://127.0.0.1:3000" },
      data: {
        name: `Agent ${i}`,
        presetKey: "cursor",
        plan: "pro",
        logoUrl: null,
        purchaseDate: new Date().toISOString(),
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Session",
            nextResetAt: null,
          },
        ],
      },
    });
    expect(extraRes.status()).toBe(201);
  }

  await page.goto("/dashboard");
  await expect(page.getByText("Claude Code").first()).toBeVisible({ timeout: 10000 });
  await expect(page.getByText("Agent 5").first()).toBeVisible({ timeout: 10000 });
  await page.reload();
  await expect(page.getByText("Claude Code").first()).toBeVisible({ timeout: 10000 });
  await expect(page.getByText("Agent 5").first()).toBeVisible({ timeout: 10000 });

  await page.getByRole("button", { name: "Start", exact: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Start window" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 10000 });
  await expect(page.getByRole("button", { name: "Start", exact: true })).toHaveCount(3, {
    timeout: 10000,
  });

  await page.locator("a[aria-label='Profile settings']").hover();
  const overflowDesktop = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflowDesktop).toBe(false);

  await page.goto("/agents/new");
  await page.getByRole("button", { name: "Antigravity" }).click();
  await page.getByRole("button", { name: "Free" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Gemini models")).toBeVisible();
  await expect(page.getByText("Claude & GPT models")).toHaveCount(0);

  await page.goto("/dashboard");

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await page.getByRole("button", { name: "Expand sidebar" }).click();

  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/settings");
  await expect(page.getByText("Sidebar preview")).toBeVisible({ timeout: 10000 });

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Claude Code", exact: true })).toBeVisible({
    timeout: 10000,
  });
  await page.reload();
  await expect(page.getByRole("link", { name: "Claude Code", exact: true })).toBeVisible({
    timeout: 10000,
  });

  await page.locator("a[aria-label='Profile settings']").hover();
  const overflowMobile = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflowMobile).toBe(false);

  await page.goto("/dashboard");
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/embeds");
  await expect(page.getByRole("heading", { name: "Active tokens" })).toBeVisible({
    timeout: 10000,
  });
  const widgetLabelInput = page.locator("#widget-label");
  await expect(widgetLabelInput).toBeEditable();
  await widgetLabelInput.click();
  await widgetLabelInput.fill("Notion Sidebar");
  await expect(widgetLabelInput).toHaveValue("Notion Sidebar");
  await page.getByRole("button", { name: "Create", exact: true }).click();

  await page.fill("#reauth-password", password);
  await page.click("[role='dialog'] button[type='submit']");

  const tokenCode = page.locator("code").first();
  await expect(tokenCode).toBeVisible({ timeout: 10000 });
  const token = (await tokenCode.innerText()).trim();
  expect(token.length).toBeGreaterThan(16);

  await expect(page.locator("iframe[title='Widget live preview']")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Notion Sidebar")).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(`${token.slice(0, 8)}••••`)).toBeVisible();
  await expect(page.getByText(token)).toHaveCount(0);

  const embedSrc = `http://127.0.0.1:3000/embed/${encodeURIComponent(token)}?theme=light&size=standard`;
  const html = `<!doctype html><html><body style="font-family:sans-serif;padding:24px;background:#f3f4f6"><h3>External Site (localhost:3456)</h3><iframe src="${embedSrc}" width="340" height="240" style="border:0;border-radius:12px;"></iframe></body></html>`;
  const extServer = http.createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });
  await new Promise<void>((resolve) => extServer.listen(3456, "127.0.0.1", resolve));

  const anonContext = await browser.newContext();
  const anonPage = await anonContext.newPage();
  try {
    await anonPage.goto("http://localhost:3456/");
    const frame = anonPage.frameLocator("iframe");
    await expect(frame.getByText("Claude Code")).toBeVisible({ timeout: 10000 });
    await expect(frame.getByText(/\d+h \d+m|\d+m \d+s/).first()).toBeVisible();
  } finally {
    await anonContext.close();
    await new Promise<void>((resolve) => extServer.close(() => resolve()));
  }

  await page.getByRole("button", { name: "Revoke" }).first().click();
  await page.fill("#reauth-password", password);
  await page.click("[role='dialog'] button[type='submit']");
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("No widget tokens created yet.")).toBeVisible({ timeout: 10000 });

  const revokedRes = await page.request.get(`/api/widget/${encodeURIComponent(token)}`);
  expect(revokedRes.status()).toBe(404);
});

test("animations respect reduced motion and run smoothly on throttled mobile", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 700 });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });

  await page.goto("/");
  await expect(page.getByRole("button", { name: "I hit my limit" })).toBeVisible();
  await page.getByRole("button", { name: "I hit my limit" }).click();
  await expect(page.getByRole("button", { name: "5-hour timer running" })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
});

test("SEO metadata, OG images, brand visuals, sitemap, and robots return 200 while signed out", async ({
  request,
}) => {
  const assetPaths = [
    "/brand/idledesk-icon.png",
    "/brand/home-hero.png",
    "/brand/auth-visual.png",
    "/brand/icon-192.png",
    "/og/og-home.png",
    "/og/og-sign-in.png",
    "/og/og-claude-code-limits.png",
    "/og/og-cursor-limits.png",
    "/og/og-antigravity-limits.png",
    "/og/og-default.png",
    "/icon.png",
    "/apple-icon.png",
    "/manifest.webmanifest",
    "/sitemap.xml",
    "/robots.txt",
  ];

  for (const path of assetPaths) {
    const res = await request.get(path);
    expect(res.status(), `Expected 200 for ${path}`).toBe(200);
  }

  const robotsText = await (await request.get("/robots.txt")).text();
  expect(robotsText).toContain("Sitemap:");
  expect(robotsText).not.toContain("Disallow: /dashboard");
  expect(robotsText).not.toContain("Disallow: /sign-in");

  const sitemapText = await (await request.get("/sitemap.xml")).text();
  expect(sitemapText).toContain("/guides/claude-code-limits");
  expect(sitemapText).toContain("/guides/cursor-limits");
  expect(sitemapText).toContain("/guides/antigravity-limits");
  expect(sitemapText).not.toContain("/dashboard");
  expect(sitemapText).not.toContain("/sign-in");

  const pagesToVerify = [
    {
      path: "/",
      ogImage: "/og/og-home.png",
      noindex: false,
      expectJsonLd: true,
    },
    {
      path: "/guides/claude-code-limits",
      ogImage: "/og/og-claude-code-limits.png",
      noindex: false,
      expectJsonLd: false,
    },
    {
      path: "/guides/cursor-limits",
      ogImage: "/og/og-cursor-limits.png",
      noindex: false,
      expectJsonLd: false,
    },
    {
      path: "/guides/antigravity-limits",
      ogImage: "/og/og-antigravity-limits.png",
      noindex: false,
      expectJsonLd: false,
    },
    {
      path: "/sign-in",
      ogImage: "/og/og-sign-in.png",
      noindex: true,
      expectJsonLd: false,
    },
    {
      path: "/sign-up",
      ogImage: "/og/og-default.png",
      noindex: true,
      expectJsonLd: false,
    },
  ];

  for (const entry of pagesToVerify) {
    const res = await request.get(entry.path);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain('name="google-site-verification"');
    expect(html).toContain("n4IbAxGUI2dQJHsZ3ov6QvBI4ChZQ__1xzUOYbMtGuk");
    expect(html).toContain('rel="canonical"');
    expect(html).toContain(entry.ogImage);
    expect(html).toContain("summary_large_image");
    if (entry.noindex) {
      expect(html).toContain("noindex");
    } else {
      expect(html).not.toContain('name="robots" content="noindex');
    }
    if (entry.expectJsonLd) {
      expect(html).toContain('"@type":"WebSite"');
      expect(html).toContain('"@type":"SoftwareApplication"');
    }
  }
});
