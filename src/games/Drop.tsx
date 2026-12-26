import { useState } from "react";
import { Action, Table, saved, History, useTiming, useRound } from "../shared";
import { random } from "../logic";
import { audio } from "../audio";
const empty = [0, 0, 0, 0];
export default function Drop() {
  const [round, advance] = useState(1),
    [chips, keep] = useState(100),
    [alloc, split] = useState(empty),
    [door, open] = useState(-1),
    [denom, amount] = useState(10),
    [history, save] = saved<string[]>("h11", []);
  const { busy, count, run, p } = useRound();
  const remaining = chips - alloc.reduce((a, b) => a + b),
    revealed = door >= 0,
    over = revealed && (round === 5 || !chips);
  const pace = useTiming(11, "Reveal duration", 2.6, 0.6, 8, 0.2, busy);
  function drop() {
    if (revealed) {
      split(empty);
      open(-1);
      advance(over ? 1 : round + 1);
      if (over) keep(100);
      return;
    }
    const target = random(4),
      left = chips - alloc[target];
    let tick = -1;
    run(
      pace.value,
      (t) => {
        if (t < 0.7 && Math.floor(t * 9) !== tick) {
          tick = Math.floor(t * 9);
          audio.pointer(t);
        }
        if (t >= 0.7 && tick !== 9) {
          tick = 9;
          open(target);
          audio.land(1);
        }
      },
      () => {
        keep(left);
        audio.win(left + " chips left");
        save(
          [
            "Round " +
              round +
              " · " +
              (target + 1) +
              " opened · " +
              alloc[target] +
              " lost · " +
              left +
              " left",
            ...history,
          ].slice(0, 100),
        );
      },
    );
  }
  const full = alloc.filter(Boolean).length === 3;
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result" aria-live="polite">
            {busy
              ? "Dropping…"
              : over
                ? chips + " banked"
                : revealed
                  ? chips + " survived"
                  : remaining + " to place"}
          </div>
          <Action busy={busy || (!revealed && remaining !== 0)} start={drop}>
            {over ? "Play again" : revealed ? "Next round" : "Open a door"}
          </Action>
          {revealed ? (
            <p>
              Door {door + 1} opened · {alloc[door]} chips lost
            </p>
          ) : (
            <>
              <p>
                Place all {chips} chips on up to three doors. One random door
                drops each round.
              </p>
              <div className="flex justify-between">
                {[1, 5, 10, 25].map((n) => (
                  <button
                    key={n}
                    disabled={busy}
                    onClick={() => amount(n)}
                    aria-pressed={denom === n}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                disabled={busy}
                onClick={() =>
                  split([
                    Math.ceil(chips / 3),
                    Math.round(chips / 3),
                    Math.floor(chips / 3),
                    0,
                  ])
                }
              >
                Spread evenly
              </button>
              <button disabled={busy} onClick={() => split(empty)}>
                Clear doors
              </button>
            </>
          )}
          {pace.control}
          <History busy={busy} items={history} clear={() => save([])} />
        </>
      }
    >
      <div className="dropTable">
        <h2>Round {round} of 5</h2>
        <div className="doors">
          {alloc.map((v, i) => (
            <div key={i}>
              <div className={"door " + (door === i ? "open" : "")}>
                <div
                  style={{
                    transitionDuration: p.reduced
                      ? "0s"
                      : Math.min(0.56, (pace.value * 0.29) / p.speed) + "s",
                  }}
                >
                  <small>Door {i + 1}</small>
                  <strong>{v}</strong>
                </div>
              </div>
              <div className="flex justify-center">
                <button
                  aria-label={"Remove from " + (i + 1)}
                  disabled={busy || revealed || !v}
                  onClick={() => split(alloc.with(i, Math.max(0, v - denom)))}
                >
                  −
                </button>
                <button
                  aria-label={"Place on " + (i + 1)}
                  disabled={busy || revealed || (!v && full) || !remaining}
                  onClick={() => {
                    audio.draw();
                    split(alloc.with(i, v + Math.min(remaining, denom)));
                  }}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Table>
  );
}
