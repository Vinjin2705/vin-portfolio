/** Synthesizes the classic Mac F# major startup chime synchronously inside a user gesture. */
export function playMacStartupChime(reducedMotion: boolean) {
  if (reducedMotion) return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch {
    return;
  }

  const trigger = () => {
    const now = ctx.currentTime + 0.01;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.65, now + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(4200, now);
    filter.frequency.exponentialRampToValueAtTime(850, now + 2.8);
    filter.Q.value = 0.6;

    filter.connect(master);
    master.connect(ctx.destination);

    const voices: Array<{ freq: number; type: OscillatorType; gain: number }> = [
      { freq: 92.5, type: "sine", gain: 0.45 },
      { freq: 185.0, type: "triangle", gain: 0.38 },
      { freq: 233.08, type: "sine", gain: 0.32 },
      { freq: 277.18, type: "triangle", gain: 0.28 },
      { freq: 369.99, type: "sine", gain: 0.26 },
      { freq: 466.16, type: "sine", gain: 0.18 },
      { freq: 554.37, type: "sine", gain: 0.12 },
    ];

    voices.forEach((v, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, now);
      osc.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 3, now);
      g.gain.setValueAtTime(v.gain, now);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 3.2);
    });

    window.setTimeout(() => ctx.close().catch(() => {}), 3500);
  };

  if (ctx.state === "running") {
    trigger();
  } else {
    ctx.resume().then(trigger).catch(() => ctx.close().catch(() => {}));
  }
}
