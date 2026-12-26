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
  if (duration) {
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      volume,
      ctx.currentTime + duration * 0.19,
    );
    filter.frequency.exponentialRampToValueAtTime(
      hz * 0.55,
      ctx.currentTime + duration,
    );
  }
  source.start(0, Math.random() * 4);
  if (duration) {
    track(source);
    gain.gain.setValueAtTime(volume, ctx.currentTime + duration * 0.68);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.stop(ctx.currentTime + duration);
  }
}
// Each contact combines damped resonances with a brief, filtered surface sound.
// Frequency, decay time, attack time, surface noise, upper resonance ratio.
const materials = {
  resin: [810, 0.008, 0.0007, 0.66, 2.19],
  wood: [380, 0.013, 0.0015, 0.48, 2.61],
  felt: [152, 0.024, 0.0028, 0.72, 1.78],
  peg: [640, 0.038, 0.002, 0.105, 2.47],
  bell: [548, 0.165, 0.009, 0.012, 2.03],
} as const;
type Material = keyof typeof materials;
const samplesByMaterial = new Map<Material, AudioBuffer>();
function sample(material: Material) {
  const cached = samplesByMaterial.get(material);
  if (cached) return cached;
  const [freq, decay, attack, roughness, ratio] = materials[material];
  const data = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * decay * 7),
    ctx.sampleRate,
  );
  const samples = data.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    const phase = 2 * Math.PI * freq * t;
    const env = Math.exp(-t / decay);
    grain +=
      (Math.random() * 2 - 1 - grain) *
      Math.min(0.65, (16 * freq) / ctx.sampleRate);
    const body = 0.69 * Math.sin(phase) + 0.31 * Math.sin(phase * ratio) * env;
    samples[i] =
      (1 - Math.exp(-t / attack)) * env * (body + grain * roughness * 2);
  }
  samplesByMaterial.set(material, data);
  return data;
}
function sound(
  material: Material,
  volume: number,
  delay = 0,
  bus = fx,
  rate = 1,
) {
  if (!ctx || prefs.mute || !bus.gain.value) return;
  const node = ctx.createBufferSource(),
    level = ctx.createGain();
  node.buffer = sample(material);
  node.playbackRate.value =
    rate * (material === "bell" ? 1 : 0.91 + Math.random() * 0.18);
  level.gain.value = volume;
  node.connect(level).connect(bus);
  track(node);
  node.start(ctx.currentTime + delay);
}
function stop() {
  for (const s of sources) s.stop();
  sources.clear();
  window.speechSynthesis?.cancel();
}
export const audio = {
  dice(contact: number, n: number) {
    const shake = contact === 0;
    const strength = [0.078, 0.21, 0.154, 0.11, 0.071][contact];
    const hits = shake ? Math.min(7, n + 3) : Math.min(4, n);
    for (let i = 0; i < hits; i++) {
      const delay = i * (shake ? 0.039 : 0.024) + Math.random() * 0.008;
      const volume = (strength * (0.83 + Math.random() * 0.17)) / (1 + i * 0.4);
      sound("resin", volume, delay);
      if (!shake) sound("felt", volume * 0.94, delay);
    }
  },
  rolling(seconds: number) {
    noise(seconds, 360, 0.115);
    noise(seconds * 0.8, 1040, 0.045);
  },
  coins(big: boolean) {
    for (let i = 0; i < (big ? 10 : 3); i++) {
      sound(
        "resin",
        0.075 / (1 + i * 0.14),
        0.045 * i,
        fx,
        1.15 + Math.random() * 0.35,
      );
      sound("peg", 0.038, 0.045 * i + 0.008, fx, 1.36 + Math.random() * 0.08);
    }
  },
  bearing() {
    sound("wood", 0.023);
  },
  pocket(hit: number) {
    sound("resin", 0.128 - hit * 0.014);
    sound("wood", 0.09 - hit * 0.01, 0.009);
  },
  pointer(progress: number) {
    sound("wood", 0.065 + progress * 0.04);
    sound("resin", 0.028, 0.012);
  },
  peg(y: number, n: number) {
    sound("peg", 0.064 / Math.sqrt(n), 0, fx, 1.12 - y * 0.00055);
  },
  land(n: number) {
    sound("felt", 0.16 / Math.sqrt(n));
    sound("wood", 0.096 / Math.sqrt(n));
  },
  race(duration: number) {
    sound("bell", 0.103);
    noise(duration, 540, 0.12);
  },
  hooves(beat: number) {
    sound("felt", beat % 2 ? 0.125 : 0.18);
    sound("wood", 0.048, 0.012);
    sound("felt", 0.082, 0.065);
  },
  cheer() {
    noise(1.45, 750, 0.19);
    noise(1.2, 1210, 0.062);
  },
  deal() {
    noise(0.11, 1450, 0.105);
    sound("felt", 0.085, 0.07);
  },
  draw() {
    sound("wood", 0.096);
    sound("peg", 0.045, 0.03);
  },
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
      noise(0, 310, 0.34, ambient);
      noise(0, 920, 0.07, ambient);
      // Distant chip clinks against a filtered murmur.
      window.setInterval(() => {
        if (
          !prefs.ambient ||
          prefs.mute ||
          document.hidden ||
          ctx.state !== "running"
        )
          return;
        if (Math.random() < 0.4) return;
        for (let i = 0; i < 3; i++)
          sound("resin", 0.067, i * (0.048 + Math.random() * 0.04), ambient);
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
    sound("bell", 0.074, 0.085);
    audio.announce(message);
  },
  announce(message: string) {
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
