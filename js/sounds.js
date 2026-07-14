const SoundFx = (() => {
  let ctx = null;
  let muted = false;

  function init() {
    if (!ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return false;
        ctx = new Ctor();
      } catch (e) { return false; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function tone(freq, dur, type, vol) {
    if (muted || !ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (dur || 0.1));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (dur || 0.1));
    } catch (e) {}
  }

  function seq(notes) {
    notes.forEach(([f, d, t, v], i) => {
      setTimeout(() => tone(f, d, t, v), i * 100);
    });
  }

  return {
    init,
    get muted() { return muted; },
    toggleMute() { muted = !muted; return !muted; },
    keyClick() { tone(600, 0.04, 'sine', 0.06); },
    correct() { tone(523, 0.08); setTimeout(() => tone(659, 0.08), 80); },
    wrong() { tone(180, 0.15, 'sawtooth', 0.1); },
    streak() { tone(880, 0.06, 'sine', 0.12); },
    levelComplete() {
      seq([[523,0.1],[587,0.1],[659,0.1],[784,0.12],[1047,0.2]]);
    },
  };
})();
