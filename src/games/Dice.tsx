import { useRef, useState, type CSSProperties } from "react";
import {
  Action,
  Table,
  Range,
  History,
  saved,
  useTiming,
  useRound,
} from "../shared";
import { random, diceResult } from "../logic";
import { audio } from "../audio";
const modes = [
  "Free Roll",
  "Craps",
  "Sic Bo",
  "Over or Under Seven",
  "Doubles",
  "Custom Dice",
];
const instructions = [
  "Read the total of all dice.",
  "Pass line · 7 or 11 wins, 2, 3 or 12 loses. Otherwise repeat your point before a 7 to win. Pays 1 to 1.",
  "Small 4–10 or big 11–17 pays 1 to 1. Triples lose both.",
  "Over or under 7 pays 1 to 1. Seven loses both.",
  "Match both faces for a 5 to 1 payout.",
  "Each die at or above the target scores a hit.",
];
const angles = [
  [0, 0],
  [0, 90],
  [90, 0],
  [-90, 0],
  [0, -90],
  [0, 180],
];
function rotate(n: number, t = 0, i = 0, previous = n) {
  const [x, y] = angles[n - 1],
    [a, b] = angles[previous - 1];
  return `translateY(${-55 * Math.abs(Math.sin(t * 4 * Math.PI)) * (1 - t)}%) rotateZ(${((i % 3) - 1) * 7 + t * 360}deg) rotateX(${-a + (720 + a - x) * t}deg) rotateY(${-b + (1080 + b - y) * t}deg)`;
}
export default function Dice() {
  const [mode, change] = saved("mode", 0),
    [num, set] = saved("dice", 2),
    [target, aim] = saved("target", 4),
    [hist, save] = saved<string[]>("h2", []),
    [point, mark] = useState(0),
    [out, show] = useState<number[]>([]);
  const { run, busy, count } = useRound(),
    tray = useRef<HTMLDivElement>(null);
  const n = [num, 2, 3, 2, 2, num][mode],
    label = modes[mode];
  const [message, display] = useState("");
  const pace = useTiming(2, "Roll duration", 2, 0.5, 8, 0.5, busy);
  function roll() {
    const v = Array.from({ length: n }, () => random(6) + 1),
      result = diceResult(label, v, point, target);
    let beat = -1;
    run(
      pace.value,
      (t) => {
        const progress = 1 - (1 - t) ** 2;
        const contact = Math.floor(progress * 4);
        if (contact > beat) {
          beat = contact;
          audio.dice(contact, n);
        }
        v.forEach((value, i) => {
          const el = tray.current!.children[i] as HTMLElement;
          el.style.transform = rotate(value, progress, i, out[i] ?? 1);
        });
      },
      () => {
        mark(result.point);
        show(v);
        display(result.label);
        save(
          [
            label +
              " · " +
              v.join(" + ") +
              " = " +
              result.sum +
              " · " +
              result.label,
            ...hist,
          ].slice(0, 100),
        );
        audio.announce(result.label);
      },
    );
  }
  function clear() {
    mark(0);
    show([]);
    display("");
  }
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result">{busy ? "Rolling…" : message || label}</div>
          {!!out.length && !busy && (
            <p className="text-center">
              {out.join(" + ")} = {out.reduce((a, b) => a + b)}
            </p>
          )}
          <Action busy={busy} start={roll}>
            Roll dice
          </Action>
          <fieldset disabled={busy}>
            <select
              aria-label="Game mode"
              value={mode}
              onChange={(e) => {
                change(+e.target.value);
                clear();
              }}
            >
              {modes.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
            {(mode === 0 || mode === 5) && (
              <Range
                name="Dice"
                min={1}
                max={6}
                value={num}
                set={(n) => {
                  set(n);
                  clear();
                }}
              />
            )}
            {mode === 5 && (
              <Range
                name="Target"
                min={1}
                max={6}
                value={target}
                set={(n) => {
                  aim(n);
                  clear();
                }}
              />
            )}
            <p>{instructions[mode]}</p>
          </fieldset>
          {pace.control}
          <History busy={busy} items={hist} clear={() => save([])} />
        </>
      }
    >
      <div className="diceFelt">
        <div
          ref={tray}
          className="tray"
          style={{ "--columns": n === 4 ? 2 : Math.min(n, 3) } as CSSProperties}
        >
          {Array.from({ length: n }, (_, i) => (
            <div
              key={i}
              className="cube"
              aria-label={"Die " + (out[i] || 1)}
              style={{ transform: rotate(out[i] || 1, 0, i) }}
            >
              {["5", "19", "159", "1379", "13579", "134679"].map((dots, j) => (
                <div
                  key={j}
                  className="face"
                  style={{
                    transform: `rotateX(${angles[j][0]}deg) rotateY(${angles[j][1]}deg) translateZ(calc(var(--s) * .485))`,
                  }}
                >
                  {[...dots].map((d) => (
                    <i
                      key={d}
                      style={{
                        gridArea:
                          Math.ceil(+d / 3) + " / " + (((+d - 1) % 3) + 1),
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Table>
  );
}
