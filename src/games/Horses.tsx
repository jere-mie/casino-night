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
import { Runner, Grandstand } from "./Runners";
const horseNames = [
  "Copper King",
  "Midnight",
  "Rocket Run",
  "Silver Star",
  "Wild Clover",
  "Red Baron",
];
const card = () => colors.map(() => random(21) + 8);

const dogNames = [
  "Ember",
  "Flashpoint",
  "Scout",
  "Snowdrop",
  "Bandit",
  "Honey",
];
export default function Horses({ index }: { index: number }) {
  const dog = index === 12,
    names = dog ? dogNames : horseNames;
  const [reset, setReset] = useState(0);
  const [horses, edit] = saved(dog ? "dogNames" : "names", names),
    [weights, set] = saved(dog ? "dogWeights" : "card", useState(card)[0]),
    [time, speed] = saved(dog ? "sprint" : "race", dog ? 9 : 15),
    [hist, save] = saved<string[]>("h" + index, []),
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
      legs: el.querySelectorAll("[data-leg]"),
      dust: el.querySelector("[data-dust]")!,
      phase: random(100) / 16,
      finish: 0.89 + order.indexOf(i) * 0.02,
    }));
    let beat = -1;
    show([]);
    run(
      time,
      (t) => {
        if (beat === -1 && t < 1) audio.race(((1 - t) * time) / p.speed);
        if (Math.floor(t * time * 5) > beat) {
          beat = Math.floor(t * time * 5);
          if (t < 1) {
            if (dog) audio.paws();
            else audio.hooves(beat);
          }
        }
        const camera = Math.min(t / 0.78, 1) * 2400;
        track
          .current!.querySelector("#stands")!
          .setAttribute(
            "patternTransform",
            "translate(" + -camera * 0.28 + " 0)",
          );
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
        runners.forEach(({ el, legs, dust, phase, finish }, i) => {
          const u = t / finish;
          const x =
            104 +
            696 * u +
            Math.sin(Math.min(1, u) * Math.PI) *
              (Math.sin(t * 12 + phase) * 60 + Math.cos(phase + t * 21) * 21);
          const stride = t * time * (dog ? 21 : 16) + phase;
          dust.setAttribute(
            "transform",
            "translate(" +
              (-16 * (stride % 3)) / 3 +
              " " +
              -4 * Math.sin(stride) +
              ")",
          );
          dust.setAttribute("opacity", String(1 - (stride % 3) / 3));
          el.setAttribute(
            "transform",
            `translate(${x} ${88 + i * 70 - 4 * Math.abs(Math.sin(stride))})`,
          );
          legs.forEach((leg, j) => {
            const wave =
              stride + (j % 2) * (dog ? 1.1 : 1.95) + (j < 2 ? 0 : Math.PI);
            leg.lastElementChild!.setAttribute(
              "transform",
              "rotate(" +
                (j < 2 ? -1 : 1) * Math.max(0, Math.cos(wave)) * 57 +
                " " +
                (j < 2 ? -68 : -22) +
                " -12)",
            );
            leg.setAttribute(
              "transform",
              `rotate(${Math.sin(wave) * (dog ? 67 : 49)} ${j < 2 ? -61 : -29} -23)`,
            );
          });
        });
      },
      () => {
        show(order);
        save([order.map((i) => horses[i]).join(" › "), ...hist].slice(0, 60));
        audio.cheer();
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
              <summary>Edit {dog ? "dog" : "horse"} names</summary>
              {horses.map((n, i) => (
                <input
                  key={i}
                  aria-label={(dog ? "Dog " : "Horse ") + (i + 1)}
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
      <svg
        key={reset}
        ref={track}
        viewBox="0 -80 910 550"
        className="rounded-xl"
      >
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
        <Grandstand />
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
        {rank.length > 0 && (
          <rect
            y={25 + rank[0] * 70}
            width="910"
            height="70"
            fill="#ffe47744"
            stroke="#ffe477"
            strokeWidth="3"
          />
        )}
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
            <Runner i={i} dog={dog} silk={colors[i]} />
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
