(function (global) {
  "use strict";

  const NS = (global.RuleStacker = global.RuleStacker || {});

  let audioCtx = null;
  let muted = false;

  function ensureCtx() {
    if (!audioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + (delay || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol || 0.06, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch (e) {}
  }

  const Audio = {
    setMuted(val) {
      muted = Boolean(val);
    },
    isMuted() {
      return muted;
    },
    pickup(combo) {
      const step = Math.min(12, Math.max(0, (combo || 1) - 1));
      const base = 520 * Math.pow(1.06, step);
      tone(base, 0.09, "triangle", 0.07, base * 1.18);
    },
    goldenPickup() {
      tone(660, 0.1, "triangle", 0.08, 880, 0);
      tone(880, 0.12, "triangle", 0.08, 1175, 0.07);
      tone(1175, 0.18, "sine", 0.08, 1320, 0.14);
    },
    dash() {
      tone(320, 0.11, "sine", 0.06, 120);
    },
    jump(isDouble) {
      tone(isDouble ? 540 : 400, 0.09, "sine", 0.06, isDouble ? 760 : 580);
    },
    draftOpen() {
      tone(392, 0.09, "triangle", 0.07, 440, 0);
      tone(523, 0.12, "triangle", 0.08, 587, 0.08);
    },
    rulePick() {
      tone(523, 0.08, "triangle", 0.07, 659, 0);
      tone(659, 0.14, "triangle", 0.08, 784, 0.07);
    },
    synergy() {
      tone(523, 0.09, "square", 0.05, null, 0);
      tone(659, 0.09, "square", 0.05, null, 0.08);
      tone(784, 0.1, "square", 0.05, null, 0.16);
      tone(1046, 0.22, "triangle", 0.08, null, 0.24);
    },
    reroll() {
      tone(460, 0.07, "sine", 0.05, 620, 0);
    },
    split() {
      tone(220, 0.09, "sawtooth", 0.035, 140);
    },
    corrupt() {
      tone(190, 0.14, "sawtooth", 0.05, 95);
    },
    gameOver() {
      tone(260, 0.15, "sawtooth", 0.08, 180, 0);
      tone(175, 0.22, "sawtooth", 0.08, 110, 0.14);
      tone(110, 0.3, "sawtooth", 0.07, 65, 0.3);
    },
    click() {
      tone(480, 0.05, "triangle", 0.04, 540);
    }
  };

  NS.Audio = Audio;
})(window);
