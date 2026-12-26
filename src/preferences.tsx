import { games } from "./data";
import { Range, Toggle, defaults } from "./shared";
export function Preferences({
  p,
  set,
  fullscreen,
}: {
  p: typeof defaults;
  set: (v: typeof defaults) => void;
  fullscreen: () => void;
}) {
  function clear(all: boolean) {
    if (
      confirm(
        all
          ? "Delete all Casino Night settings, history, saved wheels and scores?"
          : "Clear history for all five games?",
      )
    ) {
      Object.keys(localStorage)
        .filter((k) => (all ? k.startsWith("cn:") : /^cn:h\d$/.test(k)))
        .forEach((k) => localStorage.removeItem(k));
      location.reload();
    }
  }
  return (
    <>
      <Toggle name="Mute" on={p.mute} set={(mute) => set({ ...p, mute })} />
      {(["master", "effects", "ambient"] as const).map((k, i) => (
        <Range
          key={k}
          name={["Master volume", "Sound effects", "Casino ambience"][i]}
          unit="%"
          value={p[k]}
          set={(v) => set({ ...p, [k]: v })}
        />
      ))}
      {"speechSynthesis" in window && (
        <Toggle
          name="Speak results"
          on={p.voice}
          set={(voice) => set({ ...p, voice })}
        />
      )}
      <details>
        <summary>Game audio</summary>
        <div className="stack">
          {games.map(([, name], i) => (
            <Toggle
              key={name}
              name={name}
              on={p.games[i]}
              set={(v) => set({ ...p, games: p.games.with(i, v) })}
            />
          ))}
        </div>
      </details>
      <Range
        name="Animation speed"
        min={0.5}
        max={2}
        step={0.25}
        unit="×"
        value={p.speed}
        set={(speed) => set({ ...p, speed })}
      />
      <Range
        name="Countdown"
        max={15}
        unit="s"
        value={p.count}
        set={(count) => set({ ...p, count })}
      />
      <Toggle
        name="Reduced motion"
        on={p.reduced}
        set={(reduced) => set({ ...p, reduced })}
      />
      <Toggle
        name="American roulette by default"
        on={p.american}
        set={(american) => set({ ...p, american })}
      />
      <Toggle name="TV mode" on={p.tv} set={(tv) => set({ ...p, tv })} />
      {"wakeLock" in navigator && (
        <Toggle
          name="Keep screen awake"
          on={p.wake}
          set={(wake) => set({ ...p, wake })}
        />
      )}
      {document.fullscreenEnabled && (
        <button onClick={fullscreen}>Toggle fullscreen</button>
      )}
      <button onClick={() => clear(false)}>Clear all game history</button>
      <button onClick={() => clear(true)}>Reset local data</button>
    </>
  );
}
