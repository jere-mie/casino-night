import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  Action,
  History,
  Range,
  Table,
  Toggle,
  saved,
  useRound,
  useTiming,
} from "../shared";
import { audio } from "../audio";
import {
  basic,
  layout,
  roll,
  type Machine,
  type Setup,
  type Win,
} from "../slots";
import { SymbolFace } from "./SymbolFace";
import "./slots.css";

function Paytable({ machine: m }: { machine: Machine }) {
  return (
    <details className="payouts">
      <summary>Paytable & rules</summary>
      <p>
        {m.ways
          ? "Start on reel one. Match in any row on consecutive reels. Multiply the number of matching symbols on each reel to count the ways. Only the longest run of each symbol pays."
          : "Read each active line from the left. Only the best match per line pays."}
      </p>
      {m.vault && (
        <p>
          Crowns substitute for gems{m.ways ? " after the first reel" : ""}.
        </p>
      )}
      <div className="pay">
        <small>Symbol</small>
        <small>{m.vault ? "3 / 4 / 5 alike" : "3 alike"}</small>
        {m.names.map((name, i) =>
          m.vault && m.ways && i === 5 ? null : (
            <div key={name}>
              <span>
                <SymbolFace n={i} vault={m.vault} />
                {name}
              </span>
              <span>{m.pay[i].map((n) => n * m.unit).join(" / ")}</span>
            </div>
          ),
        )}
      </div>
      {!m.vault && !m.ways && (
        <p>
          One or two cherries from the left return {m.unit} or {3 * m.unit}{" "}
          chips.
        </p>
      )}
      {m.bonus && (
        <p>
          Stars anywhere pay separately.{" "}
          {m.vault
            ? "3, 4 or 5 stars pay 2×, 10× or 50× the spin cost and award 5, 8 or 12 free spins respectively."
            : "3 stars pay 2× the spin cost and award 5 free spins."}{" "}
          Free spins double all returns, including stars, without awarding extra
          spins.
        </p>
      )}
      <p>
        Figures are total chip returns at your selected unit, before bonuses.
        Settle with physical chips.
      </p>
    </details>
  );
}
function Paths({ machine: m }: { machine: Machine }) {
  return (
    <details>
      <summary>
        {m.active.length} active {m.active.length === 1 ? "line" : "lines"}
      </summary>
      <div className="lineMap">
        {m.active.map((line, i) => (
          <div key={i}>
            {i + 1}
            <svg viewBox="0 0 100 54">
              {line.map((r, c) => (
                <circle
                  key={c}
                  cx={((c + 0.5) * 100) / line.length}
                  cy={r * 18 + 9}
                  r="5"
                  fill="#ffe189"
                />
              ))}
              <polyline
                points={line
                  .map(
                    (r, c) =>
                      ((c + 0.5) * 100) / line.length + "," + (r * 18 + 9),
                  )
                  .join(" ")}
                fill="none"
                stroke="#efb446"
                strokeWidth="3"
              />
            </svg>
          </div>
        ))}
      </div>
    </details>
  );
}

function LineOverlay({ machine: m, win }: { machine: Machine; win: Win }) {
  if (win.line === undefined) return null;
  const points = win.positions
    .map(
      ([r], i) =>
        ((i + 0.5) * 100) / m.reels.length + "," + ((r + 0.5) * 100) / m.height,
    )
    .join(" ");
  return (
    <svg
      className="goldLine"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke="#743003"
        strokeWidth="1.6"
        fill="none"
      />
      <polyline points={points} stroke="#ffed96" strokeWidth=".8" fill="none" />
      {win.positions.map(([r], i) => (
        <circle
          key={i}
          cx={((i + 0.5) * 100) / m.reels.length}
          cy={((r + 0.5) * 100) / m.height}
          r="1.2"
          fill="#fff6bc"
          stroke="#bd7717"
          strokeWidth=".35"
        />
      ))}
    </svg>
  );
}
function ReelBank({
  machine: m,
  stops,
  shown,
  bank,
}: {
  machine: Machine;
  stops: number[];
  shown: Win[];
  bank: React.Ref<HTMLDivElement>;
}) {
  const height = m.height;
  return (
    <div className="reels" ref={bank}>
      {m.reels.map((strip, i) => (
        <div className="window" key={i}>
          <div
            className="strip"
            aria-hidden="true"
            style={{
              transform: "translateY(" + (-stops[i] * 100) / height + "%)",
            }}
          >
            {Array.from({ length: strip.length + height }, (_, j) => (
              <SymbolFace key={j} vault={m.vault} n={strip[j % strip.length]} />
            ))}
          </div>
          {Array.from({ length: height }, (_, r) => {
            const lit = shown.some((win) => win.positions[i]?.includes(r));
            return (
              <div
                key={r}
                aria-label={
                  strip[(stops[i] + r) % strip.length] === 6
                    ? "Star"
                    : m.names[strip[(stops[i] + r) % strip.length]]
                }
                style={{ top: (r * 100) / height + "%" }}
                className={
                  "marker " +
                  (lit
                    ? "lit"
                    : shown.length
                      ? "shade"
                      : m.active.length === 1 && r === 1
                        ? "center"
                        : "")
                }
              />
            );
          })}
        </div>
      ))}
      {shown.length === 1 && <LineOverlay machine={m} win={shown[0]} />}
    </div>
  );
}

const modes = ["Classic", "Lines", "Ways"] as const;
const chips = (n: number) => n + (Math.abs(n) === 1 ? " chip" : " chips");
export default function Slots({ index }: { index: number }) {
  const vault = index === 15,
    max = vault ? 50 : 9;
  const [config, configure] = saved<Setup>("slotSetup" + index, {
    ...basic,
    bonus: true,
    lines: vault ? 20 : 5,
  });
  const machine = useMemo(() => layout(vault, config), [vault, config]);
  const [bonus, store] = saved("slotBonus" + index, { remaining: 0, bank: 0 });
  const [history, save] = saved<string[]>("h" + index, []);
  const [result, set] = useState<ReturnType<typeof roll> | null>(null);
  const [focus, select] = useState(-1),
    [cycling, cycle] = useState(true);
  const { busy, count, run, p } = useRound();
  const pace = useTiming(
    index,
    "Spin duration",
    vault ? 4 : 3,
    1,
    12,
    0.5,
    busy,
  );
  const bank = useRef<HTMLDivElement>(null);
  const stops = result?.stops ?? (vault ? [0, 1, 2, 3, 4] : [1, 2, 3]);
  const free = bonus.remaining > 0;
  const wins = !busy && result ? result.wins : [];
  const current = wins.length === 1 ? wins[0] : wins[focus];
  const shown = current ? [current] : wins;
  const big = result && result.total >= machine.cost * 10;
  const advanced = config.mode !== "Classic";
  const total = result?.total ?? 0;
  const net = total - (result?.free ? 0 : machine.cost);
  useEffect(() => {
    if (!cycling || p.reduced || wins.length < 2) return;
    const timer = setInterval(
      () => select((i) => (i === wins.length - 1 ? -1 : i + 1)),
      2000,
    );
    return () => clearInterval(timer);
  }, [wins.length, cycling, p.reduced]);
  function change(patch: Partial<Setup>) {
    if (free || busy) return;
    configure({ ...config, ...patch });
    set(null);
    select(-1);
  }
  function spin() {
    const next = roll(machine, free);
    const length = machine.reels.length;
    let stopped = 0,
      tick = -1;
    select(-1);
    cycle(true);
    run(
      pace.value,
      (t) => {
        if (t < 0.7 && Math.floor(t * pace.value * 9) > tick) {
          tick = Math.floor(t * pace.value * 9);
          audio.bearing();
        }
        next.stops.forEach((end, i) => {
          const progress = Math.min(1, t / (0.58 + (0.42 * i) / (length - 1)));
          const size = machine.reels[i].length;
          const travel = Math.ceil(34 / size) * size + end - stops[i];
          const pos =
            progress === 1
              ? end
              : stops[i] + travel * (1 - (1 - progress ** 1.35) ** 2.4);
          const strip = bank.current!.children[i]
            .firstElementChild as HTMLElement;
          strip.style.transform =
            "translateY(" + (-(pos % size) * 100) / machine.height + "%)";
          if (progress === 1 && stopped === i) {
            stopped++;
            audio.land(1);
          }
        });
      },
      () => {
        const remaining = free ? bonus.remaining - 1 : next.awarded;
        const sum = free ? bonus.bank + next.total : 0;
        store({ remaining, bank: sum });
        set(next);
        const text = next.total ? chips(next.total) : "No match";
        const extra = next.awarded ? " · " + next.awarded + " free spins" : "";
        const detail = next.wins
          .map((w) => w.title + " +" + w.amount)
          .join(", ");
        save(
          [
            text +
              extra +
              " · " +
              (free ? "Free ×2" : chips(machine.cost)) +
              " · " +
              machine.caption +
              (detail ? " · " + detail : ""),
            ...history,
          ].slice(0, 100),
        );
        if (next.awarded || next.total > (free ? 0 : machine.cost)) {
          audio.win(text + extra);
          audio.coins(next.total >= machine.cost * 10);
        } else audio.announce(text);
      },
    );
  }
  const updateFocus = (i: number) => {
    cycle(false);
    select(i);
  };
  const banner = busy
    ? "Reels in motion"
    : current
      ? current.title + "  +" + current.amount
      : wins.length
        ? wins.length + " wins · " + chips(total)
        : result
          ? "No match"
          : machine.ways
            ? "Match in any row"
            : machine.active.length === 1
              ? "Centre line pays"
              : "Match from left to right";
  return (
    <Table
      count={count}
      panel={
        <>
          <div aria-live="polite" className="result slotResult">
            {busy
              ? "Spinning…"
              : result
                ? total
                  ? chips(total)
                  : "No match"
                : machine.caption}
          </div>
          <Action busy={busy} start={spin}>
            {free ? "Free spin · " + bonus.remaining + " left" : "Spin"}
          </Action>
          {advanced && result && !busy && (
            <div className="net">
              Net this spin{" "}
              <b>
                {net > 0 ? "+" : ""}
                {chips(net)}
              </b>
            </div>
          )}
          {free || result?.free ? (
            <p className="bonusText">
              2× bonus · {chips(bonus.bank)} {free ? "so far" : "in free spins"}
            </p>
          ) : null}
          <fieldset disabled={busy || free} className="slotControls">
            <div className="modeBar">
              {modes.map((mode) => (
                <button
                  key={mode}
                  aria-pressed={config.mode === mode}
                  onClick={() => change({ mode })}
                >
                  {mode}
                </button>
              ))}
            </div>
            {config.mode === "Lines" && (
              <>
                <Range
                  name="Active lines"
                  min={1}
                  max={max}
                  value={config.lines}
                  set={(lines) => change({ lines })}
                />
                <div className="quickLines">
                  {(vault ? [1, 5, 10, 20, 30, 50] : [1, 3, 5, 7, 9]).map(
                    (n) => (
                      <button
                        key={n}
                        aria-pressed={config.lines === n}
                        onClick={() => change({ lines: n })}
                      >
                        {n}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
            {machine.ways && vault && (
              <label className="slotLabel">
                Rows
                <select
                  value={config.rows}
                  onChange={(e) => change({ rows: +e.target.value })}
                >
                  {[3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} rows · {(n ** 5).toLocaleString("en-US")} ways
                    </option>
                  ))}
                </select>
              </label>
            )}
            {advanced && (
              <>
                <label className="slotLabel">
                  {machine.ways ? "Chip multiplier" : "Chips per line"}
                  <select
                    value={config.unit}
                    onChange={(e) => change({ unit: +e.target.value })}
                  >
                    {[1, 2, 5, 10].map((n) => (
                      <option key={n} value={n}>
                        {n}
                        {machine.ways ? "×" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <Toggle
                  name="Star bonus & free spins"
                  on={config.bonus}
                  set={(bonus) => change({ bonus })}
                />
              </>
            )}
          </fieldset>
          <p className="slotLabel">
            {machine.caption}
            <b>{free ? "Free" : chips(machine.cost) + " / spin"}</b>
          </p>
          {pace.control}
          {wins.length > 0 && (
            <details>
              <summary>Win breakdown ({wins.length})</summary>
              {wins.map((w, i) => (
                <button
                  className="slotLabel w-full"
                  key={i}
                  aria-pressed={current === w}
                  onClick={() => updateFocus(i)}
                >
                  {w.title}
                  <b>+{w.amount}</b>
                </button>
              ))}
            </details>
          )}
          <Paytable machine={machine} />
          {!machine.ways && <Paths machine={machine} />}
          <History busy={busy} items={history} clear={() => save([])} />
        </>
      }
    >
      <div
        className={
          "machine " +
          (vault ? "vault" : "club") +
          (wins.length ? " paying" : "") +
          (free || result?.free ? " bonusRound" : "") +
          (busy ? " spinning" : "")
        }
        style={
          {
            "--rows": machine.height,
            "--columns": machine.reels.length,
          } as CSSProperties
        }
      >
        <div className="marquee">
          <span />{" "}
          {free || result?.free
            ? "Free Spins · 2×"
            : vault
              ? "Emerald Vault"
              : "Cherry Club"}{" "}
          <span />
        </div>
        <div className="meter">
          <div>
            Play<b>{machine.caption}</b>
          </div>
          <div>
            Stake
            <b>
              {(busy || !result ? free : result.free) ? "Free" : machine.cost}
            </b>
          </div>
          <div>
            Return<b>{busy ? "—" : total}</b>
          </div>
        </div>
        <ReelBank machine={machine} stops={stops} shown={shown} bank={bank} />
        <div className="winTicker">
          {wins.length > 1 && (
            <button
              title="Previous win"
              onClick={() =>
                updateFocus(focus <= 0 ? wins.length - 1 : focus - 1)
              }
            >
              <ChevronLeft />
            </button>
          )}
          <strong>{banner}</strong>
          {wins.length > 1 && (
            <>
              <button
                title="Next win"
                onClick={() => updateFocus((focus + 1) % wins.length)}
              >
                <ChevronRight />
              </button>
              {!p.reduced && (
                <button
                  title={cycling ? "Pause highlights" : "Cycle wins"}
                  onClick={() => cycle(!cycling)}
                >
                  {cycling ? <Pause /> : <Play />}
                </button>
              )}
              <button title="All wins" onClick={() => updateFocus(-1)}>
                All
              </button>
            </>
          )}
        </div>
        {wins.length > 0 && (big || result?.awarded) ? (
          <div className="jackpot">
            {result?.awarded
              ? "★ " + result.awarded + " FREE SPINS ★"
              : "★ BIG WIN ★"}
          </div>
        ) : null}
      </div>
    </Table>
  );
}
