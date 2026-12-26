import { useState, useRef } from "react";
import {
  Action,
  Table,
  Toggle,
  Range,
  saved,
  useTiming,
  useRound,
  History,
  useAuto,
} from "../shared";
import { floor, pegs, simulate } from "../plinko";
import { audio } from "../audio";
const presets = [
  [3, 2, 1.5, 1, 0.8],
  [8, 4, 2, 1, 0.4],
  [25, 8, 3, 0.5, 0],
].map((a) => [...a, ...a.slice().reverse()].map((n) => n + "×"));
export default function Plinko() {
  const [rows, set] = saved("rows", 10),
    [pos, move] = saved("pos", 250),
    [num, size] = saved("batch", 5),
    [risk, change] = saved("risk", 1),
    [slots, edit] = saved("slots", presets[1]),
    [auto, toggle] = useState(false),
    [wins, show] = useState<number[]>([]),
    [hist, save] = saved<string[]>("h3", []);
  const { busy, count, run, p } = useRound(),
    balls = useRef<SVGGElement>(null),
    boxes = useRef<SVGGElement>(null);
  useAuto(auto && !busy && slots.every((s) => s.trim()), 1.5, () => drop(num));
  const pace = useTiming(3, "Drop speed", 1, 0.5, 3, 0.25, busy, "×");
  function drop(n: number) {
    if (slots.some((s) => !s.trim())) return;
    const batch = Array.from({ length: n }, () => simulate(rows, pos)),
      duration = Math.max(...batch.map(({ path }, i) => path.length + i * 32));
    const last = batch.map(() => -1);
    show([]);
    run(
      duration / (180 * pace.value),
      (t) => {
        const tick = Math.floor(t * duration);
        batch.forEach(({ path, slot }, i) => {
          const j = Math.min(path.length - 1, tick - i * 32);
          if (j < 0 || j === last[i]) return;
          const { x, y } = path[j];
          balls.current!.children[i].setAttribute(
            "transform",
            `translate(${x} ${y})`,
          );
          if (!p.reduced && path.slice(last[i] + 1, j + 1).some((f) => f.hit))
            audio.peg(y, n);
          last[i] = j;
          if (j === path.length - 1) {
            audio.land(n);
            boxes.current!.children[slot].firstElementChild!.setAttribute(
              "fill",
              "#ffda79",
            );
          }
        });
      },
      () => {
        const results = batch.map((b) => b.slot);
        show(results);
        save(
          [...results.map((i) => slots[i]).reverse(), ...hist].slice(0, 100),
        );
        audio.win(results.map((i) => slots[i]).join(", "));
      },
    );
  }
  const base = floor(rows);
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result">
            {busy
              ? "In play…"
              : wins.length
                ? wins.map((i) => slots[i]).join(" · ")
                : "Drop a ball"}
          </div>
          {slots.some((s) => !s.trim()) && (
            <p>Enter a label for every prize slot.</p>
          )}
          <Action
            busy={busy || slots.some((s) => !s.trim())}
            start={() => drop(1)}
          >
            Drop one
          </Action>
          <button
            disabled={busy || slots.some((s) => !s.trim())}
            onClick={() => drop(num)}
          >
            Drop {num} balls
          </button>
          <Toggle name="Auto drop batches" on={auto} set={toggle} />
          <fieldset disabled={busy}>
            <Range
              name="Release position"
              value={pos}
              set={move}
              min={16}
              max={484}
            />
            <Range name="Peg rows" value={rows} set={set} min={6} max={15} />
            <Range name="Batch size" value={num} set={size} min={2} max={10} />
            <select
              aria-label="Risk"
              value={risk}
              onChange={(e) => {
                change(+e.target.value);
                edit(presets[+e.target.value]);
                show([]);
              }}
            >
              {["Low", "Medium", "High"].map((r, i) => (
                <option value={i} key={r}>
                  {r} risk
                </option>
              ))}
              {risk === 3 && <option value="3">Custom</option>}
            </select>
            <details>
              <summary>Prize slots</summary>
              <div className="grid grid-cols-2 gap-2">
                {slots.map((s, i) => (
                  <input
                    key={i}
                    maxLength={6}
                    aria-label={"Slot " + (i + 1)}
                    value={s}
                    onChange={(e) => {
                      edit(slots.with(i, e.target.value));
                      change(3);
                      show([]);
                    }}
                  />
                ))}
              </div>
            </details>
          </fieldset>
          {pace.control}
          <History busy={busy} items={hist} clear={() => save([])} />
        </>
      }
    >
      <svg viewBox={`-8 -6 516 ${base + 58}`}>
        <defs>
          <radialGradient id="peg" cx=".3" cy=".2" r=".8">
            <stop stopColor="white" />
            <stop offset=".5" stopColor="#f2c771" />
            <stop offset="1" stopColor="#80501a" />
          </radialGradient>
        </defs>
        <rect
          x="-4"
          y="-3"
          width="508"
          height={base + 48}
          rx="13"
          stroke="#bd9154"
          strokeWidth="5"
          fill="#041f1b"
        />
        {pegs(rows).map(({ x, y }, i) => (
          <circle key={i} cx={x} cy={y} r="5" fill="url(#peg)" />
        ))}
        <g ref={boxes} key={String(busy)}>
          {slots.map((v, i) => (
            <g key={i} transform={`translate(${i * 50} ${base})`}>
              <rect
                width="49"
                height="39"
                rx="6"
                fill={
                  wins.includes(i)
                    ? "#ffda79"
                    : ["#f16c57", "#e89050", "#d8ae76", "#80bf98", "#61af99"][
                        Math.min(i, 9 - i)
                      ]
                }
              />
              <text
                y="25"
                x="25"
                fontSize={v.length > 4 ? 11 : 15}
                fontWeight="bold"
                textAnchor="middle"
              >
                {v}
              </text>
              <path d="M0 0v-44" stroke="#c6a470" strokeWidth="2" />
            </g>
          ))}
        </g>
        {!busy && <circle cx={pos} cy="13" r="9" fill="url(#peg)" />}
        {!busy &&
          wins.map((slot, i) => (
            <circle
              key={i}
              cx={slot * 50 + 25}
              cy={base - 10}
              r="9"
              fill="url(#peg)"
            />
          ))}
        <g key={"balls" + Number(busy)} ref={balls}>
          {Array.from({ length: 10 }, (_, i) => (
            <circle
              key={i}
              transform="translate(-100 -100)"
              r="9"
              fill="url(#peg)"
            />
          ))}
        </g>
      </svg>
    </Table>
  );
}
