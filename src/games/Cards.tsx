import { useState } from "react";
import { Action, Table, History, saved, useTiming, useRound } from "../shared";
import {
  baccarat,
  baccaratValue,
  blackjack,
  high,
  rank,
  settle21,
  shuffle,
} from "../party";
import { audio } from "../audio";

const suit = (c: number) => "♠♥♣♦"[Math.floor(c / 13) % 4];
const face = (c: number) =>
  ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][c % 13];
const label = (c: number) => face(c) + suit(c);
// Use standard corner, centre and mirrored pip positions.
function positions(r: number) {
  const rows =
    r < 4
      ? [0, 100]
      : r <= 5
        ? [0, 100]
        : r <= 8
          ? [0, 50, 100]
          : [0, 33, 67, 100];
  const middle: Record<number, number[]> = {
    3: [50],
    5: [50],
    7: [25],
    8: [25, 75],
    9: [50],
    10: [17, 83],
  };
  return [
    ...rows.flatMap((y) =>
      r < 4
        ? [[50, y]]
        : [
            [0, y],
            [100, y],
          ],
    ),
    ...(middle[r] ?? []).map((y) => [50, y]),
  ];
}
function Card({ c }: { c: number }) {
  if (c < 0)
    return (
      <div className="playing back" aria-label="Face down">
        <span>♠</span>
      </div>
    );
  const corner = (
    <span>
      {face(c)}
      <br />
      {suit(c)}
    </span>
  );
  const r = rank(c);
  return (
    <div
      className={"playing " + (Math.floor(c / 13) % 2 ? "scarlet" : "")}
      aria-label={label(c)}
    >
      {corner}
      {r > 10 ? (
        <div className="court">
          <svg viewBox="0 0 100 80" fill="currentColor">
            <path d="M14 59L5 11 33 34 50 3 67 34 95 11 86 59ZM15 65H85V74H15Z" />
          </svg>
          {face(c)}
        </div>
      ) : r === 1 ? (
        <strong>{suit(c)}</strong>
      ) : (
        <div className="pips">
          {positions(r).map(([x, y], i) => (
            <span
              key={i}
              style={{
                position: "absolute",
                left: x + "%",
                top: y + "%",
                transform:
                  "translate(-50%,-50%) rotate(" + (y > 50 ? 180 : 0) + "deg)",
              }}
            >
              {suit(c)}
            </span>
          ))}
        </div>
      )}
      {corner}
    </div>
  );
}
type Hands = { a: number[]; b: number[] };
type Turn = "ready" | "choice" | "war" | "guess" | "dealer";
const empty: Hands = { a: [], b: [] };
const info: Record<number, string[]> = {
  5: [
    "Player",
    "Banker",
    "Closest to nine",
    "Player 1:1 · Banker 19:20 · Tie 8:1",
  ],
  6: [
    "Your hand",
    "Dealer",
    "Blackjack pays 3 to 2",
    "Dealer stands on all 17s. Aces count as 1 or 11.",
  ],
  7: [
    "Previous",
    "Current",
    "Aces high",
    "Call higher or lower. Ties keep the streak.",
  ],
  8: ["Dragon", "Tiger", "High card wins", "Aces low · Tie pays 8:1"],
  10: [
    "Player",
    "Dealer",
    "Aces high",
    "Tied? Surrender half or match your stake.",
  ],
};
export default function Cards({ index }: { index: number }) {
  const [left, right, subtitle, hint] = info[index];
  const [only, setOnly] = saved("dealerOnly", false),
    [history, save] = saved<string[]>("h" + index, []);
  const [deck, setDeck] = useState<number[]>([]),
    [hands, display] = useState(empty),
    [turn, setTurn] = useState<Turn>("ready"),
    [message, say] = useState(""),
    [streak, score] = useState(0);
  const { run, busy, count } = useRound();
  const bj = index === 6,
    solo = bj && only,
    hi = index === 7,
    bac = index === 5;
  const pace = useTiming(
    index,
    "Seconds per card",
    0.46,
    0.16,
    1.46,
    0.05,
    busy,
  );
  function finish(text: string, h: Hands) {
    say(text);
    setTurn("ready");
    save(
      [
        text +
          " · " +
          [h.a, h.b]
            .filter((v) => v.length)
            .map((v) => v.map(label).join(" "))
            .join(" / "),
        ...history,
      ].slice(0, 100),
    );
    audio.win(text);
  }
  function play(move: string) {
    const first = turn === "ready";
    const shoe = first
      ? shuffle((bac || index === 8 || index === 10 ? 8 : 1) * 52)
      : deck.slice();
    const frames: Hands[] = [];
    const next = () => shoe.shift()!;
    let outcome = "",
      nextTurn: Turn = "ready",
      runLength = first ? 0 : streak;
    let a = first ? [] : hands.a.slice(),
      b = first ? [] : hands.b.slice();
    function snap(hide = false) {
      frames.push({ a: a.slice(), b: hide ? [b[0], -1] : b.slice() });
    }
    if (bac) {
      const final = baccarat(shoe);
      for (let j = 0; j < 3; j++) {
        if (j < final.a.length) {
          a.push(final.a[j]);
          snap();
        }
        if (j < final.b.length) {
          b.push(final.b[j]);
          snap();
        }
      }
      const diff = baccaratValue(a) - baccaratValue(b);
      outcome = diff > 0 ? "Player wins" : diff < 0 ? "Banker wins" : "Tie";
    } else if (bj) {
      if (first) {
        if (!solo) {
          a.push(next());
          snap();
        }
        b.push(next());
        snap();
        if (!solo) {
          a.push(next());
          snap();
        }
        b.push(shoe[0]);
        snap(true);
      } else b = [hands.b[0], shoe[0]];
      const hole = next();
      if (move === "Hit" || move === "Double") {
        a.push(next());
        snap(true);
      }
      if (first && solo) {
        nextTurn = "dealer";
        outcome = "Play your hands";
      } else if (
        !solo &&
        move !== "Stand" &&
        move !== "Double" &&
        blackjack(a) < 21 &&
        blackjack(b) !== 21
      ) {
        nextTurn = "choice";
        outcome = "Your move";
      } else {
        snap();
        if (blackjack(a) <= 21 && !(blackjack(a) === 21 && a.length === 2)) {
          while (blackjack(b) < 17) {
            b.push(next());
            snap();
          }
        }
        outcome = solo
          ? blackjack(b) > 21
            ? "Dealer bust"
            : blackjack(b) === 21 && b.length === 2
              ? "Dealer blackjack"
              : "Dealer " + blackjack(b)
          : (move === "Double" ? "Double · " : "") + settle21(a, b);
      }
      if (nextTurn !== "ready") shoe.unshift(hole);
    } else if (hi) {
      a = b;
      b = [next()];
      snap();
      const diff = first ? 0 : high(b[0]) - high(a[0]);
      const miss = diff !== 0 && (move === "Higher") !== diff > 0;
      if (!miss && diff !== 0) runLength++;
      nextTurn = miss || !shoe.length ? "ready" : "guess";
      outcome = miss
        ? "Miss · " + runLength + " correct"
        : !shoe.length
          ? "Deck cleared · " + runLength
          : first
            ? "Make your call"
            : !diff
              ? "Push · Same rank"
              : "Correct · " + runLength;
    } else {
      if (!first) shoe.splice(0, 3);
      a = [next()];
      b = [];
      snap();
      b = [next()];
      snap();
      const value = index === 8 ? rank : high,
        diff = value(a[0]) - value(b[0]);
      if (index === 10 && !first) outcome = diff >= 0 ? "War won" : "War lost";
      else if (diff === 0 && index === 10) {
        outcome = "Tie · Go to war?";
        nextTurn = "war";
      } else outcome = diff === 0 ? "Tie" : (diff > 0 ? left : right) + " wins";
    }
    let previous = -1;
    run(
      pace.value * frames.length + 0.18,
      (t) => {
        const step = Math.min(
          frames.length - 1,
          Math.floor(t * (frames.length + 0.65)),
        );
        if (step !== previous) {
          previous = step;
          display(frames[step]);
          audio.deal();
        }
      },
      () => {
        setDeck(shoe);
        score(runLength);
        if (nextTurn === "ready") finish(outcome, frames.at(-1)!);
        else {
          say(outcome);
          setTurn(nextTurn);
          if ((!first && hi) || nextTurn === "war") audio.announce(outcome);
        }
      },
      first ? undefined : 0,
    );
  }
  function hand(title: string, cards: number[]) {
    const value =
      cards.length && !cards.includes(-1)
        ? bj
          ? blackjack(cards)
          : bac
            ? baccaratValue(cards)
            : null
        : null;
    return (
      <div className="hand">
        <div>
          {title}
          {value !== null && <b> · {value}</b>}
        </div>
        <div
          className="spread"
          style={
            {
              "--overlap":
                cards.length > 3 ? (3 - cards.length) / (cards.length - 1) : 0,
            } as React.CSSProperties
          }
        >
          {cards.length ? (
            cards.map((c, i) => <Card key={i + "-" + c} c={c} />)
          ) : (
            <Card c={-1} />
          )}
        </div>
      </div>
    );
  }
  const main =
    turn === "war"
      ? "Go to war"
      : turn === "guess"
        ? "Higher"
        : turn === "choice"
          ? "Hit"
          : turn === "dealer"
            ? "Reveal dealer"
            : hi
              ? "Start run"
              : "Deal";
  return (
    <Table
      count={count}
      panel={
        <>
          <div className="result" aria-live="polite">
            {busy ? "Dealing…" : message || subtitle}
          </div>
          {hi && (
            <p>
              Streak <b>{streak}</b> · Best{" "}
              <b>
                {Math.max(
                  streak,
                  ...history.map((h) =>
                    Number(h.match(/(?:· |Banked )(\d+)/)?.[1] ?? 0),
                  ),
                )}
              </b>
            </p>
          )}
          <div className="stack choices">
            <Action busy={busy} start={() => play(main)}>
              {main}
            </Action>
            {turn === "choice" && (
              <>
                <button disabled={busy} onClick={() => play("Stand")}>
                  Stand
                </button>
                {hands.a.length === 2 && (
                  <button disabled={busy} onClick={() => play("Double")}>
                    Double
                  </button>
                )}
              </>
            )}
            {turn === "war" && (
              <button
                disabled={busy}
                onClick={() => finish("Surrender · Half lost", hands)}
              >
                Surrender
              </button>
            )}
            {turn === "guess" && (
              <>
                <button disabled={busy} onClick={() => play("Lower")}>
                  Lower
                </button>
                <button
                  disabled={busy || !streak}
                  onClick={() => finish("Banked " + streak, hands)}
                >
                  Bank streak
                </button>
              </>
            )}
          </div>
          {bj && (
            <select
              disabled={busy || turn !== "ready"}
              aria-label="Blackjack mode"
              value={+only}
              onChange={(e) => {
                setOnly(!!+e.target.value);
                display(empty);
                say("");
              }}
            >
              <option value={0}>Shared table</option>
              <option value={1}>Dealer only</option>
            </select>
          )}
          <p>
            {solo
              ? "Use your own deck for physical hands. Reveal the dealer when everyone stands."
              : hint}
          </p>
          {pace.control}
          <History busy={busy} items={history} clear={() => save([])} />
        </>
      }
    >
      <div className={"baize " + (bj ? "twenty" : bac ? "baccarat" : "")}>
        {bj ? hand(right, hands.b) : hand(left, hands.a)}
        <div className="stamp">
          {bj ? "♠  21  ♠" : hi ? "♦" : bac ? "♠" : "VS"}
        </div>
        {!solo && (bj ? hand(left, hands.a) : hand(right, hands.b))}
      </div>
    </Table>
  );
}
