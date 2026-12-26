import test from "node:test";
import assert from "node:assert/strict";
import {
  american,
  european,
  color,
  describe,
  random,
  pick,
  stopAt,
  mod,
  diceResult,
} from "../src/logic.ts";
import { simulate, floor } from "../src/plinko.ts";
test("rejects the incomplete interval at the upper end of 32 bits", () => {
  const draws = [4294967295, 4294967292, 11];
  assert.equal(
    random(6, () => draws.shift()!),
    5,
  );
  assert.equal(draws.length, 0);
  assert.throws(() => random(0));
});
test("exact ticket counts for weighted prizes and race cards", () => {
  for (const weights of [
    [1, 1, 1],
    [2, 4, 0, 5],
    [8, 16, 28, 9, 13, 27],
  ]) {
    const counts = weights.map(() => 0);
    for (let ticket = 0; ticket < weights.reduce((a, b) => a + b); ticket++)
      counts[pick(weights, ticket)]++;
    assert.deepEqual(counts, weights);
  }
});
test("pocket sets, colors and alignment over repeated rotations", () => {
  for (const wheel of [american, european]) {
    assert.equal(new Set(wheel).size, wheel === american ? 38 : 37);
    for (const c of ["Red", "Black"])
      assert.equal(wheel.filter((n) => color(n) === c).length, 18);
    let angle = 0;
    wheel.forEach((n, i) => {
      const offset = (360 * i) / wheel.length;
      angle = stopAt(angle, -offset, 3);
      assert.ok(
        Math.abs(Math.sin((mod(angle + offset) * Math.PI) / 360)) < 1e-9,
      );
      if (!+n) assert.equal(describe(n), "Green");
    });
  }
  assert.equal(describe("36"), "Red · Even · High · Dozen 3 · Column 3");
});
test("pass line and side bets", () => {
  assert.equal(diceResult("Craps", [3, 5]).point, 8);
  assert.match(diceResult("Craps", [3, 5], 8).label, /Win/);
  assert.match(diceResult("Craps", [2, 5], 8).label, /Lose/);
  assert.match(diceResult("Craps", [2, 5]).label, /Win/);
  assert.match(diceResult("Sic Bo", [3, 3, 3]).label, /Triple/);
  assert.equal(diceResult("Sic Bo", [4, 4, 3]).label, "Big");
  assert.match(diceResult("Over or Under Seven", [1, 6]).label, /lose/);
  assert.match(diceResult("Doubles", [6, 6]).label, /Win/);
  assert.match(diceResult("Custom Dice", [4, 5, 1, 2]).label, /2 of 4/);
});
test("Plinko distinguishes direct impacts from clear edge drops", (t) => {
  // Zero horizontal speed. Aim at the first peg, then just outside every peg.
  for (const x of [250, 16]) {
    const draws = [x === 250 ? 500 : 0, 1000];
    const stub = t.mock.method(
      crypto,
      "getRandomValues",
      (values: Uint32Array) => values.fill(draws.shift() ?? 1),
    );
    const { path } = simulate(6, x);
    stub.mock.restore();
    assert.equal(
      path.some((p) => p.hit),
      x === 250,
    );
    assert.equal(path.at(-1)!.y, floor(6) - 9);
  }
});
test("Plinko lands inside the reported slot", () => {
  for (const rows of [6, 10, 15])
    for (const x of [16, 185, 250, 484]) {
      const { path, slot } = simulate(rows, x);
      assert.equal(path.at(-1)!.y, floor(rows) - 9);
      assert.equal(Math.floor(path.at(-1)!.x / 50), slot);
      assert.ok(slot >= 0 && slot <= 9);
    }
});
