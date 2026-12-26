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
  spinSlots,
} from "../src/party.ts";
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
    spinSlots(false, [11, 1, 2]).rows.map((r) => r[1]),
    [0, 0, 0],
  );
  assert.equal(spinSlots(false, [11, 1, 2]).total, 6);
  assert.equal(lineAward([0, 0, 2], false).amount, 3);
  assert.equal(lineAward([0, 3, 0], false).amount, 1);
  assert.equal(lineAward([1, 0, 0], false).amount, 0);
  assert.deepEqual(lineAward([5, 5, 5, 0, 0], true), { amount: 20, length: 3 });
  assert.equal(lineAward([4, 5, 4, 5, 4], true).amount, 80);
  assert.equal(lineAward([5, 5, 5, 5, 5], true).amount, 180);
  assert.equal(spinSlots(true, [8, 2, 7, 6, 4]).awards[0], 180);
});
