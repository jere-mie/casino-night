import test from "node:test";
import assert from "node:assert/strict";
import {
  shuffle,
  blackjack,
  settle21,
  high,
  rank,
  baccarat,
  bankerDraw,
  baccaratValue,
  bingoCard,
  callName,
  lineAward,
} from "../src/party.ts";
import { layout, roll, scoreGrid, patterns, basic } from "../src/slots.ts";
test("deck composition, ace ranking and blackjack", () => {
  const d = shuffle(416);
  assert.equal(new Set(d).size, 416);
  for (let i = 1; i <= 13; i++)
    assert.equal(d.filter((c) => rank(c) === i).length, 32);
  assert.equal(high(13), 14);
  assert.equal(blackjack([0, 13, 8]), 21);
  assert.equal(blackjack([0, 13, 8, 6]), 18);
  assert.equal(settle21([0, 9], [9, 5, 4]), "Blackjack · 3 to 2");
  assert.equal(settle21([0, 9], [0, 12]), "Push");
  assert.equal(settle21([9, 9, 5], [9, 9, 2]), "Bust · Dealer wins");
});
test("baccarat naturals and all banker third-card combinations", () => {
  const drawOn = [
    "0123456789",
    "0123456789",
    "0123456789",
    "012345679",
    "234567",
    "4567",
    "67",
    "",
    "",
    "",
  ];
  for (let b = 0; b < 10; b++) {
    assert.equal(bankerDraw(b), b <= 5);
    for (let x = 0; x < 10; x++)
      assert.equal(bankerDraw(b, x), drawOn[b].includes(String(x)));
  }
  assert.deepEqual(baccarat([7, 1, 9, 0]), { a: [7, 9], b: [1, 0] });
  assert.equal(baccaratValue([0, 12, 10]), 1);
  assert.deepEqual(baccarat([1, 0, 2, 1, 7, 5]), { a: [1, 2, 7], b: [0, 1] });
  assert.deepEqual(baccarat([1, 0, 2, 1, 10, 5]), {
    a: [1, 2, 10],
    b: [0, 1, 5],
  });
});
test("bingo columns, uniqueness and free centre", () => {
  const ticket = bingoCard();
  assert.equal(new Set(ticket).size, 25);
  assert.equal(ticket[12], 0);
  ticket.forEach((n, i) => {
    if (i !== 12) assert.equal(callName(n)[0], "BINGO"[i % 5]);
  });
});
test("slot strips wrap correctly, centre cherries and wilds pay only their best match", () => {
  assert.deepEqual(
    roll(layout(false, basic), false, [11, 1, 2]).grid.map((r) => r[1]),
    [0, 0, 0],
  );
  assert.equal(roll(layout(false, basic), false, [11, 1, 2]).total, 6);
  assert.equal(lineAward([0, 0, 2], false).amount, 3);
  assert.equal(lineAward([0, 3, 0], false).amount, 1);
  assert.equal(lineAward([1, 0, 0], false).amount, 0);
  assert.deepEqual(lineAward([5, 5, 5, 0, 0], true), { amount: 20, length: 3 });
  assert.equal(lineAward([4, 5, 4, 5, 4], true).amount, 80);
  assert.equal(lineAward([5, 5, 5, 5, 5], true).amount, 180);
  assert.equal(
    roll(layout(true, basic), false, [8, 2, 7, 6, 4]).wins[0].amount,
    180,
  );
});
test("all selectable lines are unique and within the visible grid", () => {
  for (const vault of [true, false]) {
    const paths = patterns(vault);
    assert.equal(new Set(paths.map((p) => p.join(""))).size, vault ? 50 : 9);
    for (const line of paths) {
      assert.equal(line.length, vault ? 5 : 3);
      assert.ok(line.every((i) => i >= 0 && i <= 2));
    }
    const machine = layout(vault, {
      ...basic,
      mode: "Lines",
      lines: paths.length,
      unit: 2,
    });
    const result = scoreGrid(
      machine,
      machine.reels.map(() => [0, 0, 0]),
    );
    assert.equal(result.wins.length, paths.length);
    assert.equal(result.total, paths.length * 2 * (vault ? 15 : 6));
  }
});
test("ways count each distinct matching path only through consecutive reels", () => {
  const m = layout(true, { ...basic, mode: "Ways" });
  const grid = [
    [0, 0, 1],
    [5, 0, 2],
    [0, 0, 0],
    [4, 2, 3],
    [0, 5, 4],
  ];
  const r = scoreGrid(m, grid);
  assert.equal(r.total, 2 * 2 * 3 * 1);
  assert.deepEqual(r.wins[0].positions, [
    [0, 1],
    [0, 1],
    [0, 1, 2],
  ]);
  assert.equal(scoreGrid(m, grid, true).total, 2 * r.total);
  for (const rows of [3, 4, 5]) {
    const t = layout(true, { ...basic, mode: "Ways", rows });
    assert.equal(
      scoreGrid(
        t,
        t.reels.map(() => Array(rows).fill(1)),
      ).total,
      rows ** 5 * 5,
    );
    assert.ok(!t.reels[0].includes(5));
  }
});
test("stars do not count as regular matches and cannot retrigger during a bonus", () => {
  for (const vault of [true, false]) {
    const m = layout(vault, { ...basic, mode: "Lines", bonus: true, lines: 1 });
    const grid = m.reels.map(() => [0, 6, 1]);
    const r = scoreGrid(m, grid);
    assert.equal(r.wins.length, 1);
    assert.equal(r.awarded, vault ? 12 : 5);
    assert.equal(r.total, vault ? 50 : 2);
    assert.equal(scoreGrid(m, grid, true).awarded, 0);
  }
});
