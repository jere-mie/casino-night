import { test, expect } from "@playwright/test";
import { mod } from "../src/logic";
for (const width of [1366, 390])
  test("party session at " + width, async ({ page, context }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    await page.goto("./");
    const shot = async (id: string) =>
      page.screenshot({ path: info.outputPath(id + ".png"), fullPage: true });
    const button = (title: string) => page.getByTitle(title, { exact: true });
    const key = (s: string) => page.keyboard.press(s);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await shot("home");
    await button("Mute").click();
    await button("Settings").click();
    const sliders = page.locator("dialog input[type=range]");
    await sliders.first().focus();
    await key("Home");
    await key("ArrowRight");
    await sliders.nth(1).focus();
    await key("Home");
    await key("ArrowRight");
    await sliders.nth(2).focus();
    await key("End");
    await sliders.nth(3).focus();
    await key("End");
    await key("Escape");
    await page.reload();
    await button("Unmute").click();
    await button("Settings").click();
    await expect(sliders.first()).toHaveValue("1");
    await expect(sliders.nth(1)).toHaveValue("1");
    await expect(sliders.nth(2)).toHaveValue("100");
    await sliders.first().focus();
    await key("End");
    await sliders.nth(1).focus();
    await key("End");
    await key("Escape");
    await button("Scoreboard").click();
    await page.getByPlaceholder("Player name").fill("Jo");
    await page.getByText("Add player").click();
    await page.getByText("+", { exact: true }).click();
    await expect(page.locator("dialog b")).toHaveText("105");
    await page.getByText("Undo adjustment").click();
    await expect(page.locator("dialog b")).toHaveText("100");
    await key("Escape");
    await button("TV mode").click();
    await key("f");
    await expect
      .poll(() => page.evaluate(() => !!document.fullscreenElement))
      .toBeTruthy();
    await key("f");
    await button("TV mode").click();
    await context.setOffline(true);
    await page.reload();
    for (const [i, id] of [
      "roulette",
      "horses",
      "dice",
      "plinko",
      "prize",
    ].entries()) {
      await page.locator(".cards a").nth(i).click();
      const play = page.locator("[data-play]");
      await expect(play).toBeEnabled();
      await key("Space");
      await expect(play).toBeDisabled();
      if (i === 0) {
        await key("m");
        await expect(button("Unmute")).toBeVisible();
        await key("m");
      }
      if (i === 1) await page.waitForTimeout(4500);
      if (i === 3 || i === 1) await shot(id + "-mid");
      await expect(play).toBeEnabled({ timeout: 20000 });
      await expect(page.locator(".history span").first()).toBeAttached();
      await shot(id);
      expect(
        await page.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const result = await page
        .locator(".history span")
        .first()
        .textContent()
        .catch(() => null);
      if (i === 0) {
        const win = await page.locator(".result .pocket").innerText();
        await verifyPocket(page, win);
        expect(result).toBe(win);
      }
      if (i === 1) {
        const positions = await page
          .locator("[data-horse]")
          .evaluateAll((els) =>
            els.map((e) =>
              Number(e.getAttribute("transform")!.split(" ")[0].slice(10)),
            ),
          );
        expect(result?.split(" › ")[0]).toBe(
          [
            "Copper King",
            "Midnight",
            "Rocket Run",
            "Silver Star",
            "Wild Clover",
            "Red Baron",
          ][positions.indexOf(Math.max(...positions))],
        );
      }
      if (i === 2) {
        for (const v of await page.locator(".cube").all()) {
          const value = Number((await v.getAttribute("aria-label"))!.slice(4));
          const face = await v
            .locator(".face")
            .nth(value - 1)
            .evaluate((el) => {
              const m = new DOMMatrix(
                getComputedStyle(el.parentElement!).transform,
              ).multiply(new DOMMatrix(getComputedStyle(el).transform));
              return m.m33;
            });
          expect(face).toBeCloseTo(1);
        }
      }
      if (i === 3)
        expect(
          await page.locator('rect[fill="#ffda79"] + text').textContent(),
        ).toBe(result);
      if (i === 4) {
        const angle = await page
          .locator(".stage svg>g")
          .first()
          .getAttribute("transform");
        expect(
          await page
            .locator(".stage g text")
            .nth(Math.floor(mod(-Number(angle!.slice(7, -1))) / 60))
            .textContent(),
        ).toBe(result);
      }
      await key("h");
      await expect(page.locator(".cards")).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

test("TV, reduced motion, variants and persistence", async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#/roulette");
  await page.getByTitle("TV mode").click();
  await page.getByLabel("Wheel type").selectOption("1");
  await page.locator("[data-play]").click();
  await expect(page.locator(".result .pocket")).toBeVisible();
  await page.waitForTimeout(4000);
  await expect(page.locator("body")).toHaveClass(/idle/);
  await page.screenshot({ path: info.outputPath("tv.png") });
  await page.keyboard.press("h");
  await page.locator(".cards a").nth(0).click();
  await expect(page.locator(".history span")).toHaveCount(1);
  await page.keyboard.press("h");
  await page.locator(".cards a").nth(2).click();
  for (let m = 0; m < 6; m++) {
    await page.getByLabel("Game mode").selectOption(String(m));
    await page.locator("[data-play]").click();
    await expect(page.locator(".history span")).toHaveCount(m + 1);
  }
  await page.keyboard.press("h");
  await page.locator(".cards a").nth(3).click();
  await page.getByText("Drop 5 balls").click();
  await expect(page.locator(".history span")).toHaveCount(5);
  await page.keyboard.press("h");
  await page.locator(".cards a").nth(4).click();
  await page.getByLabel("Winner policy").selectOption("Elimination");
  await page.getByText("Equal probability").click();
  await page.getByLabel("Weight").first().fill("8");
  await page.locator("[data-play]").click();
  await expect(page.locator("[data-play]")).toContainText("Remove");
  await page.locator("[data-play]").click();
  await expect(page.getByLabel("Weight")).toHaveCount(5);
});

test("mute silences active Web Audio buses and restores levels", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const gains: GainNode[] = [];
    Object.assign(window, { gains });
    const original = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      const node = original.call(this);
      gains.push(node);
      return node;
    };
  });
  await page.goto("./#/roulette");
  const levels = () =>
    page.evaluate(() =>
      (window as Window & typeof globalThis & { gains: GainNode[] }).gains
        .slice(0, 2)
        .map((n) => n.gain.value),
    );
  expect(await levels()).toEqual([]);
  await page.getByTitle("Settings").click();
  await page.locator("dialog input[type=range]").nth(2).focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await page.locator("[data-play]").click();
  await expect.poll(levels).toEqual([expect.any(Number), expect.any(Number)]);
  const current = await levels();
  expect(current[0]).toBeCloseTo(0.525);
  expect(current[1]).toBeCloseTo(0.168);
  await page.keyboard.press("m");
  await expect.poll(levels).toEqual([0, 0]);
  await page.keyboard.press("m");
  await expect.poll(levels).toEqual(current);
});

test("tumbling dice keep their distance on mobile", async ({ page }, info) => {
  await page.goto("./#/dice");
  const count = page.getByRole("slider", { name: /Dice/ });
  for (const [width, height, n] of [
    [320, 640, 6],
    [390, 844, 2],
    [844, 390, 4],
    [430, 932, 5],
    [375, 812, 3],
    [390, 844, 1],
  ]) {
    await page.setViewportSize({ width, height });
    await count.focus();
    await page.keyboard.press("Home");
    for (let i = 1; i < n; i++) await page.keyboard.press("ArrowRight");
    await expect(page.locator(".cube")).toHaveCount(n);
    await page.locator("[data-play]").click();
    const checking = page.evaluate(async () => {
      let minGap = Infinity,
        frames = 0;
      do {
        await new Promise(requestAnimationFrame);
        // A landscape viewport can scroll while the tray is being captured.
        const tray = document
          .querySelector(".diceFelt")!
          .getBoundingClientRect();
        frames++;
        const dice = Array.from(document.querySelectorAll(".cube"), (cube) => {
          const sides = Array.from(cube.children, (f) =>
            f.getBoundingClientRect(),
          );
          return {
            left: Math.min(...sides.map((f) => f.left)),
            right: Math.max(...sides.map((f) => f.right)),
            top: Math.min(...sides.map((f) => f.top)),
            bottom: Math.max(...sides.map((f) => f.bottom)),
          };
        });
        for (const [i, a] of dice.entries()) {
          minGap = Math.min(
            minGap,
            a.left - tray.left,
            tray.right - a.right,
            a.top - tray.top,
            tray.bottom - a.bottom,
          );
          for (const b of dice.slice(i + 1))
            minGap = Math.min(
              minGap,
              Math.max(
                a.left - b.right,
                b.left - a.right,
                a.top - b.bottom,
                b.top - a.bottom,
              ),
            );
        }
      } while (document.querySelector("[data-play]:disabled"));
      return { minGap, frames };
    });
    await page.waitForTimeout(400);
    await page
      .locator(".diceFelt")
      .screenshot({ path: info.outputPath("dice-" + n + ".png") });
    const { minGap, frames } = await checking;
    expect(frames).toBeGreaterThan(4);
    expect(minGap).toBeGreaterThan(3);
  }
});

async function verifyPocket(
  page: import("@playwright/test").Page,
  win: string,
) {
  const pocket = page.locator('[data-pocket="' + win + '"]');
  await expect(pocket.locator(".winning-pocket")).toHaveCount(1);
  const drift = await page.locator(".roulette-drift").evaluate((el) => {
    const hub = new DOMPoint(0, 0).matrixTransform(
      (el as SVGGElement).getScreenCTM()!,
    );
    const frame = el.closest("svg")!.getBoundingClientRect();
    return Math.hypot(
      hub.x - frame.left - frame.width / 2,
      hub.y - frame.top - frame.height / 2,
    );
  });
  expect(drift).toBeLessThan(1);
  const distance = await pocket.evaluate((el) => {
    const center = new DOMPoint(0, -178).matrixTransform(
      (el as SVGGElement).getScreenCTM()!,
    );
    const ball = new DOMPoint().matrixTransform(
      document.querySelector<SVGGElement>("[data-ball]")!.getScreenCTM()!,
    );
    return Math.hypot(center.x - ball.x, center.y - ball.y);
  });
  expect(distance).toBeLessThan(0.1);
}
test("roulette carries the ball between rounds and pauses on reduced motion", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#/roulette");
  const rotor = page.locator(".roulette-drift");
  const angle = () => rotor.evaluate((e) => getComputedStyle(e).transform);
  const initial = await angle();
  await expect.poll(angle).not.toBe(initial);
  await page.getByRole("slider").first().press("Home");
  for (const type of ["0", "0", "1"]) {
    await page.getByLabel("Wheel type").selectOption(type);
    // Halfway through the idle turn, any shift of the pivot is most visible.
    await rotor.evaluate((el) => {
      el.getAnimations()[0].currentTime = 13500;
    });
    await page.locator("[data-play]").click();
    const peakOffset = await rotor.evaluate(async (el) => {
      const hub = el.querySelector("g")!;
      const rim = el.closest("svg")!;
      let peak = 0;
      do {
        await new Promise(requestAnimationFrame);
        const center = hub.getScreenCTM()!,
          fixed = rim.getScreenCTM()!;
        peak = Math.max(
          peak,
          Math.hypot(center.e - fixed.e, center.f - fixed.f),
        );
      } while (document.querySelector("[data-play]:disabled"));
      return peak;
    });
    expect(peakOffset).toBeLessThan(0.5);
    await expect(page.locator("[data-play]")).toBeEnabled({ timeout: 10000 });
    const win = await page.locator(".result .pocket").innerText();
    await verifyPocket(page, win);
    const start = await angle();
    await expect.poll(angle).not.toBe(start);
    await verifyPocket(page, win);
  }
  await page.screenshot({ path: info.outputPath("rotating.png") });
  await page.getByTitle("Settings").click();
  await page.getByText("Reduced motion").click();
  await page.keyboard.press("Escape");
  await expect(rotor).toHaveCSS("animation-play-state", "paused");
  await page.waitForTimeout(100);
  const paused = await angle();
  await page.waitForTimeout(300);
  expect(await angle()).toBe(paused);
  await verifyPocket(page, await page.locator(".result .pocket").innerText());
});
