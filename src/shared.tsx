import { games } from "./data";
import {
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  type ReactNode,
} from "react";
export function read<T>(key: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem("cn:" + key) ?? "null") ?? d;
  } catch {
    return d;
  }
}
export function saved<T>(key: string, d: T, migrate?: (stored: T) => T) {
  const [v, set] = useState(() => {
    const stored = read(key, d);
    return migrate ? migrate(stored) : stored;
  });
  useEffect(() => {
    try {
      localStorage.setItem("cn:" + key, JSON.stringify(v));
    } catch {
      /* Private storage can be unavailable */
    }
  }, [v, key]);
  return [v, set] as const;
}
export const defaults = {
  mute: false,
  master: 70,
  effects: 75,
  ambient: 0,
  voice: false,
  games: games.map(() => true),
  tv: false,
  wake: false,
  speed: 1,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  american: false,
  count: 0,
};
export const Pref = createContext(defaults);
export function useRound() {
  const p = useContext(Pref);
  const [busy, set] = useState(false),
    [count, display] = useState(0);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function run(
    seconds: number,
    draw: (t: number) => void,
    end: () => void,
    delay = p.count,
  ) {
    if (frame.current) return;
    set(true);
    const start = performance.now() + delay * 1000,
      duration = p.reduced ? 180 : (seconds * 1000) / p.speed;
    let last = -1;
    function step(now: number) {
      const left = Math.min(
        delay,
        Math.max(0, Math.ceil((start - now) / 1000)),
      );
      if (last !== left) {
        display(left);
        last = left;
      }
      const t = Math.min(1, (now - start) / duration);
      if (t >= 0 && (!p.reduced || t === 1)) draw(t);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else {
        frame.current = 0;
        set(false);
        end();
      }
    }
    frame.current = requestAnimationFrame(step);
  }
  return { busy, run, count, p };
}
export function useAuto(active: boolean, seconds: number, start: () => void) {
  const ref = useRef(start);
  useEffect(() => {
    ref.current = start;
  });
  useEffect(() => {
    if (active) {
      const id = setTimeout(() => ref.current(), seconds * 1000);
      return () => clearTimeout(id);
    }
  }, [active, seconds]);
}
export function Table({
  children,
  panel,
  count = 0,
}: {
  children: ReactNode;
  panel: ReactNode;
  count?: number;
}) {
  return (
    <div className="tableLayout">
      <section className="stage">
        {children}
        {count > 0 && <div className="count">{count}</div>}
      </section>
      <aside>{panel}</aside>
    </div>
  );
}
export function Range({
  name,
  value,
  set,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
}: {
  name: string;
  value: number;
  set: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  return (
    <label className="block">
      {name}
      <b className="float-right">
        {value}
        {unit}
      </b>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Toggle({
  name,
  on,
  set,
}: {
  name: string;
  on: boolean;
  set: (b: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      {name}
      <input type="checkbox" checked={on} onChange={() => set(!on)} />
    </label>
  );
}
export function History({
  items,
  clear,
  busy,
}: {
  items: ReactNode[];
  clear: () => void;
  busy: boolean;
}) {
  return (
    <details>
      <summary>History ({items.length})</summary>
      <div className="history">
        {items.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </div>
      {items.length > 0 && (
        <button disabled={busy} onClick={clear}>
          Clear history
        </button>
      )}
    </details>
  );
}
export function Action({
  busy,
  start,
  children,
}: {
  busy: boolean;
  start: () => void;
  children: ReactNode;
}) {
  return (
    <button className="primary" data-play disabled={busy} onClick={start}>
      {children}
    </button>
  );
}
export function useTiming(
  key: string | number,
  label: string,
  initial: number,
  min: number,
  max: number,
  step: number,
  busy: boolean,
  unit = "s",
) {
  const [value, set] = saved("pace:" + key, initial);
  const { speed, reduced } = useContext(Pref);
  const control = (
    <fieldset className="timing" disabled={busy}>
      <Range
        name={label}
        value={value}
        set={set}
        min={min}
        max={max}
        step={step}
        unit={unit}
      />
      {reduced ? (
        <small>Reduced motion is on.</small>
      ) : (
        speed !== 1 && (
          <small>
            Global speed {speed}×
            {unit === "s"
              ? " · " + Number((value / speed).toFixed(2)) + "s effective"
              : ""}
          </small>
        )
      )}
    </fieldset>
  );
  return { value, control };
}
