import { useState } from "react";
import { createPortal } from "react-dom";
import { bingoCard, callName, shuffle } from "../party";
import {
  Action,
  History,
  Range,
  Table,
  Toggle,
  saved,
  useAuto,
  useTiming,
  useRound,
} from "../shared";
import { audio } from "../audio";
function tickets(bingo: boolean) {
  return Array.from({ length: 4 }, () =>
    bingo ? bingoCard() : Array.from({ length: 80 }, (_, i) => i + 1),
  );
}
export default function Numbers({ index }: { index: number }) {
  const bingo = index === 13,
    total = bingo ? 75 : 80;
  const [picks, choose] = useState<number[]>([]),
    [drawn, set] = useState<number[]>([]),
    [pool, fill] = useState<number[]>([]),
    [auto, toggle] = useState(false),
    [delay, interval] = saved("bingoDelay", 5),
    [history, save] = saved<string[]>("h" + index, []),
    [paper, prepare] = useState(() => tickets(bingo));
  const { busy, run, count } = useRound();
  const hits = picks.filter((v) => drawn.includes(v));
  const latest = drawn.at(-1);
  const name = (n: number) => (bingo ? callName(n) : String(n));
  const pace = useTiming(
    index,
    "Draw duration",
    bingo ? 1.25 : 13,
    bingo ? 0.25 : 2,
    bingo ? 6 : 45,
    bingo ? 0.25 : 1,
    busy,
  );
  function draw() {
    const deck = bingo && pool.length ? pool : shuffle(total).map((i) => i + 1);
    const batch = deck.slice(0, bingo ? 1 : 20);
    let step = 0;
    if (!bingo) set([]);
    run(
      pace.value,
      (t) => {
        const n = Math.min(batch.length, Math.floor(t * (batch.length + 0.25)));
        if (n !== step) {
          step = n;
          set([...(bingo ? drawn : []), ...batch.slice(0, n)]);
          audio.draw();
        }
      },
      () => {
        const label = bingo
          ? name(batch[0])
          : (picks.length
              ? batch.filter((v) => picks.includes(v)).length + " matches · "
              : "") + batch.join(" ");
        if (bingo) {
          fill(deck.slice(1));
          if (drawn.length === 74) toggle(false);
          audio.announce(label);
        } else
          audio.win(picks.length ? label.split(" · ")[0] : "Draw complete");
        save([label, ...history].slice(0, 150));
      },
      drawn.length && bingo ? 0 : undefined,
    );
  }
  useAuto(auto && !busy && drawn.length < 75, delay, draw);
  function reset() {
    if (
      !bingo ||
      !drawn.length ||
      confirm("Clear the called balls and begin again?")
    ) {
      toggle(false);
      set([]);
      fill([]);
      choose([]);
    }
  }
  function select(v: number) {
    if (drawn.length) set([]);
    choose(picks.includes(v) ? picks.filter((x) => x !== v) : [...picks, v]);
  }
  const board = Array.from({ length: total }, (_, i) => i + 1);
  return (
    <Table
      count={count}
      panel={
        <>
          <div aria-live="polite" className="result">
            {bingo
              ? latest
                ? name(latest)
                : "Ready to call"
              : busy
                ? drawn.length + " of 20"
                : latest
                  ? picks.length
                    ? hits.length + " of " + picks.length + " matched"
                    : "Draw complete"
                  : picks.length + " of 10 picked"}
          </div>
          <Action busy={busy || drawn.length === 75} start={draw}>
            {bingo
              ? drawn.length === 75
                ? "All called"
                : "Call ball"
              : "Draw 20"}
          </Action>
          {bingo ? (
            <>
              <p>{drawn.length} of 75 called</p>
              <Toggle name="Auto call" on={auto} set={toggle} />
              {auto && (
                <Range
                  min={2}
                  max={30}
                  unit="s"
                  name="Pause between calls"
                  value={delay}
                  set={interval}
                />
              )}
            </>
          ) : (
            <>
              <p>
                Tap up to 10 numbers or play on paper. Gold rings mark picks.
                Red marks hits.
              </p>
              <button
                disabled={busy}
                onClick={() => {
                  set([]);
                  choose(
                    shuffle(80)
                      .slice(0, 10)
                      .map((x) => x + 1),
                  );
                }}
              >
                Quick pick
              </button>
            </>
          )}
          <button disabled={busy} onClick={reset}>
            {bingo ? "New game" : "Clear ticket"}
          </button>
          <button
            disabled={busy}
            onClick={() => {
              toggle(false);
              window.print();
              prepare(tickets(bingo));
            }}
          >
            Print 4 {bingo ? "cards" : "tickets"}
          </button>
          {pace.control}
          <History busy={busy} items={history} clear={() => save([])} />
        </>
      }
    >
      <div className={"numbers " + (bingo ? "bingo" : "")}>
        <div className="caller">
          <div className={"cage " + (busy ? "mixing" : "")}>
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                style={{
                  transform: "rotate(" + i * 36 + "deg) translateY(-4.4em)",
                }}
              />
            ))}
          </div>
          <strong key={drawn.length}>{latest ? name(latest) : "♠"}</strong>
          <div className="recent">
            {drawn
              .slice(-6, -1)
              .reverse()
              .map((n) => (
                <span key={n}>{n}</span>
              ))}
          </div>
        </div>
        <div className="numberGrid">
          {board.map((n) => {
            const called = drawn.includes(n),
              picked = picks.includes(n);
            const cell = <span className={called ? "called" : ""}>{n}</span>;
            return bingo ? (
              <div key={n}>
                {n % 15 === 1 && <b>{callName(n)[0]}</b>}
                {cell}
              </div>
            ) : (
              <button
                key={n}
                disabled={busy || (!picked && picks.length >= 10)}
                aria-pressed={picked}
                onClick={() => select(n)}
              >
                {cell}
              </button>
            );
          })}
        </div>
      </div>
      {createPortal(
        <div className="paper">
          {paper.map((ticket, i) => (
            <section key={i}>
              <h3>Casino Night · {bingo ? "Bingo" : "Keno"}</h3>
              <div
                style={{
                  gridTemplateColumns: "repeat(" + (bingo ? 5 : 10) + ",1fr)",
                }}
              >
                {bingo && [..."BINGO"].map((l) => <b key={l}>{l}</b>)}
                {ticket.map((n) => (
                  <span key={n}>{n || "Free"}</span>
                ))}
              </div>
            </section>
          ))}
        </div>,
        document.body,
      )}
    </Table>
  );
}
