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

    await page.goto("/sign-in");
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
