import { test, expect, type Page } from "@playwright/test";

async function forceStops(page: Page, ...values: number[]) {
  await page.evaluate((stops) => {
    Object.defineProperty(crypto, "getRandomValues", {
      configurable: true,
      value: (a: Uint32Array) => a.fill(stops.shift() ?? 0),
    });
  }, values);
}
test("Classic shows the exact winning symbols, then clears them on a miss", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#/cherry");
  const spin = page.locator("[data-play]");
  await expect(spin).toBeVisible();
  await forceStops(page, 11, 1, 2, 0, 0, 0);
  await spin.click();
  await expect(page.locator(".result")).toHaveText("6 chips");
  await expect(page.locator(".goldLine circle")).toHaveCount(3);
  await expect(page.locator(".marker.lit[aria-label=Cherry]")).toHaveCount(3);
  await spin.click();
  await expect(page.locator(".result")).toHaveText("No match");
  await expect(page.locator(".marker.lit")).toHaveCount(0);
  await page.locator(".modeBar").getByText("Lines").click();
  await page.locator(".quickLines").getByText("9").click();
  await expect(page.locator(".lineMap svg")).toHaveCount(9);
  await page.locator(".modeBar").getByText("Ways").click();
  await expect(page.locator(".meter")).toContainText("27 ways");
});
test("50 lines, multiple wins, bonus lock and recovery on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#/vault");
  await page.locator(".modeBar").getByText("Lines").click();
  await page.locator(".quickLines").getByText("50").click();
  await page.getByLabel("Chips per line").selectOption("2");
  await expect(page.locator(".lineMap svg")).toHaveCount(50);
  await expect(page.locator(".meter")).toContainText("Stake100");
  await forceStops(page, 11, 11, 11, 11, 11);
  const spin = page.locator("[data-play]");
  await spin.click();
  await expect(spin).toContainText("12 left");
  await expect(page.locator(".result")).toHaveText("5080 chips");
  await expect(page.locator(".marker.lit[aria-label=Star]")).toHaveCount(5);
  await page.getByTitle("Next win").click();
  await expect(page.locator(".goldLine")).toBeVisible();
  await page.getByTitle("Previous win").click();
  await expect(page.locator(".winTicker")).toContainText("Jackpot");
  await expect(page.locator(".marker.lit")).toHaveCount(5);
  await page.reload();
  await expect(spin).toContainText("12 left");
  await expect(page.getByLabel("Chips per line")).toBeDisabled();
  await expect(page.locator(".meter")).toContainText("StakeFree");
  await forceStops(page, 11, 11, 11, 11, 11);
  await spin.click();
  await expect(spin).toContainText("11 left");
  await expect(page.locator(".result")).toHaveText("10160 chips");
  page.once("dialog", (dialog) => dialog.accept());
  await page.keyboard.press("r");
  await expect(page.getByLabel("Chips per line")).toBeEnabled();
  await expect(spin).toHaveText("Spin");
});
test("stacked Ways, reel wrap and independent timing", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 790 });
  await page.goto("./#/vault");
  await page.locator(".modeBar").getByText("Ways").click();
  await page.getByLabel("Rows").selectOption("5");
  await page.getByLabel("Spin duration").press("Home");
  await page.reload();
  await expect(page.getByLabel("Spin duration")).toHaveValue("1");
  await expect(page.locator(".meter")).toContainText("3,125 ways");
  await forceStops(page, 33, 33, 33, 33, 33);
  await page.locator("[data-play]").click();
  await expect(page.locator(".winTicker")).toContainText("wins");
  await page.getByTitle("Next win").click();
  await expect(page.locator(".winTicker")).toContainText("243 ways");
  await expect(page.locator(".marker.lit")).toHaveCount(15);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.goto("./#/dice");
  await page.getByLabel("Roll duration").press("End");
  await page.reload();
  await expect(page.getByLabel("Roll duration")).toHaveValue("8");
  await page.goto("./#/dogs");
  await expect(page.locator("h1")).toHaveText("Horse Racing");
  await page.goto("./#/vault");
  await expect(page.getByLabel("Spin duration")).toHaveValue("1");
});
