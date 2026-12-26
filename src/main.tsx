import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Volume2,
  VolumeX,
  Settings,
  Monitor,
  Maximize,
  Minimize,
  Trophy,
  CircleHelp,
  ArrowRight,
  House,
  X,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/cormorant-garamond/latin-700.css";
import "./style.css";
import "./tables.css";
import { games, rules, shortcuts, gameId } from "./data";
import { Pref, saved, defaults } from "./shared";
import { audio } from "./audio";
import { Preferences, Scoreboard, useDisplay } from "./panels";
const components = [
  lazy(() => import("./games/Roulette")),
  lazy(() => import("./games/Horses")),
  lazy(() => import("./games/Dice")),
  lazy(() => import("./games/Plinko")),
  lazy(() => import("./games/Prize")),
  lazy(() => import("./games/Cards")),
  lazy(() => import("./games/Cards")),
  lazy(() => import("./games/Cards")),
  lazy(() => import("./games/Cards")),
  lazy(() => import("./games/Numbers")),
  lazy(() => import("./games/Cards")),
  lazy(() => import("./games/Drop")),
  lazy(() => import("./games/Numbers")),
  lazy(() => import("./games/Slots")),
  lazy(() => import("./games/Slots")),
];
function route() {
  if (location.hash === "#/dogs") return 1;
  return games.findIndex(([id]) => location.hash === "#/" + id);
}
const groups = {
  All: games.map((_, i) => i),
  Tables: [0, 1, 2, 3, 4],
  Cards: [5, 6, 7, 8, 10],
  Draws: [9, 12, 11],
  Slots: [13, 14],
};
function Lobby({
  group,
  select,
}: {
  group: keyof typeof groups;
  select: (g: keyof typeof groups) => void;
}) {
  return (
    <main className="lobby">
      <div className="heading">
        <div className="ornament">♦</div>
        <h1>Game Lobby</h1>
        <div className="ornament">♦</div>
      </div>
      <div className="filters">
        {(Object.keys(groups) as (keyof typeof groups)[]).map((g) => (
          <button key={g} aria-pressed={group === g} onClick={() => select(g)}>
            {g}
          </button>
        ))}
      </div>
      <div className="cards" data-group={group}>
        {games.map(
          ([id, name, desc], i) =>
            groups[group].includes(i) && (
              <a href={"#/" + id} key={id}>
                <img
                  src={import.meta.env.BASE_URL + gameId(i) + ".webp"}
                  alt=""
                />
                <div className="caption">
                  <div>
                    <h2>{name}</h2>
                    <p>{desc}</p>
                  </div>
                  <span>
                    <ArrowRight />
                  </span>
                </div>
              </a>
            ),
        )}
      </div>
      <div className="suits">
        ♠ <i>♥</i> ♣ <i>♦</i>
      </div>
    </main>
  );
}
function App() {
  const [group, select] = useState<keyof typeof groups>("All");
  const [idx, go] = useState(route),
    [modal, open] = useState(""),
    [p, set] = saved("prefs", defaults, (stored) => ({
      ...defaults,
      ...stored,
      games: games.map(
        (_, i) =>
          stored.games?.[stored.games.length === 16 ? gameId(i) : i] ?? true,
      ),
    })),
    [version, reset] = useState(0),
    [full, screen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useDisplay(p.tv, p.wake);
  const Game = idx < 0 ? null : components[idx];
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else
      document.documentElement
        .requestFullscreen?.()
        .catch(() => alert("Fullscreen is unavailable here."));
  }
  function mute() {
    set({ ...p, mute: !p.mute });
  }
  function restart() {
    if (
      Game &&
      confirm(
        (gameId(idx) >= 14
          ? "Clear this game’s history and any unused free spins?"
          : "Clear this game’s history and restart?") +
          " Your preferences and scoreboard will stay.",
      )
    ) {
      localStorage.removeItem("cn:h" + gameId(idx));
      localStorage.removeItem("cn:slotBonus" + gameId(idx));
      reset((v) => v + 1);
      audio.stop();
    }
  }
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    audio.configure(p, idx);
  }, [p, idx]);
  useEffect(() => {
    const hash = () => {
      audio.stop();
      go(route());
      open("");
      window.scrollTo(0, 0);
    };
    const fs = () => screen(!!document.fullscreenElement);
    window.addEventListener("hashchange", hash);
    document.addEventListener("fullscreenchange", fs);
    window.addEventListener("pointerdown", audio.unlock);
    window.addEventListener("keydown", audio.unlock);
    return () => {
      window.removeEventListener("hashchange", hash);
      document.removeEventListener("fullscreenchange", fs);
    };
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        modal ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as Element).closest("input,textarea,select,[contenteditable]")
      )
        return;
      switch (e.key.toLowerCase()) {
        case " ":
          if (Game) {
            e.preventDefault();
            document.querySelector<HTMLButtonElement>("[data-play]")?.click();
          }
          break;
        case "m":
          mute();
          break;
        case "f":
          fullscreen();
          break;
        case "h":
          location.hash = "/";
          break;
        case "r":
          restart();
          break;
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <Pref.Provider value={p}>
      <div
        className={
          (p.tv ? "tv " : "") +
          (p.reduced ? "reduced " : "") +
          (Game ? "game" : "")
        }
      >
        <header>
          <nav>
            <a className="brand" href="#/" title="Home">
              <img src={import.meta.env.BASE_URL + "spade.svg"} />
              Casino Night
            </a>
            <button
              className="named"
              title="Scoreboard"
              onClick={() => open("Scoreboard")}
            >
              <Trophy />
              <span>Scoreboard</span>
            </button>
            <button
              className="named"
              title="TV mode"
              aria-pressed={p.tv}
              onClick={() => set({ ...p, tv: !p.tv })}
            >
              <Monitor />
              <span>TV Mode</span>
            </button>
            <div className="divider" />
            <button title={p.mute ? "Unmute" : "Mute"} onClick={mute}>
              {p.mute ? <VolumeX /> : <Volume2 />}
            </button>
            <button title="Game rules" onClick={() => open("Game rules")}>
              <CircleHelp />
            </button>
            <button title="Settings" onClick={() => open("Settings")}>
              <Settings />
            </button>
            {document.fullscreenEnabled && (
              <button title="Fullscreen" onClick={fullscreen}>
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </nav>
        </header>
        {Game ? (
          <main>
            <div className="gameTitle">
              <a href="#/" title="Lobby">
                <House /> <span>Lobby</span>
              </a>
              <h1>{games[idx][1]}</h1>
              <button onClick={() => open("Game rules")}>Rules</button>
            </div>
            <Suspense fallback={<p>Dealing…</p>}>
              <Game key={idx + "-" + version} index={gameId(idx)} />
            </Suspense>
          </main>
        ) : (
          <Lobby group={group} select={select} />
        )}
        <dialog
          ref={dialog}
          aria-label={modal}
          onCancel={() => open("")}
          onClick={(e) => {
            if (e.target === dialog.current) open("");
          }}
        >
          <article>
            <div className="flex justify-between items-center">
              <h2>{modal}</h2>
              <button title="Close" onClick={() => open("")}>
                <X />
              </button>
            </div>
            {modal === "Settings" ? (
              <Preferences p={p} set={set} fullscreen={fullscreen} />
            ) : modal === "Scoreboard" ? (
              <Scoreboard />
            ) : (
              <>
                <p>
                  Play with physical chips. Agree on stakes and payouts at home.
                  The optional scoreboard is manual. For entertainment only.
                </p>
                {games.map(
                  ([, name], i) =>
                    (idx < 0 || idx === i) && (
                      <details key={name} open={idx === i}>
                        <summary>{name}</summary>
                        {rules[i]}
                      </details>
                    ),
                )}
                <p>{shortcuts}</p>
              </>
            )}
          </article>
        </dialog>
      </div>
    </Pref.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js");
