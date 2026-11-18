/**
 * Retro blips via Web Audio API — no audio files.
 * AudioContext is created on the first user gesture.
 */
(function (global) {
  var ctx = null;
  var master = null;
  var muted = false;
  var unlocked = false;

  function ensureCtx() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      // Keep overall output quiet
      master.gain.value = 0.14;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function unlock() {
    if (unlocked) {
      ensureCtx();
      return;
    }
    unlocked = true;
    ensureCtx();
  }

  function installUnlockListeners() {
    function onFirstGesture() {
      unlock();
      document.removeEventListener("pointerdown", onFirstGesture, true);
      document.removeEventListener("keydown", onFirstGesture, true);
    }
    document.addEventListener("pointerdown", onFirstGesture, true);
    document.addEventListener("keydown", onFirstGesture, true);
  }

  /**
   * Square/saw blip. start/dur in seconds from now. Total stay under ~0.3s per cue.
   */
  function tone(freq, start, dur, type, peak) {
    if (muted) return;
    var c = ensureCtx();
    if (!c || !master) return;

    var osc = c.createOscillator();
    var gain = c.createGain();
    var t0 = c.currentTime + start;
    var amp = peak == null ? 0.22 : peak;

    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(amp, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.02, dur));

    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  /** Rising two-note bling (~0.22s). */
  function playCorrect() {
    if (muted) return;
    unlock();
    tone(740, 0, 0.07, "square", 0.2);
    tone(1175, 0.08, 0.12, "square", 0.18);
  }

  /** Short low buzz (~0.18s). */
  function playWrong() {
    if (muted) return;
    unlock();
    tone(98, 0, 0.16, "sawtooth", 0.16);
    tone(82, 0.02, 0.14, "square", 0.08);
  }

  /** Short end-of-run jingle (~0.28s). */
  function playJingle() {
    if (muted) return;
    unlock();
    tone(523.25, 0, 0.06, "square", 0.16);
    tone(659.25, 0.07, 0.06, "square", 0.16);
    tone(783.99, 0.14, 0.1, "square", 0.18);
  }

  function setMuted(next) {
    muted = !!next;
  }

  function isMuted() {
    return muted;
  }

  installUnlockListeners();

  global.DbugSound = {
    unlock: unlock,
    playCorrect: playCorrect,
    playWrong: playWrong,
    playJingle: playJingle,
    setMuted: setMuted,
    isMuted: isMuted,
  };
})(typeof window !== "undefined" ? window : globalThis);
