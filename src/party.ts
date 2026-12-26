import { random } from "./logic.ts";
export function shuffle(count: number) {
  const cards = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = random(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
export const rank = (card: number) => (card % 13) + 1;
export const high = (c: number) => (rank(c) === 1 ? 14 : rank(c));
export const baccaratValue = (h: number[]) =>
  h.reduce((a, c) => a + Math.min(10, rank(c)), 0) % 10;
export function bankerDraw(b: number, third?: number) {
  if (third === undefined) return b <= 5;
  return (
    b < 3 ||
    (b === 3 && third !== 8) ||
    (b === 4 && third >= 2 && third <= 7) ||
    (b === 5 && third >= 4 && third <= 7) ||
    (b === 6 && (third === 6 || third === 7))
  );
}
export function baccarat(deck: number[]) {
  const a = [deck[0], deck[2]],
    b = [deck[1], deck[3]];
  const x = baccaratValue(a),
    y = baccaratValue(b);
  let next = 4;
  if (Math.max(x, y) < 8) {
    if (x < 6) a.push(deck[next++]);
    if (bankerDraw(y, a.length === 3 ? baccaratValue([a[2]]) : undefined))
      b.push(deck[next]);
  }
  return { a, b };
}
export function blackjack(hand: number[]) {
  const low = hand.reduce((v, c) => v + Math.min(rank(c), 10), 0);
  return low <= 11 && hand.some((c) => rank(c) === 1) ? low + 10 : low;
}
export function settle21(a: number[], b: number[]) {
  const x = blackjack(a),
    y = blackjack(b);
  const player = x === 21 && a.length === 2,
    dealer = y === 21 && b.length === 2;
  if (player || dealer)
    return player && dealer
      ? "Push"
      : player
        ? "Blackjack · 3 to 2"
        : "Dealer blackjack";
  return x > 21
    ? "Bust · Dealer wins"
    : y > 21
      ? "Dealer bust · You win"
      : x === y
        ? "Push"
        : x > y
          ? "You win"
          : "Dealer wins";
}
export const callName = (n: number) =>
  "BINGO"[Math.floor((n - 1) / 15)] + " " + n;
export function bingoCard() {
  const cols = Array.from({ length: 5 }, (_, i) =>
    shuffle(15)
      .slice(0, 5)
      .map((n) => n + i * 15 + 1),
  );
  return Array.from({ length: 25 }, (_, i) =>
    i === 12 ? 0 : cols[i % 5][Math.floor(i / 5)],
  );
}
export const lines = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
];
export const classicPay = [6, 8, 12, 18, 30, 60];
export const vaultPay = [
  [3, 6, 15],
  [4, 8, 18],
  [5, 12, 30],
  [8, 18, 45],
  [12, 30, 80],
  [20, 60, 180],
];
export const fruits = ["Cherry", "Lemon", "Plum", "Bell", "Bar", "Seven"];
export const gems = ["Quartz", "Topaz", "Sapphire", "Ruby", "Emerald", "Crown"];
export function lineAward(symbols: number[], vault: boolean) {
  if (!vault) {
    const [x, y, z] = symbols;
    const length = x === y && x === z ? 3 : x === 0 ? (y === 0 ? 2 : 1) : 0;
    return { length, amount: length === 3 ? classicPay[x] : [0, 1, 3][length] };
  }
  let best = { amount: 0, length: 0 };
  for (let s = 0; s < 6; s++) {
    let count = 0;
    for (const n of symbols) {
      if (n !== s && n !== 5) break;
      count++;
    }
    if (count >= 3 && vaultPay[s][count - 3] > best.amount)
      best = { amount: vaultPay[s][count - 3], length: count };
  }
  return best;
}
export const strips = [
  [0, 1, 2, 3, 0, 4, 1, 2, 0, 5, 1, 3],
  [2, 1, 0, 5, 3, 1, 4, 0, 2, 1, 3, 0],
  [1, 3, 2, 0, 4, 1, 0, 3, 5, 2, 0, 1],
  [0, 2, 3, 1, 4, 0, 3, 5, 2, 1, 0, 1],
  [2, 0, 4, 1, 3, 5, 1, 0, 2, 3, 0, 1],
];
export function spinSlots(
  vault: boolean,
  stops = strips.slice(0, vault ? 5 : 3).map((strip) => random(strip.length)),
) {
  const rows = stops.map((n, i) =>
    [0, 1, 2].map((r) => strips[i][(n + r) % strips[i].length]),
  );
  const wins = lines.slice(0, vault ? 5 : 1).map((line) =>
    lineAward(
      rows.map((reel, i) => reel[line[i]]),
      vault,
    ),
  );
  const awards = wins.map((w) => w.amount);
  return {
    rows,
    wins,
    awards,
    total: awards.reduce((a, b) => a + b, 0),
    stops,
  };
}
