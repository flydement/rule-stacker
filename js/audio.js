(function (global) {
  "use strict";

  const NS = (global.RuleStacker = global.RuleStacker || {});

  let audioCtx = null;
  let muted = false;
  let musicEnabled = true;

  // Dynamic procedural synthwave BGM state
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmChaos = 0;
  let bgmDucked = false;
  let bgmPlaying = false;

  const BASS_NOTES = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
  const ARP_NOTES = [220, 261.63, 329.63, 392, 440, 392, 329.63, 261.63];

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

  function bgmTick() {
    if (!bgmPlaying || !musicEnabled || muted) return;
    const ctx = ensureCtx();
    if (!ctx || ctx.state !== "running") return;

    const duck = bgmDucked ? 0.32 : 1.0;
    const bassFreq = BASS_NOTES[bgmStep % BASS_NOTES.length];
    tone(bassFreq, 0.14, "sawtooth", 0.022 * duck, bassFreq * 0.98);

    if (bgmStep % 2 === 0 || bgmChaos >= 40) {
      const arpFreq = ARP_NOTES[(bgmStep + Math.floor(bgmStep / 8)) % ARP_NOTES.length];
      tone(arpFreq, 0.09, "triangle", 0.018 * duck);
    }

    if (bgmChaos >= 80 && bgmStep % 4 === 2) {
      tone(880, 0.04, "square", 0.01 * duck, 660);
    }

    bgmStep = (bgmStep + 1) % 64;
    const bpm = Math.min(152, 118 + bgmChaos * 0.18);
    const intervalMs = Math.round((60 / bpm / 2) * 1000);
    bgmTimer = setTimeout(bgmTick, intervalMs);
  }

  const Audio = {
    setMuted(val) {
      muted = Boolean(val);
      if (muted) this.stopBgm();
      else if (bgmPlaying && musicEnabled) this.startBgm();
    },
    isMuted() {
      return muted;
    },
    setMusicEnabled(val) {
      musicEnabled = Boolean(val);
      if (!musicEnabled) this.stopBgm();
      else if (bgmPlaying && !muted) this.startBgm();
    },
    isMusicEnabled() {
      return musicEnabled;
    },
    setBgmChaos(chaosVal) {
      bgmChaos = Math.max(0, Number(chaosVal) || 0);
    },
    setBgmDucked(duck) {
      bgmDucked = Boolean(duck);
    },
    startBgm() {
      bgmPlaying = true;
      if (bgmTimer) clearTimeout(bgmTimer);
      if (!musicEnabled || muted) return;
      ensureCtx();
      bgmTick();
    },
    stopBgm() {
      if (bgmTimer) {
        clearTimeout(bgmTimer);
        bgmTimer = null;
      }
    },
    pauseBgmLoop() {
      bgmPlaying = false;
      this.stopBgm();
    },
    pickup(combo) {
      const step = Math.min(14, Math.max(0, (combo || 1) - 1));
      const base = 520 * Math.pow(1.06, step);
      tone(base, 0.09, "triangle", 0.07, base * 1.18);
    },
    goldenPickup() {
      tone(660, 0.1, "triangle", 0.08, 880, 0);
      tone(880, 0.12, "triangle", 0.08, 1175, 0.07);
      tone(1175, 0.18, "sine", 0.08, 1320, 0.14);
    },
    graze() {
      tone(1120, 0.055, "sine", 0.04, 1480);
    },
    overdrive() {
      tone(220, 0.25, "sawtooth", 0.08, 880, 0);
      tone(440, 0.28, "triangle", 0.08, 1320, 0.05);
      tone(880, 0.2, "sine", 0.06, 440, 0.14);
    },
    purge() {
      tone(587, 0.1, "triangle", 0.08, 880, 0);
      tone(880, 0.18, "sine", 0.08, 1175, 0.09);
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
    achievement() {
      tone(659, 0.08, "triangle", 0.06, null, 0);
      tone(784, 0.08, "triangle", 0.06, null, 0.07);
      tone(1046, 0.18, "triangle", 0.07, null, 0.14);
    },
    bossWarn() {
      tone(220, 0.14, "sawtooth", 0.07, 180, 0);
      tone(220, 0.14, "sawtooth", 0.07, 180, 0.18);
      tone(310, 0.22, "sawtooth", 0.08, 155, 0.36);
    },
    laserWarn() {
      tone(720, 0.08, "sine", 0.035, 960);
    },
    laserFire() {
      tone(420, 0.18, "sawtooth", 0.075, 110);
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
