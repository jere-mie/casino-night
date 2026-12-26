import { random } from "./logic.ts";
import {
  classicPay,
  fruits,
  gems,
  lines,
  lineAward,
  strips,
  vaultPay,
} from "./party.ts";
export type Mode = "Classic" | "Lines" | "Ways";
export type Setup = {
  mode: Mode;
  lines: number;
  rows: number;
  unit: number;
  bonus: boolean;
};
export const basic: Setup = {
  mode: "Classic",
  lines: 5,
  rows: 3,
  unit: 1,
  bonus: false,
};
const paths = [
  ...lines.map((line) => line.join("")),
  "00100",
  "22122",
  "10001",
  "12221",
  "01110",
  "21112",
  "10101",
  "12121",
  "01010",
  "21212",
  "11011",
  "11211",
  "00122",
  "22100",
  "10012",
  "12210",
  "01112",
  "21110",
  "01222",
  "21000",
  "00012",
  "22210",
  "11000",
  "11222",
  "00111",
  "22111",
  "00011",
  "22211",
  "11100",
  "11122",
  "01211",
  "21011",
  "11012",
  "11210",
  "10121",
  "12101",
  "01100",
  "21122",
  "00110",
  "22112",
  "01011",
  "21211",
  "11010",
  "11212",
  "10111",
];
export const patterns = (vault: boolean) =>
  (vault
    ? paths
    : ["111", "000", "222", "012", "210", "101", "121", "010", "212"]
  ).map((p) => [...p].map(Number));
// Adjacent repeats make stacked wins possible and leave gaps between matches.
const stacks = [..."00022211333440001142200331112234"].map(Number);
const waysPay = [
  [1, 2, 4],
  [1, 2, 5],
  [2, 3, 6],
  [2, 4, 8],
  [3, 6, 12],
];
export function layout(vault: boolean, config: Setup) {
  const ways = config.mode === "Ways";
  const height = ways && vault ? config.rows : 3;
  const count = config.mode === "Classic" ? (vault ? 5 : 1) : config.lines;
  const active = ways ? [] : patterns(vault).slice(0, count);
  const bonus = config.mode !== "Classic" && config.bonus;
  const unit = config.mode === "Classic" ? 1 : config.unit;
  const reels = strips.slice(0, vault ? 5 : 3).map((strip, i) => {
    // A non-wild first reel gives every ways win a single unambiguous symbol.
    if (ways && vault) return [...stacks, i ? 5 : 4, ...(bonus ? [6] : [])];
    if (!bonus) return strip;
    if (!vault) return [...strip, 6, 0, 2, 4];
    return [...strip, 6, 2, 4, 1, 3, 0, 1, 2];
  });
  const cost =
    unit *
    (ways ? (vault ? ({ 3: 8, 4: 28, 5: 85 }[height] ?? 8) : 12) : count);
  return {
    ways,
    unit,
    bonus,
    reels,
    height,
    active,
    cost,
    vault,
    names: vault ? gems : fruits,
    pay: vault ? (ways ? waysPay : vaultPay) : classicPay.map((n) => [n]),
    caption: ways
      ? (height ** reels.length).toLocaleString("en-US") + " ways"
      : count + " line" + (count === 1 ? "" : "s"),
  };
}
export type Machine = ReturnType<typeof layout>;
export type Win = {
  title: string;
  amount: number;
  positions: number[][];
  line?: number;
};
export function scoreGrid(machine: Machine, grid: number[][], free = false) {
  const { vault, ways, names, active, bonus, unit, cost } = machine;
  const factor = unit * (free ? 2 : 1);
  const wins: Win[] = [];
  if (ways) {
    for (const symbol of new Set(grid[0])) {
      if (symbol === 6) continue;
      const positions: number[][] = [];
      for (const reel of grid) {
        const matches = reel.flatMap((n, r) =>
          n === symbol || (vault && n === 5) ? [r] : [],
        );
        if (!matches.length) break;
        positions.push(matches);
      }
      if (positions.length < 3) continue;
      const combinations = positions.reduce((a, r) => a * r.length, 1);
      const pay = machine.pay[symbol][positions.length - 3];
      wins.push({
        title:
          names[symbol] +
          " × " +
          positions.length +
          " · " +
          combinations +
          (combinations === 1 ? " way" : " ways"),
        amount: pay * factor * combinations,
        positions,
      });
    }
  } else {
    active.forEach((line, i) => {
      const row = line.map((r, j) => grid[j][r]);
      const { amount, length } = lineAward(row, vault);
      if (!amount) return;
      const symbol = vault
        ? (row.slice(0, length).find((n) => n !== 5) ?? 5)
        : row[0];
      wins.push({
        line: i,
        title: "Line " + (i + 1) + " · " + names[symbol] + " × " + length,
        amount: amount * factor,
        positions: line.slice(0, length).map((r) => [r]),
      });
    });
  }
  const stars = grid.map((col) => col.flatMap((n, r) => (n === 6 ? [r] : [])));
  const hits = stars.flat().length;
  const awarded = bonus && !free && hits >= 3 ? [5, 8, 12][hits - 3] : 0;
  if (bonus && hits >= 3)
    wins.push({
      title: hits + " stars" + (hits === 5 ? " · Jackpot" : ""),
      amount: cost * [2, 10, 50][hits - 3] * (free ? 2 : 1),
      positions: stars,
    });
  return { wins, awarded, total: wins.reduce((sum, w) => sum + w.amount, 0) };
}
export function roll(
  machine: Machine,
  free = false,
  stops = machine.reels.map((s) => random(s.length)),
) {
  const grid = machine.reels.map((strip, i) =>
    Array.from(
      { length: machine.height },
      (_, r) => strip[(stops[i] + r) % strip.length],
    ),
  );
  return { ...scoreGrid(machine, grid, free), grid, stops, free };
}
