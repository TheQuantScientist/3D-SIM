// Procedural train sound, driven by the same physics state as everything else (no audio files):
//   rolling   low rumble of wheels on rail, louder and brighter with speed
//   wind      aerodynamic hiss, grows with speed squared
//   traction  inverter / motor whine whose pitch follows speed and whose level follows tractive or regen effort
//   doors     the two-tone door alarm while doors close
// Browsers only allow audio after a user gesture, so it starts on the first click or key press.
// Levels are illustrative (demo), not recordings of a Class 801.

export function createAudio() {
  let ctx = null;
  let n = null;
  let enabled = true;
  let lastPhase = '';
  let beepUntil = 0;

  const noiseBuffer = (brown) => {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else d[i] = w;
    }
    return buf;
  };
  const loop = (buf) => {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start();
    return s;
  };

  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    // rolling
    const rollLP = ctx.createBiquadFilter();
    rollLP.type = 'lowpass';
    rollLP.frequency.value = 200;
    const rollG = ctx.createGain();
    rollG.gain.value = 0;
    loop(noiseBuffer(true)).connect(rollLP).connect(rollG).connect(master);
    // wind
    const windBP = ctx.createBiquadFilter();
    windBP.type = 'bandpass';
    windBP.frequency.value = 900;
    windBP.Q.value = 0.6;
    const windG = ctx.createGain();
    windG.gain.value = 0;
    loop(noiseBuffer(false)).connect(windBP).connect(windG).connect(master);
    // traction whine: fundamental plus a stepped "carrier" partial
    const w1 = ctx.createOscillator();
    w1.type = 'sine';
    const w2 = ctx.createOscillator();
    w2.type = 'triangle';
    const whG = ctx.createGain();
    whG.gain.value = 0;
    const w2G = ctx.createGain();
    w2G.gain.value = 0.35;
    w1.connect(whG);
    w2.connect(w2G).connect(whG);
    whG.connect(master);
    w1.start();
    w2.start();
    // transformer hum while the pantograph is up
    const hum = ctx.createOscillator();
    hum.frequency.value = 100;
    const humG = ctx.createGain();
    humG.gain.value = 0.012;
    hum.connect(humG).connect(master);
    hum.start();
    // door alarm
    const bp = ctx.createOscillator();
    bp.type = 'square';
    const bpLP = ctx.createBiquadFilter();
    bpLP.type = 'lowpass';
    bpLP.frequency.value = 2200;
    const bpG = ctx.createGain();
    bpG.gain.value = 0;
    bp.connect(bpLP).connect(bpG).connect(master);
    bp.start();
    n = {master, rollLP, rollG, windBP, windG, w1, w2, whG, humG, bp, bpG};
  };

  const start = () => {
    if (!enabled) return;
    if (!ctx) build();
    if (ctx.state === 'suspended') ctx.resume();
  };

  /** S: journey state; camDist: camera distance in metres (farther = quieter) */
  const update = (S, camDist = 40) => {
    if (!ctx || !n) return;
    const t = ctx.currentTime;
    const on = enabled && !S.paused;
    // inverse-distance level: ~0.45 for a 40 m chase camera, near silence far off, loudest as the train sweeps past the lens
    const near = Math.max(0.04, Math.min(1.4, 18 / Math.max(4, camDist)));
    n.master.gain.setTargetAtTime(on ? 0.55 * near : 0, t, 0.15);
    const v = Math.min(1.1, S.v / 55.8); // fraction of 201 km/h
    n.rollG.gain.setTargetAtTime(0.32 * Math.min(1, v * 1.4), t, 0.2);
    n.rollLP.frequency.setTargetAtTime(140 + 900 * v, t, 0.2);
    n.windG.gain.setTargetAtTime(0.12 * v * v, t, 0.3);
    n.windBP.frequency.setTargetAtTime(700 + 1600 * v, t, 0.3);
    const effort = Math.min(1, (S.tractionF + S.regenF) / 180e3);
    const f = 55 + S.v * 14; // rises with motor speed
    n.w1.frequency.setTargetAtTime(f, t, 0.08);
    // carrier partial steps up in bands, like an inverter changing modulation mode
    const band = 1 + Math.floor(Math.min(3, S.v / 12));
    n.w2.frequency.setTargetAtTime(f * (1.5 + band * 0.5), t, 0.05);
    n.whG.gain.setTargetAtTime(0.09 * effort * (S.v > 0.2 ? 1 : 0.4), t, 0.12);
    // door alarm: beeps for the closing phase
    if (S.doorPhase !== lastPhase) {
      if (S.doorPhase === 'closing') beepUntil = t + 3.2;
      lastPhase = S.doorPhase;
    }
    if (t < beepUntil) {
      const ph = (beepUntil - t) % 0.5;
      n.bp.frequency.setValueAtTime(ph > 0.25 ? 1200 : 960, t);
      n.bpG.gain.setTargetAtTime(0.05, t, 0.01);
    } else n.bpG.gain.setTargetAtTime(0, t, 0.02);
  };

  return {
    start,
    update,
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) start();
      else if (n) n.master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      return enabled;
    },
  };
}
