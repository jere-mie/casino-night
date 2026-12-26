export function random(
  n: number,
  draw = () => crypto.getRandomValues(new Uint32Array(1))[0],
) {
  if (!Number.isSafeInteger(n) || n <= 0 || n > 2 ** 32) throw RangeError();
  const limit = 2 ** 32 - (2 ** 32 % n);
  let v;
  do {
    v = draw();
  } while (v >= limit);
  return v % n;
}
export function pick(
  weights: number[],
  ticket = random(weights.reduce((a, b) => a + b, 0)),
) {
  for (let i = 0; i < weights.length; i++) {
    ticket -= weights[i];
    if (ticket < 0) return i;
  }
  throw RangeError();
}
export const european =
  "0 32 15 19 4 21 2 25 17 34 6 27 13 36 11 30 8 23 10 5 24 16 33 1 20 14 31 9 22 18 29 7 28 12 35 3 26".split(
    " ",
  );
export const american =
  "0 28 9 26 30 11 7 20 32 17 5 22 34 15 3 24 36 13 1 00 27 10 25 29 12 8 19 31 18 6 21 33 16 4 23 35 14 2".split(
    " ",
  );
export function color(n: string) {
  return +n === 0
    ? "Green"
    : [
          1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
        ].includes(+n)
      ? "Red"
      : "Black";
}
export function describe(n: string) {
  return +n
    ? [
        color(n),
        +n % 2 ? "Odd" : "Even",
        +n <= 18 ? "Low" : "High",
        "Dozen " + Math.ceil(+n / 12),
        "Column " + (((+n - 1) % 3) + 1),
      ].join(" · ")
    : "Green";
}
export const mod = (angle: number) => ((angle % 360) + 360) % 360;
export function stopAt(start: number, target: number, turns: number) {
  return start + turns * 360 + mod(target - start);
}
export function diceResult(mode: string, v: number[], point = 0, target = 4) {
  const sum = v.reduce((a, b) => a + b, 0);
  let label = "Total " + sum;
  if (mode === "Craps") {
    if (point) {
      if (sum === point || sum === 7) {
        label = sum === 7 ? "Seven out · Lose" : "Point made · Win";
        point = 0;
      } else label = "Point " + point + " · Roll again";
    } else if ([7, 11].includes(sum)) label = "Natural · Win";
    else if ([2, 3, 12].includes(sum)) label = "Craps · Lose";
    else {
      point = sum;
      label = "Point set · " + point;
    }
  }
  if (mode === "Sic Bo")
    label =
      new Set(v).size === 1
        ? "Triple · Both lose"
        : sum <= 10
          ? "Small"
          : "Big";
  if (mode === "Over or Under Seven")
    label = sum === 7 ? "Seven · Both lose" : sum > 7 ? "Over" : "Under";
  if (mode === "Doubles") label = v[0] === v[1] ? "Doubles · Win" : "No pair";
  if (mode === "Custom Dice")
    label =
      v.filter((n) => n >= target).length +
      " of " +
      v.length +
      " hit " +
      target +
      "+";
  return { label, point, sum };
}
