import { random } from "./logic.ts";
export function pegs(rows: number) {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: r % 2 ? 10 : 9 }, (_, i) => ({
      x: 50 * (i + 1) - (r % 2) * 25,
      y: 55 + r * 41,
    })),
  ).flat();
}
export const floor = (rows: number) => rows * 41 + 58;
export function simulate(rows: number, pos: number) {
  const pins = pegs(rows),
    bottom = floor(rows) - 9,
    path = [];
  let x = pos + (random(1001) - 500) / 100,
    y = 13,
    vx = (random(2001) - 1000) / 20,
    vy = 0;
  const dt = 1 / 180;
  for (let i = 0; i < 3600; i++) {
    let hit = false;
    vy += 870 * dt;
    x += vx * dt;
    y += vy * dt;
    if (x < 9 || x > 491) {
      vx *= -0.62;
      x = Math.max(9, Math.min(491, x));
    }
    for (const pin of pins) {
      if (Math.abs(pin.y - y) > 14) continue;
      const dx = x - pin.x,
        dy = y - pin.y,
        d = Math.hypot(dx, dy);
      if (d >= 14 || !d) continue;
      const nx = dx / d,
        ny = dy / d,
        v = vx * nx + vy * ny;
      x = pin.x + 14 * nx;
      y = pin.y + 14 * ny;
      if (v < 0) {
        vx -= 1.49 * v * nx;
        vy -= 1.49 * v * ny;
        hit = v < -40;
        if (Math.abs(vx) < 6) vx += random(2) ? 8 : -8;
      }
    }
    if (y > bottom - 35) {
      const divider = Math.round(x / 50) * 50;
      if (Math.abs(x - divider) < 9) {
        x = divider + (x < divider ? -9 : 9);
        vx *= -0.45;
      }
    }
    path.push({ x, y: Math.min(bottom, y), hit });
    if (y >= bottom) break;
  }
  return { path, slot: Math.floor(x / 50) };
}
