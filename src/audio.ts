import { defaults } from "./shared";
let prefs = defaults,
  game = -1,
  ctx: AudioContext,
  fx: GainNode,
  ambient: GainNode,
  buffer: AudioBuffer;
const sources = new Set<AudioScheduledSourceNode>();
function track(node: AudioScheduledSourceNode) {
  sources.add(node);
  node.onended = () => sources.delete(node);
}
function levels() {
  if (!ctx) return;
  const master = prefs.mute ? 0 : prefs.master / 100;
  fx.gain.value =
    ((master * prefs.effects) / 100) * Number(prefs.games[game] ?? true);
  ambient.gain.value = ((master * prefs.ambient) / 100) * 0.24;
}
function noise(duration: number, hz: number, volume: number, bus = fx) {
  if (!ctx) return;
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = hz;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(bus);
  source.start();
  if (duration) {
    track(source);
    gain.gain.setValueAtTime(volume, ctx.currentTime + duration * 0.68);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.stop(ctx.currentTime + duration);
  }
}
function tap(freq = 300, volume = 0.25, duration = 0.085, delay = 0, bus = fx) {
  if (!ctx) return;
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = "triangle";
  o.frequency.value = freq;
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(bus);
  track(o);
  o.start(t);
  o.stop(t + duration);
}
function stop() {
  for (const s of sources) s.stop();
  sources.clear();
  window.speechSynthesis?.cancel();
}
export const audio = {
  tap,
  noise,
  stop,
  unlock() {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      fx = ctx.createGain();
      ambient = ctx.createGain();
      fx.connect(ctx.destination);
      ambient.connect(ctx.destination);
      buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] =
          (Math.random() * 2 - 1) *
          (0.7 +
            0.2 * Math.sin((i * 10 * Math.PI) / samples.length) +
            0.1 * Math.cos((i * 44 * Math.PI) / samples.length));
      levels();
      noise(0, 310, 0.55, ambient);
      noise(0, 1250, 0.12, ambient);
      // Distant chip clinks against a filtered murmur.
      window.setInterval(() => {
        if (
          !prefs.ambient ||
          prefs.mute ||
          document.hidden ||
          ctx.state !== "running"
        )
          return;
        const pitch = 900 + Math.random() * 900;
        for (let i = 0; i < 3; i++)
          tap(
            pitch + i * 53,
            0.14,
            0.09,
            i * (0.06 + Math.random() * 0.06),
            ambient,
          );
        if (Math.random() < 0.5) tap(2360, 0.06, 0.75, 0.4, ambient);
      }, 3400);
    }
    if (ctx.state === "suspended") void ctx.resume();
  },
  configure(p: typeof defaults, i: number) {
    prefs = p;
    game = i;
    levels();
    if (p.mute || !p.voice || !p.master || !p.games[i])
      window.speechSynthesis?.cancel();
  },
  win(message: string) {
    tap(850, 0.18, 0.47);
    tap(1275, 0.1, 0.65, 0.1);
    if (
      prefs.voice &&
      !prefs.mute &&
      prefs.master &&
      prefs.games[game] &&
      window.speechSynthesis
    ) {
      const speech = new SpeechSynthesisUtterance(message);
      speech.volume = prefs.master / 100;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(speech);
    }
  },
};
