// Procedural machinery sound effects (no audio files — synthesized with Web Audio API).
// Everything here runs fully offline.

const Sounds = (() => {
  let ctx = null;
  let noiseBuffer = null;
  let muted = localStorage.getItem('chimeMuted') === 'true';

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function getNoiseBuffer(c) {
    if (noiseBuffer) return noiseBuffer;
    const len = c.sampleRate * 2;
    noiseBuffer = c.createBuffer(1, len, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function noiseSource(c, filterType, freq, q) {
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    if (q) filter.Q.value = q;
    src.connect(filter);
    return { src, filter };
  }

  function envGain(c, dest, attack, hold, decay, peak) {
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.001, t + attack + hold + decay);
    g.connect(dest);
    return g;
  }

  // --- Individual machinery sounds ---

  function playHammer(c, master) {
    // Two sharp knocks: low thump + noise crack.
    [0, 0.22].forEach((delay) => {
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const g = c.createGain();
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.2);

      const { src, filter } = noiseSource(c, 'bandpass', 1800, 1.2);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.5, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      filter.connect(ng).connect(master);
      src.start(t);
      src.stop(t + 0.08);
    });
  }

  function playDrill(c, master) {
    // Rapid buzzy pulses like a jackhammer / power drill.
    const dur = 1.3;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 110;
    const oscGain = c.createGain();
    oscGain.gain.value = 0.35;
    osc.connect(oscGain);

    const { src, filter } = noiseSource(c, 'bandpass', 900, 0.8);
    const noiseGain = c.createGain();
    noiseGain.gain.value = 0.5;
    filter.connect(noiseGain);

    const mix = c.createGain();
    oscGain.connect(mix);
    noiseGain.connect(mix);
    mix.connect(master);

    // Amplitude gate to create the rattling pulse.
    const pulseHz = 22;
    const steps = Math.floor(dur * pulseHz);
    mix.gain.setValueAtTime(0, t0);
    for (let i = 0; i < steps; i++) {
      const t = t0 + i / pulseHz;
      mix.gain.setValueAtTime(0.8, t);
      mix.gain.linearRampToValueAtTime(0.15, t + 1 / pulseHz / 2);
    }
    mix.gain.linearRampToValueAtTime(0, t0 + dur);

    osc.start(t0);
    osc.stop(t0 + dur);
    src.start(t0);
    src.stop(t0 + dur);
  }

  function playDig(c, master) {
    // Shovel scrape: filtered noise sweeping down, then a soft thud.
    const t0 = c.currentTime;
    const { src, filter } = noiseSource(c, 'bandpass', 2500, 0.6);
    filter.frequency.setValueAtTime(2600, t0);
    filter.frequency.exponentialRampToValueAtTime(500, t0 + 0.5);
    const g = envGain(c, master, 0.03, 0.05, 0.45, 0.5);
    filter.connect(g);
    src.start(t0);
    src.stop(t0 + 0.6);

    const thumpT = t0 + 0.45;
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, thumpT);
    osc.frequency.exponentialRampToValueAtTime(35, thumpT + 0.2);
    const tg = c.createGain();
    tg.gain.setValueAtTime(0.6, thumpT);
    tg.gain.exponentialRampToValueAtTime(0.001, thumpT + 0.25);
    osc.connect(tg).connect(master);
    osc.start(thumpT);
    osc.stop(thumpT + 0.3);
  }

  function playClank(c, master) {
    // Metallic wrench clank: a few detuned resonant tones with fast decay.
    const t0 = c.currentTime;
    [523, 730, 1046].forEach((freq, i) => {
      const t = t0 + i * 0.015;
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.4 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.55);
    });
    const { src, filter } = noiseSource(c, 'highpass', 2000, 0.7);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.4, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    filter.connect(ng).connect(master);
    src.start(t0);
    src.stop(t0 + 0.06);
  }

  function playSaw(c, master) {
    // Sustained buzzy circular-saw tone with tremolo.
    const t0 = c.currentTime;
    const dur = 1.1;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, t0);
    osc.frequency.linearRampToValueAtTime(300, t0 + dur);

    const trem = c.createOscillator();
    trem.frequency.value = 28;
    const tremGain = c.createGain();
    tremGain.gain.value = 0.35;
    trem.connect(tremGain);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.35, t0 + 0.05);
    g.gain.setValueAtTime(0.35, t0 + dur - 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    tremGain.connect(g.gain);

    osc.connect(g).connect(master);
    trem.start(t0);
    trem.stop(t0 + dur);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  const VARIANTS = [playHammer, playDrill, playDig, playClank, playSaw];

  function playRandom() {
    if (muted) return;
    try {
      const c = getCtx();
      const master = c.createGain();
      master.gain.value = 0.55;
      master.connect(c.destination);
      const fn = VARIANTS[Math.floor(Math.random() * VARIANTS.length)];
      fn(c, master);
    } catch (e) {
      console.warn('Sound playback failed', e);
    }
  }

  function unlock() {
    // Must be called from a user gesture to satisfy browser autoplay policies.
    getCtx();
  }

  function setMuted(val) {
    muted = val;
    localStorage.setItem('chimeMuted', String(val));
  }

  function isMuted() {
    return muted;
  }

  return { playRandom, unlock, setMuted, isMuted };
})();
