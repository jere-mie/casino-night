import { useRef, useState } from "react";
import {
  Action,
  Range,
  Table,
  Toggle,
  History,
  saved,
  useRound,
  useAuto,
} from "../shared";
import { random, european, american, color, describe, mod } from "../logic";
import { audio } from "../audio";
const paint = (n: string) =>
  ({ Red: "#bd1827", Black: "#111518", Green: "#008356" })[color(n)];
function Wheel({
  order,
  rotor,
  ball,
  winner,
}: {
  winner: string;
  order: string[];
  rotor: React.Ref<SVGGElement>;
  ball: React.Ref<SVGGElement>;
}) {
  const d = 360 / order.length,
    k = Math.tan(Math.PI / order.length);
  return (
    <svg viewBox="-305 -305 610 610" aria-label="Roulette wheel">
      <defs>
        {Object.entries({
          brass: [
            "#714017",
            "#ffe499",
            "#95531d",
            "#fff4ba",
            "#ab6523",
            "#ffe79e",
            "#673311",
          ],
          wood: [
            "#290f07",
            "#8c391b",
            "#441607",
            "#a95527",
            "#421206",
            "#61200c",
          ],
          ivory: ["#fff", "#fffdeb", "#b4a888", "#433b30"],
          hub: [
            "#fce9a6",
            "#bd8134",
            "#693916",
            "#201206",
            "#130907",
            "#3b1909",
          ],
        }).map(([id, colors], i) => {
          const Tag = i < 2 ? "linearGradient" : "radialGradient";
          return (
            <Tag
              key={id}
              id={id}
              {...(i < 2
                ? { x2: "85%", y2: "65%" }
                : { cx: "36%", cy: "30%", r: "74%" })}
            >
              {colors.map((c, j) => (
                <stop key={j} offset={j / (colors.length - 1)} stopColor={c} />
              ))}
            </Tag>
          );
        })}
      </defs>
      {[
        "brass",
        "wood",
        "brass",
        "wood",
        "brass",
        "#190b06",
        "wood",
        "brass",
      ].map((c, i) => (
        <circle
          key={i}
          r={[302, 298, 284, 281, 272, 268, 254, 238][i]}
          fill={c.startsWith("#") ? c : "url(#" + c + ")"}
        />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + i * 22.5 + ")"}
          fill="url(#brass)"
          d={
            i % 2 ? "M0 -255l10 4 -10 4 -10 -4Z" : "M0 -260l4 10 -4 10 -4 -10Z"
          }
        />
      ))}
      <g className="roulette-drift">
        <g ref={rotor}>
          {order.map((n, i) => (
            <g key={n} data-pocket={n} transform={"rotate(" + i * d + ")"}>
              <path
                fill={paint(n)}
                stroke="#e0bd7c"
                strokeWidth="1.3"
                d={`M${-234 * k} -234H${234 * k}L${160 * k} -160H${-160 * k}Z`}
              />
              <path
                fill="#0006"
                d={`M${-196 * k} -196H${196 * k}L${160 * k} -160H${-160 * k}Z`}
              />
              <path
                stroke="#f9dc91"
                strokeWidth="3"
                d={`M${-196 * k} -196L${-160 * k} -160`}
              />
              {n === winner && (
                <path
                  className="winning-pocket"
                  fill="#ffcf532b"
                  stroke="#ffdf86"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  d={`M${-234 * k} -234H${234 * k}L${161 * k} -161H${-161 * k}Z`}
                />
              )}
              <text
                y="-208"
                fill="white"
                fontFamily="Georgia"
                fontWeight="bold"
                fontSize="21"
                textAnchor="middle"
              >
                {n}
              </text>
            </g>
          ))}
          <circle r="197" fill="none" stroke="url(#brass)" strokeWidth="4" />
          <circle
            r="161"
            fill="url(#hub)"
            stroke="url(#brass)"
            strokeWidth="6"
          />
          {[151, 143, 88, 76, 52].map((r) => (
            <circle
              key={r}
              r={r}
              fill="none"
              stroke="url(#brass)"
              strokeWidth={r === 76 ? 6 : 1.5}
            />
          ))}
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={"rotate(" + (a + 45) + ")"}>
              <rect
                x="-9"
                y="-111"
                width="18"
                height="100"
                fill="url(#brass)"
              />
              <circle cy="-110" r="16" fill="url(#brass)" />
            </g>
          ))}
          <circle r="46" fill="url(#brass)" />
          <circle r="33" fill="url(#hub)" />
          <circle r="27" fill="url(#brass)" />
          <g ref={ball} data-ball="" transform="translate(0 -178)">
            <circle r="12" cx="2" cy="3" fill="#0007" />
            <circle r="10.5" fill="url(#ivory)" />
          </g>
        </g>
      </g>
    </svg>
  );
}
export default function Roulette() {
  const { busy, run, count, p } = useRound(),
    [us, setUS] = useState(p.american),
    [time, speed] = saved("spin", 7),
    [auto, toggle] = useState(false),
    [interval, wait] = saved("interval", 6),
    [hist, save] = saved<string[]>("h0", []),
    [win, show] = useState("");
  const rotor = useRef<SVGGElement>(null),
    ball = useRef<SVGGElement>(null),
    rotation = useRef(0);
  const order = us ? american : european;
  function start() {
    const i = random(order.length),
      initial = rotation.current,
      // The extra wheel travel is independent of the winning pocket.
      end = initial + 1080 + random(360),
      offset = (360 * i) / order.length,
      launch = initial + (360 * Math.max(0, order.indexOf(win))) / order.length,
      travel = 8 * 360 + mod(launch - end - offset);
    let prev = -1,
      hit = -1;
    run(
      time,
      (t) => {
        const w = initial + (end - initial) * (1 - (1 - t ** 1.4) ** 2.6);
        const drop = Math.min(1, Math.max(0, (t - 0.56) / 0.31));
        const a =
          launch -
          travel * (1 - (1 - Math.min(1, t / 0.86) ** 1.25) ** 2) +
          drop * (w - end) +
          Math.sin(drop * 6 * Math.PI) * 5 * (1 - drop);
        const r =
          178 +
          85 * Math.sin((Math.min(1, t * 7) * Math.PI) / 2) -
          85 * drop +
          12 * Math.sin(drop * 5 * Math.PI) * (1 - drop);
        rotor.current?.setAttribute("transform", "rotate(" + w + ")");
        ball.current?.setAttribute(
          "transform",
          `rotate(${drop === 1 ? offset : a - w}) translate(0 ${-r})`,
        );
        if (prev < 0 && t < 0.83) {
          audio.rolling(((1 - t) * time) / p.speed);
        }
        if (Math.floor(w / 15) !== prev && t < 0.83) {
          prev = Math.floor(w / 15);
          audio.bearing();
        }
        if (drop > 0 && Math.floor(drop * 5) !== hit) {
          hit = Math.floor(drop * 5);
          audio.pocket(hit);
        }
      },
      () => {
        rotation.current = end % 360;
        show(order[i]);
        save([order[i], ...hist].slice(0, 300));
        audio.win(order[i] + " " + color(order[i]));
      },
    );
  }
  useAuto(auto && !busy, interval, start);
  const freq = order
    .map((n) => ({ n, f: hist.filter((v) => v === n).length }))
    .sort((a, b) => b.f - a.f);
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result" aria-live="polite">
            {busy ? (
              "Spinning…"
            ) : win ? (
              <>
                <span className="pocket" style={{ background: paint(win) }}>
                  {win}
                </span>
                <p className="text-base mt-2">{describe(win)}</p>
              </>
            ) : us ? (
              "American"
            ) : (
              "European"
            )}
          </div>
          <Action busy={busy} start={start}>
            Spin
          </Action>
          <div className="flex gap-1 flex-wrap">
            {hist.slice(0, 8).map((n, i) => (
              <span key={i} className="pocket" style={{ background: paint(n) }}>
                {n}
              </span>
            ))}
          </div>
          <fieldset disabled={busy}>
            <select
              aria-label="Wheel type"
              value={+us}
              onChange={() => {
                setUS(!us);
                show("");
                rotation.current = 0;
              }}
            >
              <option value="0">European · 0</option>
              <option value="1">American · 0 & 00</option>
            </select>
            <Range
              name="Spin duration"
              min={3}
              max={15}
              value={time}
              set={speed}
              unit="s"
            />
          </fieldset>
          <Toggle name="Auto spin" on={auto} set={toggle} />
          {auto && (
            <Range
              name="Interval"
              min={2}
              max={60}
              value={interval}
              set={wait}
              unit="s"
            />
          )}
          <details>
            <summary>Hot & cold numbers</summary>Historical only · both wheels
            <br />
            Hot{" "}
            {freq
              .filter((x) => x.f)
              .slice(0, 3)
              .map((x) => x.n + " (" + x.f + ")")
              .join(", ")}
            <br />
            Cold{" "}
            {freq
              .slice(-3)
              .map((x) => x.n + " (" + x.f + ")")
              .join(", ")}
          </details>
          <details>
            <summary>Betting layout</summary>
            <div className="grid grid-cols-3 text-center">
              {order
                .slice()
                .sort((a, b) => +a - +b)
                .map((n) => (
                  <span
                    key={n}
                    style={{
                      background: paint(n),
                      gridColumn: +n ? "" : "span 3",
                      border: "1px solid #ebd8ab",
                    }}
                  >
                    {n}
                  </span>
                ))}
            </div>
            1–18 · Even · Red · Black · Odd · 19–36
          </details>
          <History
            busy={busy}
            items={hist}
            clear={() => {
              if (!busy) save([]);
            }}
          />
        </>
      }
    >
      <Wheel
        winner={busy && !count ? "" : win}
        key={String(us)}
        {...{ order, rotor, ball }}
      />
    </Table>
  );
}
