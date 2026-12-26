import { test, expect } from "@playwright/test";
import { fruits, gems, lineAward, lines } from "../src/party";
for (const width of [375, 1440])
  test(
    "all additional tables offline " + width,
    async ({ page, context }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize({ width, height: width < 500 ? 812 : 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("./");
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await expect(page.locator(".cards a")).toHaveCount(16);
      await expect
        .poll(() =>
          page
            .locator(".cards img")
            .evaluateAll(
              (imgs) =>
                imgs.filter((el) => (el as HTMLImageElement).naturalWidth > 0)
                  .length,
            ),
        )
        .toBe(16);
      await page.screenshot({
        path: info.outputPath("lobby.png"),
        fullPage: true,
      });
      await context.setOffline(true);
      await page.reload();
      const play = page.locator("[data-play]");
      async function action() {
        await play.click();
        await expect(play).toBeEnabled({ timeout: 8000 });
      }
      for (const id of [
        "baccarat",
        "blackjack",
        "higher",
        "dragon",
        "keno",
        "war",
        "drop",
        "dogs",
        "bingo",
        "cherry",
        "vault",
      ]) {
        await page.locator('a[href="#/' + id + '"]').click();
        await expect(play).toBeVisible();
        if (id === "drop") {
          for (let n = 0; n < 5; n++) {
            await page.getByText("Spread evenly").click();
            await action();
            await expect(page.locator(".door.open")).toHaveCount(1);
            if (n < 4) {
              await play.click();
              await expect(play).toBeDisabled();
            }
          }
          await expect(play).toHaveText("Play again");
        } else {
          if (id === "keno") await page.getByText("Quick pick").click();
          await action();
        }
        if (id === "higher") {
          await action();
          if ((await play.innerText()) === "Higher") {
            await page.getByText("Lower", { exact: true }).click();
            await expect(play).toBeEnabled();
          }
        }
        if (id === "blackjack") {
          const stand = page.getByText("Stand", { exact: true });
          if (await stand.isVisible()) {
            await stand.click();
            await expect(play).toBeEnabled();
          }
          await page.getByLabel("Blackjack mode").selectOption("1");
          await action();
          await expect(play).toHaveText("Reveal dealer");
          await action();
          await expect(page.locator(".playing.back")).toHaveCount(0);
        }
        if (id === "war" && (await play.innerText()) === "Go to war")
          await action();
        if (id === "keno" || id === "bingo") {
          if (id === "bingo") await action();
          await expect(page.locator(".called")).toHaveCount(
            id === "keno" ? 20 : 2,
          );
          await page.emulateMedia({ media: "print" });
          await expect(page.locator(".paper section")).toHaveCount(4);
          await expect(page.locator(".paper")).toBeVisible();
          await page.emulateMedia({ media: "screen" });
        }
        if (id === "cherry" || id === "vault") {
          for (let j = 0; j < 3; j++) {
            await action();
            const vault = id === "vault";
            const rows = await page.locator(".window").evaluateAll((reels) =>
              reels.map((reel) => {
                const { top, bottom } = reel.getBoundingClientRect();
                return Array.from(reel.querySelectorAll(".symbol"))
                  .filter((el) => {
                    const box = el.getBoundingClientRect();
                    return (
                      box.top + box.height / 2 > top &&
                      box.bottom - box.height / 2 < bottom
                    );
                  })
                  .map((el) => el.getAttribute("aria-label")!);
              }),
            );
            rows.forEach((x) => expect(x).toHaveLength(3));
            const total = lines.slice(0, vault ? 5 : 1).reduce(
              (a, l) =>
                a +
                lineAward(
                  rows.map((r, i) => (vault ? gems : fruits).indexOf(r[l[i]])),
                  vault,
                ).amount,
              0,
            );
            expect(await page.locator(".result").innerText()).toBe(
              total ? total + (total === 1 ? " chip" : " chips") : "No match",
            );
          }
        }
        if (id !== "higher")
          await expect(page.locator(".history span").first()).toBeAttached();
        await page.screenshot({
          path: info.outputPath(id + ".png"),
          fullPage: true,
        });
        expect(
          await page.evaluate(() => document.body.scrollWidth),
          id,
        ).toBeLessThanOrEqual(width);
        await page.getByTitle("Lobby").click();
      }
      expect(errors).toEqual([]);
    },
  );

test("regular motion, categories and existing sound preferences", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() =>
    localStorage.setItem(
      "cn:prefs",
      JSON.stringify({
        games: [false, true, true, true, true],
        speed: 2,
        mute: true,
      }),
    ),
  );
  await page.reload();
  await expect(page.getByTitle("Unmute")).toBeVisible();
  await page.getByTitle("Settings").click();
  await page.getByText("Game audio").click();
  const toggles = page.locator("dialog details input");
  await expect(toggles).toHaveCount(16);
  await expect(toggles.first()).not.toBeChecked();
  await expect(toggles.last()).toBeChecked();
  await page.keyboard.press("Escape");
  for (const [group, id] of [
    ["Slots", "vault"],
    ["Draws", "keno"],
    ["Racing", "dogs"],
    ["Cards", "baccarat"],
  ]) {
    await page.getByRole("button", { name: group, exact: true }).click();
    await page.locator('a[href="#/' + id + '"]').click();
    const play = page.locator("[data-play]");
    await play.click();
    await expect(play).toBeDisabled();
    await expect(play).toBeEnabled({ timeout: 14000 });
    if (id === "keno") await expect(page.locator(".called")).toHaveCount(20);
    if (id === "baccarat")
      await expect(page.locator(".playing.back")).toHaveCount(0);
    await expect(page.locator(".history span")).toHaveCount(1);
    await page.keyboard.press("h");
  }
});
