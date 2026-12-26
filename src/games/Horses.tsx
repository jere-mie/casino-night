import { useRef, useState } from "react";
import { Action, Table, Range, History, saved, useRound } from "../shared";
import { random, pick } from "../logic";
import { audio } from "../audio";
const colors = [
  "#d52d34",
  "#1466be",
  "#f2bd27",
  "#008256",
  "#973fbc",
  "#ec6726",
];
const coats = [
  "#572d20",
  "#272326",
  "#943d16",
  "#ead5b5",
  "#512419",
  "#a35321",
];
const names = [
  "Copper King",
  "Midnight",
  "Rocket Run",
  "Silver Star",
  "Wild Clover",
  "Red Baron",
];
const card = () => names.map(() => random(21) + 8);
function Horse({ i }: { i: number }) {
  const coat = coats[i],
    silk = colors[i];
  return (
    <>
      <ellipse cx="-46" cy="3" rx="40" ry="4.5" fill="#30140064" />
      <path
        fill="#21120d"
        d="M-65 -32Q-82 -45 -96 -26Q-84 -32 -79 -24L-62 -26Z"
      />
      {[0, 1, 2, 3].map((j) => (
        <g data-leg="" key={j}>
          <path
            d={j < 2 ? "M-61 -23l-7 10 8 11" : "M-29 -24l7 12 -5 10"}
            stroke={j % 2 ? coat : "#361e19"}
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={j < 2 ? "M-62 -2h7" : "M-29 -2h7"}
            stroke="#15130e"
            strokeWidth="4"
          />
        </g>
      ))}
      <path
        fill={coat}
        d="M-70 -25Q-72 -38 -56 -36L-36 -34Q-25 -37 -16 -47L-12 -54L-10 -47L-6 -48L-7 -43L0 -33Q-1 -26 -13 -33L-23 -20Q-27 -12 -44 -18Q-68 -13 -70 -25"
      />
      <path fill="#1c1210" d="M-15 -47L-33 -32L-43 -35Q-30 -36 -27 -43Z" />
      <circle cx="-9" cy="-41" r="1.5" fill="black" />
      <path d="M-4 -37Q-10 -27 -33 -33" stroke="#efd4a4" fill="none" />
      <rect x="-55" y="-35" width="22" height="16" rx="3" fill={silk} />
      <text x="-48" y="-22" fontSize="13" fill="white" fontWeight="bold">
        {i + 1}
      </text>
      <path
        d="M-46 -36l12 4 -7 9"
        stroke="#fff9e5"
        fill="none"
        strokeWidth="5"
      />
      <path
        d="M-49 -36l13 -12 12 13"
        stroke={silk}
        strokeWidth="8"
        fill="none"
        strokeLinejoin="round"
      />
      <circle cx="-31" cy="-51" r="6" fill="#e4a972" />
      <path fill={silk} d="M-38 -52q4 -14 14 -2l4 2Z" />
    </>
  );
}
export default function Horses() {
  const [reset, setReset] = useState(0);
  const [horses, edit] = saved("names", names),
    [weights, set] = saved("card", useState(card)[0]),
    [time, speed] = saved("race", 15),
    [hist, save] = saved<string[]>("h1", []),
    [rank, show] = useState<number[]>([]);
  const { busy, count, run, p } = useRound(),
    track = useRef<SVGSVGElement>(null);
  const total = weights.reduce((a, b) => a + b);
  function race() {
    track
      .current!.querySelectorAll("[data-horse]")
      .forEach((el, i) =>
        el.setAttribute("transform", `translate(104 ${88 + i * 70})`),
      );
    for (const id of ["doors", "gates"])
      track.current!.querySelector("#" + id)!.removeAttribute("transform");
    track
      .current!.querySelector("#finish")!
      .setAttribute("transform", "translate(3200 0)");
    const pool = weights.slice(),
      order = pool.map(() => {
        const i = pick(pool);
        pool[i] = 0;
        return i;
      });
    const runners = Array.from(
      track.current!.querySelectorAll<SVGGElement>("[data-horse]"),
    ).map((el, i) => ({
      el,
      legs: el.querySelectorAll("g"),
      phase: random(100) / 16,
      finish: 0.89 + order.indexOf(i) * 0.02,
    }));
    let beat = -1;
    show([]);
    run(
      time,
      (t) => {
        if (beat === -1) {
          audio.tap(1260, 0.4, 1);
          audio.noise(p.reduced ? 0.2 : time / p.speed, 680, 0.38);
        }
        if (Math.floor(t * time * 5) > beat) {
          beat = Math.floor(t * time * 5);
          audio.tap(95 + (beat % 3) * 20, 0.3);
          audio.noise(0.12, 260, 0.5);
        }
        const camera = Math.min(t / 0.78, 1) * 2400;
        track
          .current!.querySelector("#sand")!
          .setAttribute(
            "patternTransform",
            "translate(" + (-camera % 167) + " 0)",
          );
        track
          .current!.querySelector("#rail")!
          .setAttribute(
            "patternTransform",
            "translate(" + (-camera % 100) + " 0)",
          );
        track
          .current!.querySelector("#doors")!
          .setAttribute(
            "transform",
            `translate(${-camera} ${-500 * Math.min(1, t * 20)})`,
          );
        track
          .current!.querySelector("#gates")!
          .setAttribute("transform", "translate(" + -camera + " 0)");
        track
          .current!.querySelector("#finish")!
          .setAttribute("transform", "translate(" + (3200 - camera) + " 0)");
        runners.forEach(({ el, legs, phase, finish }, i) => {
          const u = t / finish;
          const x =
            104 +
            696 * u +
            Math.sin(Math.min(1, u) * Math.PI) *
              (Math.sin(t * 12 + phase) * 60 + Math.cos(phase + t * 21) * 21);
          const stride = t * time * 16 + phase;
          el.setAttribute(
            "transform",
            `translate(${x} ${88 + i * 70 - 4 * Math.abs(Math.sin(stride))})`,
          );
          legs.forEach((leg, j) =>
            leg.setAttribute(
              "transform",
              `rotate(${Math.sin(stride + (j % 2) * Math.PI + (j < 2 ? 0 : 1)) * 48} ${j < 2 ? -61 : -29} -23)`,
            ),
          );
        });
      },
      () => {
        show(order);
        save([order.map((i) => horses[i]).join(" › "), ...hist].slice(0, 60));
        audio.noise(2, 1050, 0.46);
        audio.win(horses[order[0]] + " wins");
      },
      p.count || 3,
    );
  }
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result">
            {busy
              ? "Off to the races"
              : rank.length
                ? horses[rank[0]] + " wins!"
                : "Race card"}
          </div>
          <Action start={race} busy={busy || horses.some((n) => !n.trim())}>
            Start race
          </Action>
          {(rank.length ? rank : names.map((_, i) => i)).map((i, j) => (
            <div key={i} className="flex gap-2 items-center">
              {!!rank.length && <b>{j + 1}.</b>}
              <span className="rounded px-2" style={{ background: colors[i] }}>
                {i + 1}
              </span>
              <span className="flex-1 break-all">{horses[i]}</span>
              {!rank.length && (
                <small>
                  {((weights[i] * 100) / total).toFixed(1)}% ·{" "}
                  {(total / weights[i]).toFixed(2)}×
                </small>
              )}
            </div>
          ))}
          <fieldset disabled={busy}>
            <button
              onClick={() => {
                set(card());
                show([]);
                setReset(reset + 1);
              }}
            >
              New race card
            </button>
            <Range
              name="Race duration"
              min={6}
              max={40}
              unit="s"
              value={time}
              set={speed}
            />
            <details>
              <summary>Edit horse names</summary>
              {horses.map((n, i) => (
                <input
                  key={i}
                  aria-label={"Horse " + (i + 1)}
                  maxLength={20}
                  value={n}
                  onChange={(e) => {
                    edit(horses.with(i, e.target.value));
                    show([]);
                    setReset(reset + 1);
                  }}
                />
              ))}
            </details>
          </fieldset>
          <History busy={busy} items={hist} clear={() => save([])} />
        </>
      }
    >
      <svg key={reset} ref={track} viewBox="0 0 910 470" className="rounded-xl">
        <defs>
          <linearGradient id="dirt" x2="0" y2="1">
            <stop stopColor="#764527" />
            <stop offset=".12" stopColor="#a4683c" />
            <stop offset=".52" stopColor="#bc8757" />
            <stop offset=".98" stopColor="#945832" />
            <stop offset="1" stopColor="#dfbf8a" />
          </linearGradient>
          <pattern
            id="sand"
            width="167"
            height="71"
            patternUnits="userSpaceOnUse"
          >
            {Array.from({ length: 123 }, (_, i) => (
              <ellipse
                key={i}
                cx={(i * 43) % 167}
                cy={(i * i + 17 * i) % 71}
                rx={(i % 5) + 0.5}
                ry=".67"
                fill={i % 2 ? "#ffe4aa35" : "#34140036"}
              />
            ))}
          </pattern>
          <pattern
            id="rail"
            width="100"
            height="470"
            patternUnits="userSpaceOnUse"
          >
            <rect width="100" height="470" fill="#246435" />
            <path stroke="#164423" strokeWidth="50" d="M25 0V470" />
            <path
              stroke="#f6e8c5"
              strokeWidth="6"
              d="M0 17h100M20 15v12M0 452h100M20 452v15"
            />
          </pattern>
          <pattern
            id="check"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <rect width="20" height="20" fill="white" />
            <path d="M0 0h10v10H0ZM10 10h10v10H10Z" />
          </pattern>
        </defs>
        <rect width="910" height="470" fill="url(#rail)" />
        {names.map((_, i) => (
          <rect
            key={i}
            x="0"
            y={25 + i * 70}
            width="910"
            height="70"
            fill="url(#dirt)"
          />
        ))}
        <rect y="25" width="910" height="420" fill="url(#sand)" />
        <rect
          id="finish"
          x="0"
          transform="translate(3200 0)"
          width="20"
          height="470"
          fill="url(#check)"
        />
        <g id="gates">
          {names.map((_, i) => (
            <rect
              key={i}
              x="0"
              y={25 + i * 70}
              width="111"
              height="68"
              stroke="#e0c389"
              strokeWidth="5"
              fill="#172b26"
            />
          ))}
        </g>
        {names.map((_, i) => (
          <g key={i} data-horse="" transform={`translate(104 ${88 + i * 70})`}>
            <Horse i={i} />
          </g>
        ))}
        <g id="doors">
          {names.map((_, i) => (
            <path
              key={i}
              d={`M110 ${i * 70 + 29}v61`}
              stroke="#f4d590"
              strokeWidth="8"
              strokeDasharray="6 2"
            />
          ))}
        </g>
      </svg>
    </Table>
  );
}
