import { useRef, useState } from "react";
import {
  Action,
  Table,
  Toggle,
  saved,
  useTiming,
  useRound,
  History,
} from "../shared";
import { pick, mod, stopAt } from "../logic";
import { audio } from "../audio";
const palette = [
  "#981f32",
  "#17624b",
  "#183454",
  "#934613",
  "#542452",
  "#09655f",
];
const initial = {
  equal: true,
  items: [
    "Grand prize",
    "Try again",
    "5 chips",
    "Mystery",
    "10 chips",
    "Bonus turn",
  ].map((name, i) => ({ name, color: palette[i], weight: 1 })),
};
type Wheel = typeof initial;
function valid(w: Wheel) {
  return (
    typeof w?.equal === "boolean" &&
    Array.isArray(w.items) &&
    w.items.length > 0 &&
    w.items.length <= 32 &&
    w.items.every(
      (x) =>
        typeof x?.name === "string" &&
        x.name.trim() &&
        x.name.length <= 60 &&
        typeof x.color === "string" &&
        /^#[0-9a-f]{6}$/i.test(x.color) &&
        Number.isInteger(x.weight) &&
        x.weight > 0 &&
        x.weight <= 999,
    )
  );
}
export default function Prize() {
  const [wheel, update] = saved("wheel", initial),
    [wheels, store] = saved<{ name: string; w: Wheel }[]>("saved", []),
    [hist, save] = saved<string[]>("h4", []);
  const [mode, change] = saved("policy", "Keep winners"),
    [winner, show] = useState(""),
    [pending, remove] = useState(-1);
  const { busy, count, run } = useRound(),
    angle = useRef(0),
    disk = useRef<SVGGElement>(null),
    pin = useRef<SVGPathElement>(null);
  const { items, equal } = wheel,
    weights = items.map((x) => (equal ? 1 : Math.max(1, x.weight))),
    total = weights.reduce((a, b) => a + b);
  const arcs = weights.map((v, i) => ({
    start: (weights.slice(0, i).reduce((a, b) => a + b, 0) * 360) / total,
    size: (v * 360) / total,
  }));
  function edit(w: Wheel) {
    if (w.equal)
      w = {
        ...w,
        items: w.items.map((x) => (x.weight ? x : { ...x, weight: 1 })),
      };
    update(w);
    remove(-1);
    show("");
    angle.current = 0;
    disk.current?.removeAttribute("transform");
  }
  const pace = useTiming(4, "Spin duration", 6, 1, 15, 0.5, busy);
  function spin() {
    const i = pick(weights),
      arc = arcs[i],
      from = angle.current,
      end = stopAt(from, -arc.start - arc.size / 2, 6);
    let last = -1,
      hit = -1;
    run(
      pace.value,
      (t) => {
        const a = from + (end - from) * (1 - (1 - t) ** 3);
        disk.current?.setAttribute("transform", "rotate(" + a + ")");
        const at = arcs.findLastIndex((x) => x.start <= mod(-a));
        if (at !== last) {
          last = at;
          hit = t;
          audio.pointer(t);
        }
        pin.current?.setAttribute(
          "transform",
          "rotate(" +
            -24 * Math.max(0, 1 - (t - hit) * 95) * (1 - t ** 30) +
            ",0,-247)",
        );
      },
      () => {
        angle.current = end % 360;
        const name = items[i].name;
        show(name);
        save([name, ...hist].slice(0, 100));
        audio.win(name);
        if (mode !== "Keep winners") remove(i);
      },
    );
  }
  function drop(i: number) {
    const next = items.filter((_, j) => i !== j);
    edit({ ...wheel, items: next });
    if (next.length === 1 && mode === "Elimination") {
      show("Champion · " + next[0].name);
      audio.win(next[0].name);
    }
  }
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result">
            {busy ? "Spinning…" : winner || "Pick a prize"}
          </div>
          {pending >= 0 ? (
            <button data-play className="primary" onClick={() => drop(pending)}>
              Remove {items[pending].name}
            </button>
          ) : items.length > 1 ? (
            <Action busy={busy || !valid(wheel)} start={spin}>
              Spin
            </Action>
          ) : (
            <b>Last segment</b>
          )}
          {pace.control}
          <fieldset disabled={busy}>
            <select
              aria-label="Winner policy"
              value={mode}
              onChange={(e) => {
                change(e.target.value);
                remove(-1);
              }}
            >
              {["Keep winners", "Remove winner", "Elimination"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <Toggle
              name="Equal probability"
              on={equal}
              set={(equal) => edit({ ...wheel, equal })}
            />
            <details open>
              <summary>Segments</summary>
              {items.map((x, i) => (
                <div key={i} className="flex items-center gap-1 mb-2">
                  <input
                    aria-label="Colour"
                    className="w-7"
                    type="color"
                    value={x.color}
                    onChange={(e) =>
                      edit({
                        ...wheel,
                        items: items.with(i, { ...x, color: e.target.value }),
                      })
                    }
                  />
                  <input
                    aria-label="Prize"
                    className="flex-1"
                    maxLength={60}
                    value={x.name}
                    onChange={(e) =>
                      edit({
                        ...wheel,
                        items: items.with(i, { ...x, name: e.target.value }),
                      })
                    }
                  />
                  {!equal && (
                    <input
                      aria-label="Weight"
                      className="w-16"
                      type="number"
                      min="1"
                      max="999"
                      value={x.weight || ""}
                      onChange={(e) =>
                        edit({
                          ...wheel,
                          items: items.with(i, {
                            ...x,
                            weight: Math.max(
                              0,
                              Math.min(999, Math.floor(+e.target.value)),
                            ),
                          }),
                        })
                      }
                    />
                  )}
                  <button
                    title="Remove"
                    disabled={items.length === 1}
                    onClick={() => drop(i)}
                  >
                    ×
                  </button>
                </div>
              ))}
              {!valid(wheel) && (
                <p>Enter names and whole weights from 1 to 999.</p>
              )}
              <button
                disabled={items.length >= 32}
                onClick={() =>
                  edit({
                    ...wheel,
                    items: [
                      ...items,
                      {
                        name: "Prize " + (items.length + 1),
                        weight: 1,
                        color: palette[items.length % 6],
                      },
                    ],
                  })
                }
              >
                + Add segment
              </button>
            </details>
            <details>
              <summary>Saved wheels & JSON</summary>
              <button
                disabled={!valid(wheel)}
                onClick={() => {
                  const name = prompt("Wheel name");
                  if (name) store([...wheels, { name, w: wheel }]);
                }}
              >
                Save current
              </button>
              {wheels.map(({ name, w }, i) => (
                <div key={i} className="flex justify-between">
                  <button onClick={() => edit(w)}>{name}</button>
                  <button
                    title="Delete saved wheel"
                    onClick={() => store(wheels.filter((_, j) => i !== j))}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                disabled={!valid(wheel)}
                onClick={() => {
                  const a = document.createElement("a");
                  a.download = "wheel.json";
                  a.href = URL.createObjectURL(
                    new Blob([JSON.stringify(wheel)]),
                  );
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                }}
              >
                Export JSON
              </button>
              <label>
                Import JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const w = JSON.parse(await f.text());
                      if (!valid(w)) throw Error();
                      edit(w);
                    } catch {
                      alert("Invalid wheel file");
                    }
                  }}
                />
              </label>
            </details>
          </fieldset>
          <History busy={busy} items={hist} clear={() => save([])} />
        </>
      }
    >
      <svg viewBox="-260 -270 520 530">
        <circle r="249" fill="#57260e" stroke="#e8bd69" strokeWidth="6" />
        {Array.from({ length: 48 }, (_, i) => (
          <circle
            key={i}
            cy="-240"
            r="5"
            transform={"rotate(" + i * 7.5 + ")"}
            fill="#ffecab"
          />
        ))}
        <g ref={disk}>
          {arcs.map(({ start, size }, i) => {
            const rad = (Math.min(size, 359.999) * Math.PI) / 180;
            return (
              <g key={i} transform={"rotate(" + start + ")"}>
                <path
                  fill={items[i].color}
                  stroke="#ffe198"
                  strokeWidth="1.4"
                  d={`M0 0V-232A232 232 0 ${size > 180 ? 1 : 0} 1 ${232 * Math.sin(rad)} ${-232 * Math.cos(rad)}Z`}
                />
                <circle cy="-238" r="5" fill="#fff3b7" />
                <text
                  transform={"rotate(" + (size / 2 - 90) + ")"}
                  x="200"
                  textAnchor="end"
                  fill="white"
                  stroke="#1119"
                  strokeWidth="3"
                  paintOrder="stroke"
                  fontSize={Math.min(20, size * 1.55)}
                  fontWeight="bold"
                >
                  {items[i].name.length > 12
                    ? items[i].name.slice(0, 11) + "…"
                    : items[i].name}
                </text>
              </g>
            );
          })}
        </g>
        <circle r="36" fill="#14231b" stroke="#ecc778" strokeWidth="7" />
        <text y="15" fontSize="47" fill="#ecc778" textAnchor="middle">
          ♠
        </text>
        <path
          ref={pin}
          d="M-17 -260H17L0 -211Z"
          fill="#c31e2e"
          stroke="#ffdc87"
          strokeWidth="4"
        />
      </svg>
    </Table>
  );
}
