import { useState, useRef } from "react";
import { Bell, Crown } from "lucide-react";
import { Table, Action, History, useRound, saved } from "../shared";
import {
  classicPay,
  fruits,
  gems,
  lines,
  spinSlots,
  strips,
  vaultPay,
} from "../party";
import { audio } from "../audio";
const colors = [
  "#ca1937",
  "#f5b311",
  "#724497",
  "#d78b1c",
  "#173328",
  "#b4141f",
];
const jewels = [
  "#dadfff",
  "#ffc549",
  "#4b9aff",
  "#ff4361",
  "#44e19a",
  "#ffdf79",
];
function SymbolFace({ n, vault }: { n: number; vault: boolean }) {
  const Icon = vault ? (n === 5 ? Crown : null) : n === 3 ? Bell : null;
  return (
    <span
      className="symbol"
      aria-label={(vault ? gems : fruits)[n]}
      style={{ color: (vault ? jewels : colors)[n] }}
    >
      {Icon ? (
        <Icon fill="currentColor" />
      ) : vault ? (
        <svg viewBox="0 0 100 100" className="cut">
          <path
            fill="currentColor"
            stroke="#fffc"
            strokeWidth="2"
            d="M7 34L24 12H76L93 34L50 91Z"
          />
          <path fill="#0004" d="M7 34H31L50 91ZM69 34H93L50 91Z" />
          <path fill="#fffa" d="M24 12H76L69 34H31ZM7 34L24 12L31 34Z" />
          <path fill="#fff7" d="M31 34L50 12L69 34Z" />
          <path fill="#fff4" d="M50 91V34H69Z" />
          <path stroke="#fffffff0" fill="none" d="M7 34H93M24 12L50 91L76 12" />
          <path
            fill="white"
            d="M24 9L27 23L42 26L27 29L24 43L21 29L8 26L21 23Z"
          />
        </svg>
      ) : n < 3 ? (
        <svg viewBox="0 0 100 100" className="fruit">
          <path
            stroke="#543412"
            strokeWidth="5"
            fill="none"
            d={n === 0 ? "M27 63Q57 48 51 9Q79 24 75 66" : "M52 10L50 45"}
          />
          <path
            fill="#418436"
            stroke="#2c6727"
            strokeWidth="2"
            d="M53 16Q21 -2 12 24Q31 35 53 16Z"
          />
          {(n === 0
            ? [
                [28, 67, 23],
                [72, 63, 21],
              ]
            : [[50, 57, 36]]
          ).map(([x, y, r]) => (
            <g key={x}>
              <circle
                cx={x}
                cy={y}
                r={r}
                fill="currentColor"
                stroke="#461219"
                strokeWidth="2"
              />
              <path
                fill="#30041b40"
                d={`M${x - r} ${y}q${r} ${r * 1.28} ${r * 2} 0a${r} ${r} 0 0 1 ${-2 * r} 0`}
              />
              <ellipse
                cx={x - r * 0.32}
                cy={y - r * 0.43}
                rx={r * 0.29}
                ry={r * 0.16}
                fill="#fffb"
              />
            </g>
          ))}
        </svg>
      ) : n === 4 ? (
        <b>BAR</b>
      ) : (
        <em>7</em>
      )}
    </span>
  );
}
const names = ["Centre", "Top", "Bottom", "V", "Inverted V"];
export default function Slots({ index }: { index: number }) {
  const vault = index === 15;
  const [result, set] = useState(() =>
      spinSlots(vault, vault ? [0, 1, 2, 3, 4] : [1, 2, 3]),
    ),
    [played, show] = useState(false),
    [history, save] = saved<string[]>("h" + index, []);
  const { busy, count, run } = useRound();
  const reels = useRef<HTMLDivElement>(null);
  const pay = result.awards
    .map((amount, i) => (amount ? names[i] + " +" + amount : ""))
    .filter(Boolean);
  function spin() {
    const next = spinSlots(vault),
      length = next.rows.length;
    let stopped = 0,
      tick = -1;
    run(
      vault ? 4.1 : 3,
      (t) => {
        if (Math.floor(t * 22) > tick && t < 0.62) {
          tick = Math.floor(t * 22);
          audio.bearing();
        }
        next.stops.forEach((end, i) => {
          const start = result.stops[i],
            progress = Math.min(1, t / (0.58 + (0.42 * i) / (length - 1)));
          const position =
            progress === 1
              ? end
              : start + (36 + end - start) * (1 - (1 - progress) ** 2.3);
          const strip = reels.current!.children[i]
            .firstElementChild as HTMLElement;
          strip.style.transform = "translateY(" + (-position * 100) / 3 + "%)";
          if (progress === 1 && stopped === i) {
            stopped++;
            audio.land(1);
          }
        });
      },
      () => {
        set(next);
        show(true);
        const text = next.total
          ? next.total + (next.total === 1 ? " chip" : " chips")
          : "No match";
        const detail = vault
          ? next.awards
              .map((v, i) => (v ? names[i] + " " + v : ""))
              .filter(Boolean)
              .join(", ")
          : next.rows.map((r) => fruits[r[1]]).join(" · ");
        save([text + (detail ? " · " + detail : ""), ...history].slice(0, 100));
        if (next.total) audio.win(text);
        else audio.announce(text);
      },
    );
  }
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result" aria-live="polite">
            {busy
              ? "Spinning…"
              : !played
                ? vault
                  ? "Five lines"
                  : "Centre line"
                : result.total
                  ? result.total + (result.total === 1 ? " chip" : " chips")
                  : "No match"}
          </div>
          <Action busy={busy} start={spin}>
            Spin
          </Action>
          <p>
            {vault
              ? "5 chips per spin · Crowns are wild"
              : "1 chip per spin · Centre row pays"}
          </p>
          {played && !busy && pay.length > 0 && <b>{pay.join(" · ")}</b>}
          <details open>
            <summary>Paytable</summary>
            <div className="pay">
              <small>Match</small>
              <small>{vault ? "3 / 4 / 5" : "3 alike"}</small>
              {(vault ? gems : fruits).map((name, i) => (
                <div key={i}>
                  <span>
                    <SymbolFace n={i} vault={vault} />
                    {name}
                  </span>
                  <span>{vault ? vaultPay[i].join(" / ") : classicPay[i]}</span>
                </div>
              ))}
            </div>
            <p>
              {vault
                ? "Match from the left on any row, V or inverted V. Best award per line."
                : "One or two cherries from the left return 1 or 3 chips. Highest award only."}
            </p>
          </details>
          <History busy={busy} items={history} clear={() => save([])} />
        </>
      }
    >
      <div className={"machine " + (vault ? "vault" : "club")}>
        <div className="marquee">{vault ? "Emerald Vault" : "Cherry Club"}</div>
        <div className="reels" ref={reels}>
          {result.stops.map((stop, i) => (
            <div className="window" key={i}>
              <div
                style={{ transform: "translateY(" + (-stop * 100) / 3 + "%)" }}
              >
                {Array.from({ length: 52 }, (_, j) => (
                  <SymbolFace key={j} vault={vault} n={strips[i][j % 12]} />
                ))}
              </div>
              {[0, 1, 2].map((r) => (
                <div
                  key={r}
                  style={{ top: (r * 100) / 3 + "%" }}
                  className={
                    "marker " +
                    (!vault && r === 1 ? "center " : "") +
                    (!busy &&
                    played &&
                    result.wins.some(
                      (win, l) => i < win.length && lines[l][i] === r,
                    )
                      ? "lit"
                      : "")
                  }
                />
              ))}
            </div>
          ))}
        </div>
        <div className="paylines">
          {vault
            ? lines.map((line, i) => (
                <svg key={i} viewBox="0 0 60 30" aria-label={names[i]}>
                  <polyline
                    strokeWidth="3"
                    fill="none"
                    stroke={
                      !busy && played && result.awards[i]
                        ? "#ffe279"
                        : "#b6aa90"
                    }
                    points={line
                      .map((r, i) => i * 13 + 4 + "," + (r * 10 + 5))
                      .join(" ")}
                  />
                </svg>
              ))
            : "♦   ONE LINE   ♦"}
        </div>
      </div>
    </Table>
  );
}
