import { useState, useEffect } from "react";
import { saved } from "./shared";
export { Preferences } from "./preferences";
type Player = { name: string; id: string; balance: number; initial: number };
export function Scoreboard() {
  const [data, set] = saved<{ players: Player[]; undo: Player | null }>(
      "scores",
      { players: [], undo: null },
    ),
    [name, edit] = useState(""),
    [initial, start] = saved("initial", 100),
    [amount, size] = useState(5);
  const { players, undo } = data;
  function adjust(player: Player, d: number) {
    set({
      players: players.map((x) =>
        x === player ? { ...x, balance: x.balance + d } : x,
      ),
      undo: player,
    });
  }
  return (
    <>
      <p>Physical chips · Track balances manually.</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          set({
            ...data,
            players: [
              ...players,
              {
                id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
                name: name.trim(),
                initial,
                balance: initial,
              },
            ],
          });
          edit("");
        }}
      >
        <input
          aria-label="Player name"
          placeholder="Player name"
          maxLength={30}
          value={name}
          onChange={(e) => edit(e.target.value)}
        />
        <label>
          Starting chips{" "}
          <input
            type="number"
            className="w-28"
            min="0"
            max="100000000"
            value={initial}
            onChange={(e) => start(+e.target.value)}
          />
        </label>
        <button className="primary">Add player</button>
      </form>
      {!!players.length && (
        <>
          <label>
            Adjustment{" "}
            <input
              className="w-28"
              type="number"
              min={1}
              value={amount}
              onChange={(e) => size(Math.min(1e8, Math.floor(+e.target.value)))}
            />
          </label>
          {players
            .slice()
            .sort((a, b) => b.balance - a.balance)
            .map((x, i) => (
              <div key={x.id} className="flex gap-1 items-center">
                <span className="flex-1 break-all">
                  {i + 1}. {x.name}
                </span>
                <b>{x.balance}</b>
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    disabled={amount < 1}
                    onClick={() => adjust(x, d * amount)}
                  >
                    {d === 1 ? "+" : "−"}
                  </button>
                ))}
                <button
                  title="Remove player"
                  onClick={() =>
                    set({
                      players: players.filter((y) => x !== y),
                      undo: x.id === undo?.id ? null : undo,
                    })
                  }
                >
                  ×
                </button>
              </div>
            ))}
          <button
            disabled={!undo}
            onClick={() =>
              undo &&
              set({
                players: players.map((x) => (x.id === undo.id ? undo : x)),
                undo: null,
              })
            }
          >
            Undo adjustment
          </button>
          <button
            onClick={() =>
              confirm("Restore everyone’s starting balances?") &&
              set({
                players: players.map((x) => ({ ...x, balance: x.initial })),
                undo: null,
              })
            }
          >
            Reset session
          </button>
        </>
      )}
    </>
  );
}
export function useDisplay(tv: boolean, wake: boolean) {
  useEffect(() => {
    if (!tv) return;
    let timer: number;
    function reveal() {
      document.body.classList.remove("idle");
      clearTimeout(timer);
      timer = window.setTimeout(
        () => document.body.classList.add("idle"),
        3800,
      );
    }
    const events = [
      "keydown",
      "pointermove",
      "pointerdown",
      "scroll",
      "focusin",
    ];
    events.forEach((k) => window.addEventListener(k, reveal));
    reveal();
    return () => {
      clearTimeout(timer);
      document.body.classList.remove("idle");
      events.forEach((k) => window.removeEventListener(k, reveal));
    };
  }, [tv]);
  useEffect(() => {
    if (!wake || !navigator.wakeLock) return;
    let active = true,
      lock: WakeLockSentinel | undefined;
    async function acquire() {
      if (!document.hidden) {
        try {
          const l = await navigator.wakeLock.request("screen");
          if (active) lock = l;
          else await l.release();
        } catch {
          /* browser may deny on low battery */
        }
      }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      active = false;
      void lock?.release();
      document.removeEventListener("visibilitychange", acquire);
    };
  }, [wake]);
}
