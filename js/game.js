(function (global) {
  "use strict";

  const NS = global.RuleStacker;
  const { RNG, THEMES, MODES, RULE_POOL, SYNERGIES, ACHIEVEMENTS, RANKS, Audio, Renderer } = NS;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = 660;
  const H = 540;

  function setupDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupDPR();
  window.addEventListener("resize", setupDPR);

  // DOM References
  const modePill = document.getElementById("modePill");
  const modeSubtitle = document.getElementById("modeSubtitle");
  const scoreVal = document.getElementById("scoreVal");
  const multBadge = document.getElementById("multBadge");
  const bestVal = document.getElementById("bestVal");
  const timeVal = document.getElementById("timeVal");
  const chaosVal = document.getElementById("chaosVal");
  const nextCardVal = document.getElementById("nextCardVal");
  const nextCardFill = document.getElementById("nextCardFill");
  const overdriveVal = document.getElementById("overdriveVal");
  const overdriveFill = document.getElementById("overdriveFill");
  const comboVal = document.getElementById("comboVal");
  const dashVal = document.getElementById("dashVal");
  const ruleCount = document.getElementById("ruleCount");
  const synergyCount = document.getElementById("synergyCount");
  const synergyBadges = document.getElementById("synergyBadges");
  const ruleBadges = document.getElementById("ruleBadges");
  const toastBanner = document.getElementById("toastBanner");
  const bossBanner = document.getElementById("bossBanner");
  const achToast = document.getElementById("achToast");

  const startOverlay = document.getElementById("startOverlay");
  const modeSelector = document.getElementById("modeSelector");
  const themeSelector = document.getElementById("themeSelector");
  const btnStartGame = document.getElementById("btnStartGame");

  const pauseOverlay = document.getElementById("pauseOverlay");
  const btnResume = document.getElementById("btnResume");
  const btnPauseRestart = document.getElementById("btnPauseRestart");
  const btnBackMenu = document.getElementById("btnBackMenu");

  const cardOverlay = document.getElementById("cardOverlay");
  const cardChoices = document.getElementById("cardChoices");
  const btnReroll = document.getElementById("btnReroll");
  const btnPurgeRule = document.getElementById("btnPurgeRule");
  const rerollCountEl = document.getElementById("rerollCount");

  const overOverlay = document.getElementById("overOverlay");
  const overRank = document.getElementById("overRank");
  const newRecordTag = document.getElementById("newRecordTag");
  const overSummary = document.getElementById("overSummary");
  const overStats = document.getElementById("overStats");
  const overRules = document.getElementById("overRules");
  const btnOverRestart = document.getElementById("btnOverRestart");
  const btnShare = document.getElementById("btnShare");
  const btnOverMenu = document.getElementById("btnOverMenu");

  const btnRestart = document.getElementById("btnRestart");
  const btnPause = document.getElementById("btnPause");
  const btnCodex = document.getElementById("btnCodex");
  const btnOverdrive = document.getElementById("btnOverdrive");
  const btnMute = document.getElementById("btnMute");
  const btnMusic = document.getElementById("btnMusic");

  const btnTouchDash = document.getElementById("btnTouchDash");
  const btnTouchOverdrive = document.getElementById("btnTouchOverdrive");
  const btnTouchJump = document.getElementById("btnTouchJump");

  const codexOverlay = document.getElementById("codexOverlay");
  const codexSubtitle = document.getElementById("codexSubtitle");
  const codexStats = document.getElementById("codexStats");
  const codexTabs = document.getElementById("codexTabs");
  const codexTabRules = document.getElementById("codexTabRules");
  const codexTabSynergies = document.getElementById("codexTabSynergies");
  const codexTabAchievements = document.getElementById("codexTabAchievements");
  const btnCloseCodex = document.getElementById("btnCloseCodex");

  // Storage helpers
  function safeRead(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function safeWrite(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  function loadProfile() {
    const legacyBest = Number(safeRead("rule_stacker_best", 0)) || 0;
    let data = null;
    try {
      data = JSON.parse(safeRead("rule_stacker_data_v2", "null"));
    } catch (e) {}
    const today = RNG.getTodayKey();
    const p = {
      bestByMode: { chill: 0, standard: legacyBest, chaos: 0, daily: 0 },
      dailyDate: today,
      totalGames: 0,
      maxRules: 0,
      maxCombo: 1,
      totalGrazes: 0,
      discoveredRules: [],
      discoveredSynergies: [],
      achievements: []
    };
    if (data && typeof data === "object") {
      if (data.bestByMode) {
        p.bestByMode.chill = Number(data.bestByMode.chill) || 0;
        p.bestByMode.standard = Math.max(legacyBest, Number(data.bestByMode.standard) || 0);
        p.bestByMode.chaos = Number(data.bestByMode.chaos) || 0;
        if (data.dailyDate === today) {
          p.bestByMode.daily = Number(data.bestByMode.daily) || 0;
        }
      }
      p.totalGames = Number(data.totalGames) || 0;
      p.maxRules = Number(data.maxRules) || 0;
      p.maxCombo = Number(data.maxCombo) || 1;
      p.totalGrazes = Number(data.totalGrazes) || 0;
      if (Array.isArray(data.discoveredRules)) p.discoveredRules = data.discoveredRules;
      if (Array.isArray(data.discoveredSynergies)) p.discoveredSynergies = data.discoveredSynergies;
      if (Array.isArray(data.achievements)) p.achievements = data.achievements;
    }
    return p;
  }

  function saveProfile() {
    profile.dailyDate = RNG.getTodayKey();
    safeWrite("rule_stacker_data_v2", JSON.stringify(profile));
    safeWrite("rule_stacker_best", profile.bestByMode.standard);
  }

  const profile = loadProfile();
  let currentModeId = safeRead("rule_stacker_mode", "standard");
  if (!MODES[currentModeId]) currentModeId = "standard";

  let currentThemeId = safeRead("rule_stacker_theme", "arcade");
  if (!THEMES[currentThemeId]) currentThemeId = "arcade";

  const initialMuted = safeRead("rule_stacker_muted", "0") === "1";
  const initialMusic = safeRead("rule_stacker_music", "1") !== "0";
  Audio.setMuted(initialMuted);
  Audio.setMusicEnabled(initialMusic);
  btnMute.textContent = initialMuted ? "音效：关" : "音效：开";
  btnMusic.textContent = initialMusic ? "音乐：开" : "音乐：关";

  // Game State
  let state = "menu"; // menu | playing | paused | choosing | over
  let keys = {};
  let activeRules = [];
  let activeSynergies = [];
  let currentChoices = [];
  let rotateSteps = 0;
  let currentAngle = 0;
  let arenaMargin = 0;
  let score = 0;
  let runStartBest = 0;
  let brokeRecord = false;
  let elapsed = 0;
  let cardTimer = 12.0;
  let draftCount = 0;
  let rerollsLeft = 1;
  let splitTimer = 4.2;
  let spawnTimer = 1.0;
  let quakeTimer = 4.0;
  let laserRuleTimer = 5.6;
  let blindCycleTimer = 3.8;
  let blindAlpha = 0;
  let orbsCollected = 0;
  let runGrazes = 0;
  let combo = 0;
  let maxCombo = 1;
  let comboTimer = 0;
  let overdrive = 0;
  let nextBossTime = 30;
  let bossWave = null;
  let bossWavesSurvived = 0;
  let hitStop = 0;

  let toastTimer = 0;
  let achQueue = [];
  let achTimer = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let ambientTime = 0;

  let player = {
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    size: 22,
    jumps: 2,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    shieldTimer: 0,
    faceX: 1,
    faceY: 0
  };

  let orbs = [];
  let hazards = [];
  let warnings = [];
  let lasers = [];
  let trails = [];
  let particles = [];
  let floatTexts = [];
  let shockwaves = [];

  function getMode() {
    return MODES[currentModeId] || MODES.standard;
  }

  function getTheme() {
    return THEMES[currentThemeId] || THEMES.arcade;
  }

  function hasRule(id) {
    return activeRules.some((r) => r.id === id);
  }

  function countRule(id) {
    return activeRules.filter((r) => r.id === id).length;
  }

  function recalcPlayerSize() {
    let sz = 22;
    if (hasRule("giant")) sz = Math.round(sz * 1.45);
    if (hasRule("mini_player")) sz = Math.round(sz * 0.68);
    player.size = sz;
  }

  function getScoreMultiplier() {
    const mode = getMode();
    let bonus = 0;
    for (const r of activeRules) bonus += r.scoreBonus || 0;
    for (const s of activeSynergies) bonus += s.bonus || 0;
    return mode.scoreMul * (1 + bonus);
  }

  function getChaosIndex() {
    let total = 0;
    for (const r of activeRules) total += r.chaos || 18;
    total += activeSynergies.length * 15;
    return Math.min(999, total);
  }

  function addShake(mag, dur) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  function showToast(text, isSynergy) {
    toastBanner.textContent = text;
    toastBanner.classList.toggle("synergy", Boolean(isSynergy));
    toastBanner.classList.remove("hidden");
    toastTimer = isSynergy ? 2.8 : 1.9;
  }

  function unlockAchievement(id) {
    if (profile.achievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    profile.achievements.push(id);
    saveProfile();
    achQueue.push(def);
    if (achTimer <= 0) showNextAchievement();
  }

  function showNextAchievement() {
    if (achQueue.length === 0) {
      achToast.classList.add("hidden");
      return;
    }
    const def = achQueue.shift();
    achToast.textContent = `${def.icon} 成就解锁：${def.name}`;
    achToast.classList.remove("hidden");
    achTimer = 2.6;
    Audio.achievement();
  }

  function spawnParticles(x, y, color, count, speedMin, speedMax, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.32 + Math.random() * 0.28,
        maxLife: 0.6,
        color,
        size: (size || 4) * (0.7 + Math.random() * 0.7)
      });
    }
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({
      x,
      y,
      text,
      color: color || "#ffffff",
      life: 0.9,
      maxLife: 0.9
    });
  }

  function addOverdrive(amount) {
    const prev = overdrive;
    overdrive = Math.min(100, overdrive + amount);
    if (prev < 100 && overdrive >= 100) {
      showToast("⚡ 超载能量已满！按 E 清屏或抽卡时净化规则", false);
    }
  }

  function spawnOrb(forceNormal, forceGolden) {
    const pad = arenaMargin + 38;
    const minX = pad;
    const maxX = W - pad;
    const minY = pad;
    const maxY = H - pad;
    let x = W / 2;
    let y = H / 2;
    for (let tries = 0; tries < 10; tries++) {
      x = minX + RNG.next() * Math.max(40, maxX - minX);
      y = minY + RNG.next() * Math.max(40, maxY - minY);
      if (Math.hypot(x - player.x, y - player.y) > 75) break;
    }
    const hasGolden = orbs.some((o) => o.golden);
    const isGolden =
      Boolean(forceGolden) ||
      (!forceNormal && !hasGolden && orbsCollected > 0 && (orbsCollected % 6 === 5 || RNG.next() < 0.12));
    orbs.push({
      x,
      y,
      r: isGolden ? 12 : 10,
      golden: isGolden,
      life: 6.0,
      maxLife: 6.0,
      pulse: RNG.next() * Math.PI * 2
    });
  }

  function queueHazard() {
    const mode = getMode();
    const m = arenaMargin;
    const edge = Math.floor(RNG.next() * 4);
    let x, y, warnX, warnY;
    for (let tries = 0; tries < 6; tries++) {
      if (edge === 0) {
        x = m + 20 + RNG.next() * (W - 2 * m - 40);
        y = m - 14;
        warnX = x;
        warnY = m + 12;
      } else if (edge === 1) {
        x = W - m + 14;
        y = m + 20 + RNG.next() * (H - 2 * m - 40);
        warnX = W - m - 12;
        warnY = y;
      } else if (edge === 2) {
        x = m + 20 + RNG.next() * (W - 2 * m - 40);
        y = H - m + 14;
        warnX = x;
        warnY = H - m - 12;
      } else {
        x = m - 14;
        y = m + 20 + RNG.next() * (H - 2 * m - 40);
        warnX = m + 12;
        warnY = y;
      }
      if (Math.hypot(warnX - player.x, warnY - player.y) > 105) break;
    }

    const ang = Math.atan2(player.y - y, player.x - x) + (RNG.next() - 0.5) * 0.42;
    const spd = (115 + RNG.next() * 80 + Math.min(100, elapsed * 1.45)) * mode.hazardScale;
    const r = 10 + RNG.next() * 4.5;

    warnings.push({
      x,
      y,
      warnX,
      warnY,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r,
      timer: 0.45
    });
  }

  function spawnHazardDirect(x, y, vx, vy, r, small) {
    hazards.push({
      x,
      y,
      vx,
      vy,
      r,
      small: Boolean(small),
      bounces: hasRule("ricochet") ? 1 : 0,
      grazed: false,
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnLaser(axis, pos) {
    const ax = axis || (RNG.next() < 0.5 ? "h" : "v");
    const margin = arenaMargin + 36;
    const p =
      typeof pos === "number"
        ? pos
        : ax === "h"
        ? margin + RNG.next() * (H - 2 * margin)
        : margin + RNG.next() * (W - 2 * margin);
    lasers.push({
      axis: ax,
      pos: p,
      phase: "warn",
      timer: 1.15,
      halfWidth: 11
    });
    Audio.laserWarn();
  }

  function triggerOverdrive() {
    if (state !== "playing" || overdrive < 100) return;
    overdrive = 0;
    player.shieldTimer = Math.max(player.shieldTimer, 1.5);
    hitStop = 0.06;
    addShake(11, 0.3);
    Audio.overdrive();
    shockwaves.push({ x: player.x, y: player.y, r: 16, speed: 780, alpha: 1, color: "#ffd23f", lineWidth: 6 });

    const cleared = hazards.length + lasers.length;
    for (const h of hazards) {
      spawnParticles(h.x, h.y, "#ffd23f", 6, 40, 160, 3.5);
    }
    hazards = [];
    lasers = [];
    warnings = [];

    const bonus = Math.round((150 + cleared * 18) * getScoreMultiplier());
    score += bonus;
    addFloatText(player.x, player.y - 16, `超载清屏 +${bonus}!`, "#ffd23f");
    unlockAchievement("overdrive_use");
    updateHUD();
  }

  function triggerDash() {
    if (state !== "playing" || player.dashCooldown > 0) return;
    let dx = 0;
    let dy = 0;
    const inv = hasRule("invert") ? -1 : 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;
    if (keys["KeyW"] || keys["ArrowUp"]) dy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) dy += 1;
    dx *= inv;
    dy *= inv;
    if (dx === 0 && dy === 0) {
      dx = player.faceX || 1;
      dy = player.faceY || 0;
    }
    const len = Math.hypot(dx, dy) || 1;
    player.dashDirX = dx / len;
    player.dashDirY = dy / len;
    player.dashTimer = 0.15;
    player.dashCooldown = 2.0;
    Audio.dash();
    spawnParticles(player.x, player.y, getTheme().player, 10, 60, 170, 4);
  }

  function triggerJump() {
    if (state !== "playing" || !hasRule("gravity")) return;
    if (player.jumps > 0) {
      const isDouble = player.jumps === 1;
      player.vy = isDouble ? -425 : -455;
      player.jumps--;
      Audio.jump(isDouble);
      spawnParticles(player.x, player.y + player.size / 2, isDouble ? getTheme().orb : "#ffffff", 8, 45, 130, 3.5);
    }
  }

  function startBossWave() {
    const types = [
      { type: "spiral", label: "弹幕螺旋阵" },
      { type: "meteor", label: "红球流星雨" },
      { type: "cross_laser", label: "十字激光扫射" }
    ];
    const picked = RNG.pick(types);
    bossWave = {
      type: picked.type,
      label: picked.label,
      phase: "warn",
      timer: 2.0,
      tick: 0,
      angle: 0,
      dir: RNG.int(0, 1)
    };
    bossBanner.textContent = `⚠️ 混沌波次来袭：${picked.label}！`;
    bossBanner.classList.remove("hidden");
    Audio.bossWarn();
    addShake(6, 0.25);
  }

  function updateBossWave(dt) {
    if (!bossWave) {
      if (elapsed >= nextBossTime) {
        nextBossTime += 30;
        startBossWave();
      }
      return;
    }

    bossWave.timer -= dt;
    if (bossWave.phase === "warn") {
      if (bossWave.timer <= 0) {
        bossWave.phase = "active";
        bossWave.timer = 4.8;
        bossWave.tick = 0;
        bossBanner.textContent = `🔥 坚持住：${bossWave.label} (${bossWave.timer.toFixed(1)}s)`;
      }
      return;
    }

    bossBanner.textContent = `🔥 坚持住：${bossWave.label} (${Math.max(0, bossWave.timer).toFixed(1)}s)`;
    bossWave.tick -= dt;

    if (bossWave.type === "spiral" && bossWave.tick <= 0) {
      bossWave.tick = 0.34;
      bossWave.angle += 0.42;
      for (let k = 0; k < 4; k++) {
        const a = bossWave.angle + (k * Math.PI) / 2;
        spawnHazardDirect(W / 2, H / 2, Math.cos(a) * 165, Math.sin(a) * 165, 9, true);
      }
    } else if (bossWave.type === "meteor" && bossWave.tick <= 0) {
      bossWave.tick = 0.24;
      if (bossWave.dir === 0) {
        const y = arenaMargin + 22 + RNG.next() * (H - 2 * arenaMargin - 44);
        spawnHazardDirect(-14, y, 250, (RNG.next() - 0.5) * 35, 9.5, true);
      } else {
        const x = arenaMargin + 22 + RNG.next() * (W - 2 * arenaMargin - 44);
        spawnHazardDirect(x, -14, (RNG.next() - 0.5) * 35, 235, 9.5, true);
      }
    } else if (bossWave.type === "cross_laser" && bossWave.tick <= 0) {
      bossWave.tick = 1.65;
      spawnLaser("h");
      spawnLaser("v");
    }

    if (bossWave.timer <= 0) {
      bossWave = null;
      bossWavesSurvived += 1;
      bossBanner.classList.add("hidden");
      const waveBonus = Math.round(250 * getScoreMultiplier());
      score += waveBonus;
      spawnOrb(false, true);
      showToast(`🛡️ 混沌波次生还！+${waveBonus} 并掉落金星`, false);
      unlockAchievement("boss_survive");
    }
  }

  function updateModeUI() {
    const mode = getMode();
    modePill.textContent = mode.seeded ? `每日 ${RNG.getTodayKey().slice(5)}` : mode.name;
    modeSubtitle.textContent = mode.desc;
    bestVal.textContent = Math.floor(profile.bestByMode[currentModeId] || 0);
  }

  function renderModeSelector() {
    modeSelector.innerHTML = "";
    Object.values(MODES).forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mode-card" + (m.id === currentModeId ? " active" : "");
      const best = Math.floor(profile.bestByMode[m.id] || 0);
      const title = m.seeded ? `${m.name} (${RNG.getTodayKey().slice(5)})` : m.name;
      btn.innerHTML = `
        <div class="mode-card-head">
          <h4>${title}</h4>
          <span class="best-tag">最高 ${best}</span>
        </div>
        <p>${m.desc}</p>
      `;
      btn.addEventListener("click", () => {
        Audio.click();
        currentModeId = m.id;
        safeWrite("rule_stacker_mode", currentModeId);
        renderModeSelector();
        updateModeUI();
      });
      modeSelector.appendChild(btn);
    });
  }

  function renderThemeSelector() {
    themeSelector.innerHTML = "";
    Object.values(THEMES).forEach((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-chip" + (t.id === currentThemeId ? " active" : "");
      btn.textContent = t.name;
      btn.addEventListener("click", () => {
        Audio.click();
        currentThemeId = t.id;
        safeWrite("rule_stacker_theme", currentThemeId);
        renderThemeSelector();
      });
      themeSelector.appendChild(btn);
    });
  }

  function startNewGame() {
    const mode = getMode();
    if (mode.seeded) {
      RNG.setSeed("rule-stacker-" + RNG.getTodayKey());
    } else {
      RNG.setSeed("");
    }

    state = "playing";
    activeRules = [];
    activeSynergies = [];
    currentChoices = [];
    rotateSteps = 0;
    currentAngle = 0;
    arenaMargin = 0;
    score = 0;
    runStartBest = profile.bestByMode[currentModeId] || 0;
    brokeRecord = false;
    elapsed = 0;
    cardTimer = mode.interval;
    draftCount = 0;
    rerollsLeft = 1;
    splitTimer = 4.2;
    spawnTimer = 0.8;
    quakeTimer = 4.0;
    laserRuleTimer = 5.4;
    blindCycleTimer = 3.8;
    blindAlpha = 0;
    orbsCollected = 0;
    runGrazes = 0;
    combo = 0;
    maxCombo = 1;
    comboTimer = 0;
    overdrive = 0;
    nextBossTime = 30;
    bossWave = null;
    bossWavesSurvived = 0;
    hitStop = 0;
    shakeTime = 0;
    shakeMag = 0;

    player = {
      x: W / 2,
      y: H / 2,
      vx: 0,
      vy: 0,
      size: 22,
      jumps: 2,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      shieldTimer: 0.7,
      faceX: 1,
      faceY: 0
    };

    orbs = [];
    hazards = [];
    warnings = [];
    lasers = [];
    trails = [];
    particles = [];
    floatTexts = [];
    shockwaves = [];

    for (let i = 0; i < 3; i++) spawnOrb(true);
    for (let i = 0; i < 3; i++) queueHazard();

    startOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    cardOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    bossBanner.classList.add("hidden");
    btnTouchJump.classList.add("hidden");
    btnPause.textContent = "暂停";

    Audio.setBgmChaos(0);
    Audio.setBgmDucked(false);
    Audio.startBgm();

    updateModeUI();
    renderBadges();
    updateHUD();

    if (mode.startDraft) {
      openRuleDraft();
    }
  }

  function openMenu() {
    state = "menu";
    Audio.pauseBgmLoop();
    startOverlay.classList.remove("hidden");
    pauseOverlay.classList.add("hidden");
    cardOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    bossBanner.classList.add("hidden");
    renderModeSelector();
    renderThemeSelector();
    updateModeUI();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      Audio.setBgmDucked(true);
      pauseOverlay.classList.remove("hidden");
      btnPause.textContent = "继续";
      Audio.click();
    } else if (state === "paused") {
      state = "playing";
      Audio.setBgmDucked(false);
      pauseOverlay.classList.add("hidden");
      btnPause.textContent = "暂停";
      Audio.click();
    }
  }

  function renderBadges() {
    const mode = getMode();
    ruleCount.textContent = activeRules.length;
    if (activeRules.length === 0) {
      ruleBadges.innerHTML = `<span class="empty">暂无，先热身 ${mode.interval} 秒…</span>`;
    } else {
      ruleBadges.innerHTML = "";
      activeRules.forEach((r) => {
        const el = document.createElement("span");
        el.className = "badge " + (r.rarity || "common");
        el.textContent = r.name;
        el.title = r.desc;
        ruleBadges.appendChild(el);
      });
    }

    if (activeSynergies.length > 0) {
      synergyCount.textContent = `羁绊 ${activeSynergies.length}`;
      synergyCount.classList.remove("hidden");
      synergyBadges.classList.remove("hidden");
      synergyBadges.innerHTML = "";
      activeSynergies.forEach((s) => {
        const el = document.createElement("span");
        el.className = "synergy-badge";
        el.textContent = `✦ ${s.name}`;
        el.title = s.desc;
        synergyBadges.appendChild(el);
      });
    } else {
      synergyCount.classList.add("hidden");
      synergyBadges.classList.add("hidden");
    }
  }

  function syncActiveSynergies() {
    let newlyUnlocked = null;
    activeSynergies = activeSynergies.filter((s) => s.requires.every((reqId) => hasRule(reqId)));
    for (const syn of SYNERGIES) {
      if (activeSynergies.some((s) => s.id === syn.id)) continue;
      if (syn.requires.every((reqId) => hasRule(reqId))) {
        activeSynergies.push(syn);
        if (!profile.discoveredSynergies.includes(syn.id)) {
          profile.discoveredSynergies.push(syn.id);
          saveProfile();
        }
        newlyUnlocked = syn;
      }
    }
    if (profile.discoveredSynergies.length >= 3) unlockAchievement("synergy_3");
    return newlyUnlocked;
  }

  function pickRule(rule) {
    if (state !== "choosing" || !rule) return;
    activeRules.push(rule);
    if (!profile.discoveredRules.includes(rule.id)) {
      profile.discoveredRules.push(rule.id);
    }
    if (activeRules.length > profile.maxRules) {
      profile.maxRules = activeRules.length;
    }
    saveProfile();

    if (profile.discoveredRules.length >= 15) unlockAchievement("codex_15");
    if (activeRules.length >= 8) unlockAchievement("rules_8");

    if (rule.id === "rotate") rotateSteps += 1;
    if (rule.id === "gravity") btnTouchJump.classList.remove("hidden");
    if (rule.id === "double_orb") {
      while (orbs.length < 5) spawnOrb(true);
    }
    recalcPlayerSize();

    player.shieldTimer = 1.25;
    addShake(6, 0.2);

    const newSyn = syncActiveSynergies();
    Audio.setBgmChaos(getChaosIndex());
    Audio.setBgmDucked(false);

    if (newSyn) {
      Audio.synergy();
      showToast(`✦ 触发隐藏羁绊：${newSyn.name} (+${Math.round(newSyn.bonus * 100)}%)`, true);
    } else {
      Audio.rulePick();
      showToast(`已叠加：${rule.name}`, false);
    }

    cardOverlay.classList.add("hidden");
    cardTimer = getMode().interval;
    currentChoices = [];
    state = "playing";
    renderBadges();
    updateHUD();
  }

  function purgeLatestRule() {
    if (state !== "choosing" || overdrive < 100 || activeRules.length === 0) return;
    overdrive = 0;
    const removed = activeRules.pop();
    if (removed.id === "rotate") rotateSteps = Math.max(0, rotateSteps - 1);
    if (!hasRule("gravity")) btnTouchJump.classList.add("hidden");
    recalcPlayerSize();
    syncActiveSynergies();
    Audio.setBgmChaos(getChaosIndex());
    Audio.purge();
    unlockAchievement("rule_purge");
    showToast(`✨ 已耗尽超载能量，净化「${removed.name}」！`, true);
    renderBadges();
    btnPurgeRule.classList.add("hidden");
    updateHUD();
  }

  function getRarityLabel(rarity) {
    if (rarity === "cursed") return "灾难";
    if (rarity === "wild") return "离谱";
    return "常规";
  }

  function buildDraftChoices() {
    let pool = RULE_POOL.filter((r) => {
      if (r.stackable) {
        return countRule(r.id) < (r.maxStacks || 4);
      }
      return !hasRule(r.id);
    });
    if (pool.length < 3) {
      const extra = RNG.shuffle(RULE_POOL.filter((r) => !pool.includes(r)));
      pool = pool.concat(extra.slice(0, 3 - pool.length));
    }
    currentChoices = RNG.shuffle(pool).slice(0, 3);

    cardChoices.innerHTML = "";
    currentChoices.forEach((rule, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "rule-card " + (rule.rarity || "common");
      const bonusPct = Math.round((rule.scoreBonus || 0) * 100);
      card.innerHTML = `
        <div class="rule-card-top">
          <span class="tag">${idx + 1} · ${rule.tag}</span>
          <span class="rarity-tag ${rule.rarity}">${getRarityLabel(rule.rarity)}</span>
        </div>
        <h4>${rule.name}</h4>
        <p>${rule.desc}</p>
        <div class="bonus-line">荒诞 +${rule.chaos}% · 得分 +${bonusPct}%</div>
      `;
      card.addEventListener("click", () => pickRule(rule));
      cardChoices.appendChild(card);
    });

    rerollCountEl.textContent = rerollsLeft;
    btnReroll.disabled = rerollsLeft <= 0;

    if (overdrive >= 100 && activeRules.length > 0) {
      const latest = activeRules[activeRules.length - 1];
      btnPurgeRule.textContent = `耗尽超载·净化「${latest.name}」`;
      btnPurgeRule.classList.remove("hidden");
    } else {
      btnPurgeRule.classList.add("hidden");
    }
  }

  function openRuleDraft() {
    state = "choosing";
    draftCount += 1;
    if (draftCount > 1 && draftCount % 3 === 1) {
      rerollsLeft += 1;
    }
    Audio.setBgmDucked(true);
    Audio.draftOpen();
    buildDraftChoices();
    cardOverlay.classList.remove("hidden");
  }

  function rerollDraft() {
    if (state !== "choosing" || rerollsLeft <= 0) return;
    rerollsLeft -= 1;
    Audio.reroll();
    buildDraftChoices();
  }

  function getRank(ruleNum) {
    let chosen = RANKS[0];
    for (const r of RANKS) {
      if (ruleNum >= r.minRules) chosen = r;
    }
    return chosen;
  }

  function triggerGameOver() {
    state = "over";
    hitStop = 0.08;
    Audio.pauseBgmLoop();
    Audio.gameOver();
    addShake(12, 0.35);
    bossBanner.classList.add("hidden");
    spawnParticles(player.x, player.y, getTheme().player, 28, 80, 260, 5.5);
    spawnParticles(player.x, player.y, getTheme().hazard, 18, 60, 210, 4.5);

    profile.totalGames += 1;
    profile.totalGrazes += runGrazes;
    if (maxCombo > profile.maxCombo) profile.maxCombo = maxCombo;
    const finalScore = Math.floor(score);
    if (finalScore > runStartBest) {
      profile.bestByMode[currentModeId] = finalScore;
      brokeRecord = true;
    }
    saveProfile();

    unlockAchievement("first_run");
    if (currentModeId === "daily") unlockAchievement("daily_play");
    if (currentModeId === "chaos" && finalScore >= 1500) unlockAchievement("chaos_1500");

    const rank = getRank(activeRules.length);
    overRank.textContent = `${rank.emoji} ${rank.title}`;
    newRecordTag.classList.toggle("hidden", !brokeRecord || finalScore < 10);
    const modeLabel = getMode().seeded ? `每日挑战 ${RNG.getTodayKey()}` : getMode().name;
    overSummary.textContent = `在【${modeLabel}】中顶住了 ${activeRules.length} 条离谱规则与 ${bossWavesSurvived} 次混沌波次！`;

    overStats.innerHTML = `
      <div class="over-stat"><span>最终得分</span><strong>${finalScore}</strong></div>
      <div class="over-stat"><span>生存时间</span><strong>${elapsed.toFixed(1)}s</strong></div>
      <div class="over-stat"><span>叠加 / 擦弹</span><strong>${activeRules.length} / ${runGrazes}</strong></div>
      <div class="over-stat"><span>最高连击</span><strong>×${maxCombo}</strong></div>
    `;

    overRules.innerHTML = "";
    activeSynergies.forEach((s) => {
      const el = document.createElement("span");
      el.className = "synergy-badge";
      el.textContent = `✦ ${s.name}`;
      overRules.appendChild(el);
    });
    activeRules.forEach((r) => {
      const el = document.createElement("span");
      el.className = "badge " + (r.rarity || "common");
      el.textContent = r.name;
      overRules.appendChild(el);
    });

    btnShare.textContent = "复制战绩";
    overOverlay.classList.remove("hidden");
    updateHUD();
  }

  function updateHUD() {
    const mode = getMode();
    scoreVal.textContent = Math.floor(score);
    multBadge.textContent = `×${getScoreMultiplier().toFixed(2).replace(/\.00$/, ".0")}`;
    bestVal.textContent = Math.floor(Math.max(profile.bestByMode[currentModeId] || 0, score));
    timeVal.textContent = elapsed.toFixed(1) + "s";
    chaosVal.textContent = getChaosIndex() + "%";
    nextCardVal.textContent = Math.max(0, cardTimer).toFixed(1) + "s";

    const pct = Math.max(0, Math.min(100, ((mode.interval - cardTimer) / mode.interval) * 100));
    nextCardFill.style.width = pct.toFixed(1) + "%";
    nextCardFill.classList.toggle("urgent", cardTimer <= 2.5 && state === "playing");

    const od = Math.floor(overdrive);
    overdriveVal.textContent = od >= 100 ? "就绪!" : od + "%";
    overdriveFill.style.width = od + "%";
    overdriveFill.classList.toggle("ready", od >= 100);
    btnOverdrive.disabled = od < 100 || state !== "playing";
    btnTouchOverdrive.disabled = od < 100 || state !== "playing";

    const displayCombo = Math.max(1, combo);
    comboVal.textContent = `×${displayCombo}`;
    comboVal.classList.toggle("hot", displayCombo >= 3);

    if (player.dashCooldown <= 0) {
      dashVal.textContent = "就绪";
      dashVal.classList.add("ready");
      btnTouchDash.disabled = false;
    } else {
      dashVal.textContent = player.dashCooldown.toFixed(1) + "s";
      dashVal.classList.remove("ready");
      btnTouchDash.disabled = true;
    }
  }

  function updateParticlesAndFx(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastBanner.classList.add("hidden");
    }
    if (achTimer > 0) {
      achTimer -= dt;
      if (achTimer <= 0) showNextAchievement();
    }
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y -= 36 * dt;
      f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.r += s.speed * dt;
      s.alpha -= dt * 2.2;
      if (s.alpha <= 0) shockwaves.splice(i, 1);
    }
    for (let i = trails.length - 1; i >= 0; i--) {
      trails[i].a -= dt * 2.2;
      if (trails[i].a <= 0) trails.splice(i, 1);
    }
  }

  function update(dt) {
    ambientTime += dt;
    const targetAngle = (rotateSteps * Math.PI) / 2;
    currentAngle += (targetAngle - currentAngle) * Math.min(1, dt * 9);

    const targetMargin = hasRule("shrink_arena") ? 54 : 0;
    arenaMargin += (targetMargin - arenaMargin) * Math.min(1, dt * 4.5);

    updateParticlesAndFx(dt);

    if (hitStop > 0) {
      hitStop = Math.max(0, hitStop - dt);
      return;
    }

    if (state !== "playing") return;

    elapsed += dt;
    if (elapsed >= 90) unlockAchievement("survive_90");

    cardTimer -= dt;
    if (cardTimer <= 0) {
      openRuleDraft();
      return;
    }

    updateBossWave(dt);

    if (player.shieldTimer > 0) player.shieldTimer = Math.max(0, player.shieldTimer - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    if (hasRule("earthquake")) {
      quakeTimer -= dt;
      if (quakeTimer <= 0) {
        addShake(5.5, 0.35);
        quakeTimer = 3.5 + RNG.next() * 2.0;
      }
    }

    if (hasRule("pulse_blind")) {
      blindCycleTimer -= dt;
      if (blindCycleTimer <= 0) {
        blindCycleTimer = 3.8;
      }
      const inDark = blindCycleTimer < 0.65;
      const targetBlind = inDark ? 0.88 : 0;
      blindAlpha += (targetBlind - blindAlpha) * Math.min(1, dt * 14);
    } else {
      blindAlpha = 0;
    }

    if (hasRule("laser_sweep")) {
      laserRuleTimer -= dt;
      if (laserRuleTimer <= 0) {
        spawnLaser();
        laserRuleTimer = 5.6;
      }
    }

    const turboMul = hasRule("turbo") ? 1.35 : 1.0;
    const miniMul = hasRule("mini_player") ? 0.85 : 1.0;
    const inv = hasRule("invert") ? -1 : 1;
    let ix = 0;
    let iy = 0;
    if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
    if (keys["KeyW"] || keys["ArrowUp"]) iy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) iy += 1;
    ix *= inv;
    iy *= inv;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      player.faceX = ix / len;
      player.faceY = iy / len;
    }

    const baseSpd = 270 * turboMul * miniMul;
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      const dashSpd = baseSpd * 2.9;
      player.vx = player.dashDirX * dashSpd;
      player.vy = player.dashDirY * dashSpd;
      trails.push({ x: player.x, y: player.y, a: 0.75, color: getTheme().orb, size: player.size });
    } else if (hasRule("gravity")) {
      const accel = hasRule("ice") ? 4.2 : 16;
      player.vx += (ix * baseSpd - player.vx) * Math.min(1, accel * dt);
      player.vy = Math.min(700, player.vy + 940 * dt);
    } else {
      if (ix !== 0 && iy !== 0) {
        ix *= Math.SQRT1_2;
        iy *= Math.SQRT1_2;
      }
      const accel = hasRule("ice") ? 3.0 : 18;
      player.vx += (ix * baseSpd - player.vx) * Math.min(1, accel * dt);
      player.vy += (iy * baseSpd - player.vy) * Math.min(1, accel * dt);
    }

    // Blackhole gravity pull on player
    if (hasRule("blackhole") && player.dashTimer <= 0) {
      const dx = W / 2 - player.x;
      const dy = H / 2 - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        const pull = Math.min(340, 26000 / (dist + 45));
        player.vx += (dx / dist) * pull * dt;
        player.vy += (dy / dist) * pull * dt;
      }
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const half = player.size / 2;
    const minX = arenaMargin + half;
    const maxX = W - arenaMargin - half;
    const minY = arenaMargin + half;
    const maxY = H - arenaMargin - half;

    if (hasRule("portal")) {
      if (player.x < arenaMargin - half) player.x = W - arenaMargin + half;
      if (player.x > W - arenaMargin + half) player.x = arenaMargin - half;
      if (player.y < arenaMargin - half) player.y = H - arenaMargin + half;
      if (player.y > H - arenaMargin + half) {
        player.y = arenaMargin - half;
        if (hasRule("gravity")) player.jumps = 2;
      }
    } else if (hasRule("bouncy_player")) {
      let hitWall = false;
      if (player.x < minX) { player.x = minX; player.vx = Math.max(290, Math.abs(player.vx) * 1.15); hitWall = true; }
      if (player.x > maxX) { player.x = maxX; player.vx = -Math.max(290, Math.abs(player.vx) * 1.15); hitWall = true; }
      if (player.y < minY) { player.y = minY; player.vy = Math.max(290, Math.abs(player.vy) * 1.15); hitWall = true; }
      if (player.y > maxY) {
        player.y = maxY;
        player.vy = -Math.max(290, Math.abs(player.vy) * 1.1);
        player.jumps = 2;
        hitWall = true;
      }
      if (hitWall) {
        spawnParticles(player.x, player.y, "#ffd23f", 6, 40, 120, 3);
      }
    } else {
      if (player.x < minX) { player.x = minX; player.vx = 0; }
      if (player.x > maxX) { player.x = maxX; player.vx = 0; }
      if (player.y < minY) { player.y = minY; player.vy = 0; }
      if (player.y > maxY) {
        player.y = maxY;
        player.vy = 0;
        player.jumps = 2;
      }
    }

    if (hasRule("ghost") && Math.random() < 0.7) {
      trails.push({ x: player.x, y: player.y, a: 0.52, color: getTheme().player, size: player.size });
      if (trails.length > 20) trails.shift();
    }

    // Orbs update
    const targetOrbs = hasRule("double_orb") ? 5 : 3;
    while (orbs.length < targetOrbs) spawnOrb();

    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.pulse += dt * 4.5;

      if (hasRule("flee")) {
        const dx = o.x - player.x;
        const dy = o.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < 155 && d > 1) {
          const pad = arenaMargin + 22;
          o.x = Math.max(pad, Math.min(W - pad, o.x + (dx / d) * 128 * dt));
          o.y = Math.max(pad, Math.min(H - pad, o.y + (dy / d) * 128 * dt));
        }
      }

      if (hasRule("greed") && !o.golden) {
        o.life -= dt;
        if (o.life <= 0) {
          const ang = Math.atan2(player.y - o.y, player.x - o.x);
          spawnHazardDirect(o.x, o.y, Math.cos(ang) * 165, Math.sin(ang) * 165, 11, false);
          spawnParticles(o.x, o.y, getTheme().hazard, 12, 40, 140, 4);
          addFloatText(o.x, o.y - 10, "黑化!", "#ff595e");
          Audio.corrupt();
          orbs.splice(i, 1);
          continue;
        }
      }

      if (Math.hypot(o.x - player.x, o.y - player.y) < half + o.r + 2) {
        orbsCollected += 1;
        combo = comboTimer > 0 ? combo + 1 : 1;
        if (combo > maxCombo) maxCombo = combo;
        if (combo >= 10) unlockAchievement("combo_10");

        const baseWindow = hasRule("overclock") ? 2.2 : 3.6;
        comboTimer = o.golden ? baseWindow + 1.1 : baseWindow;

        let pts = o.golden ? 30 : 10;
        if (hasRule("giant")) pts *= 2;
        if (hasRule("greed")) pts *= 2;
        const maxComboMul = hasRule("overclock") ? 4.0 : 2.0;
        const comboMul = 1 + Math.min(maxComboMul, (combo - 1) * 0.25);
        const finalPts = Math.round(pts * comboMul * getScoreMultiplier());
        score += finalPts;

        if (o.golden) {
          addOverdrive(20);
          hitStop = 0.045;
          Audio.goldenPickup();
          addShake(7, 0.22);
          shockwaves.push({ x: o.x, y: o.y, r: 12, speed: 480, alpha: 0.95, color: "#ffd23f" });
          spawnParticles(o.x, o.y, "#ffd23f", 20, 70, 220, 5);
          let cleared = 0;
          for (let j = hazards.length - 1; j >= 0; j--) {
            const h = hazards[j];
            if (Math.hypot(h.x - o.x, h.y - o.y) < 195) {
              spawnParticles(h.x, h.y, getTheme().hazard, 8, 50, 150, 3.5);
              hazards.splice(j, 1);
              cleared++;
            }
          }
          if (cleared >= 4) unlockAchievement("gold_clear_4");
          const msg = cleared > 0 ? `+${finalPts} 震波清弹×${cleared}!` : `+${finalPts} 金星!`;
          addFloatText(o.x, o.y - 10, msg, "#ffd23f");
        } else {
          addOverdrive(9);
          Audio.pickup(combo);
          spawnParticles(o.x, o.y, getTheme().orb, 10, 45, 145, 3.5);
          const tag = combo >= 2 ? `+${finalPts} (${combo}连击)` : `+${finalPts}`;
          addFloatText(o.x, o.y - 8, tag, combo >= 3 ? "#ffd23f" : "#64dfdf");
        }

        orbs.splice(i, 1);
      }
    }

    // Warnings -> Spawn hazards
    for (let i = warnings.length - 1; i >= 0; i--) {
      const w = warnings[i];
      w.timer -= dt;
      if (w.timer <= 0) {
        spawnHazardDirect(w.x, w.y, w.vx, w.vy, w.r, false);
        warnings.splice(i, 1);
      }
    }

    const pulseMul = hasRule("timepulse") ? 0.52 + 0.88 * Math.abs(Math.sin(elapsed * 2.4)) : 1.0;
    spawnTimer -= dt;
    const maxHazards = Math.min(24, 14 + Math.floor(elapsed / 16));
    if (spawnTimer <= 0 && hazards.length + warnings.length < maxHazards) {
      queueHazard();
      const doubleOrbSpeed = hasRule("double_orb") ? 0.8 : 1.0;
      spawnTimer = Math.max(0.6, ((1.85 - elapsed * 0.014) / getMode().hazardScale) * doubleOrbSpeed);
    }

    if (hasRule("split")) {
      splitTimer -= dt;
      if (splitTimer <= 0 && hazards.length > 0 && hazards.length < 26) {
        const candidates = hazards.filter((h) => !h.small && h.x > 40 && h.x < W - 40 && h.y > 40 && h.y < H - 40);
        if (candidates.length > 0) {
          const src = RNG.pick(candidates);
          for (let k = -1; k <= 1; k += 2) {
            const ang = Math.atan2(src.vy, src.vx) + k * 0.62;
            spawnHazardDirect(src.x, src.y, Math.cos(ang) * 155, Math.sin(ang) * 155, 7, true);
          }
          spawnParticles(src.x, src.y, getTheme().hazard, 8, 40, 120, 3);
          Audio.split();
        }
        splitTimer = 3.5;
      }
    }

    const invulnerable = player.shieldTimer > 0 || player.dashTimer > 0;

    // Lasers update
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.timer -= dt;
      if (l.phase === "warn") {
        if (l.timer <= 0) {
          l.phase = "fire";
          l.timer = 0.26;
          addShake(6, 0.16);
          Audio.laserFire();
        }
      } else {
        const dist = l.axis === "h" ? Math.abs(player.y - l.pos) : Math.abs(player.x - l.pos);
        if (!invulnerable && dist < half + l.halfWidth - 2) {
          triggerGameOver();
          return;
        }
        if (l.timer <= 0) {
          lasers.splice(i, 1);
        }
      }
    }

    // Hazards update + Graze detection
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];

      if (hasRule("homing")) {
        const desired = Math.atan2(player.y - h.y, player.x - h.x);
        const cur = Math.atan2(h.vy, h.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 0.78 * dt;
        const newAng = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
        const spd = Math.hypot(h.vx, h.vy);
        h.vx = Math.cos(newAng) * spd;
        h.vy = Math.sin(newAng) * spd;
      }

      if (hasRule("blackhole")) {
        const dx = W / 2 - h.x;
        const dy = H / 2 - h.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 18) {
          const pull = Math.min(200, 15000 / (dist + 50));
          h.vx += (dx / dist) * pull * dt;
          h.vy += (dy / dist) * pull * dt;
        }
      }

      h.x += h.vx * dt * turboMul * pulseMul;
      h.y += h.vy * dt * turboMul * pulseMul;

      if (h.bounces > 0) {
        let bounced = false;
        if (h.x < arenaMargin + h.r && h.vx < 0) { h.vx = -h.vx; h.x = arenaMargin + h.r; bounced = true; }
        else if (h.x > W - arenaMargin - h.r && h.vx > 0) { h.vx = -h.vx; h.x = W - arenaMargin - h.r; bounced = true; }
        if (h.y < arenaMargin + h.r && h.vy < 0) { h.vy = -h.vy; h.y = arenaMargin + h.r; bounced = true; }
        else if (h.y > H - arenaMargin - h.r && h.vy > 0) { h.vy = -h.vy; h.y = H - arenaMargin - h.r; bounced = true; }
        if (bounced) {
          h.bounces -= 1;
          spawnParticles(h.x, h.y, "#ff922b", 5, 30, 90, 2.5);
        }
      }

      if (h.x < -65 || h.x > W + 65 || h.y < -65 || h.y > H + 65) {
        hazards.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(h.x - player.x, h.y - player.y);
      if (!invulnerable && dist < half + h.r - 3) {
        triggerGameOver();
        return;
      }

      // Graze check
      if (!h.grazed && dist < half + h.r + 18) {
        h.grazed = true;
        runGrazes += 1;
        const grazePts = Math.round(15 * getScoreMultiplier());
        score += grazePts;
        addOverdrive(12);
        Audio.graze();
        spawnParticles((player.x + h.x) / 2, (player.y + h.y) / 2, "#ffd23f", 6, 40, 120, 2.5);
        addFloatText(player.x, player.y - half - 8, `擦弹 +${grazePts}`, "#ffd23f");
        if (runGrazes >= 5) unlockAchievement("graze_5");
        if (runGrazes >= 20) unlockAchievement("graze_20");
      }
    }

    score += dt * (1.2 + activeRules.length * 0.45) * getScoreMultiplier();
    if (score >= 2000) unlockAchievement("score_2000");
    if (score >= 8000) unlockAchievement("score_8000");

    if (score > profile.bestByMode[currentModeId]) {
      profile.bestByMode[currentModeId] = Math.floor(score);
      if (score > runStartBest && runStartBest > 0) brokeRecord = true;
    }
    updateHUD();
  }

  let last = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    Renderer.draw(ctx, W, H, {
      theme: getTheme(),
      state,
      ambientTime,
      currentAngle,
      rotateSteps,
      arenaMargin,
      shakeTime,
      shakeMag,
      hasRule,
      player,
      overdrive,
      orbs,
      hazards,
      warnings,
      lasers,
      trails,
      particles,
      floatTexts,
      shockwaves,
      bossWave,
      blindAlpha
    });
    requestAnimationFrame(loop);
  }

  // Inverse-transform touch coordinates to game world space
  function clientToWorld(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    let x = ((clientX - r.left) / r.width) * W - W / 2;
    let y = ((clientY - r.top) / r.height) * H - H / 2;
    const fitScale = Renderer.getFitScale(W, H, currentAngle);
    x /= fitScale * (hasRule("mirror") ? -1 : 1);
    y /= fitScale;
    const cos = Math.cos(-currentAngle);
    const sin = Math.sin(-currentAngle);
    const rx = x * cos - y * sin;
    const ry = x * sin + y * cos;
    return { x: rx + W / 2, y: ry + H / 2 };
  }

  // Touch drag direct steering on canvas
  let touchDragging = false;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && state === "playing") {
      touchDragging = true;
      updateTouchKeys(clientToWorld(e.clientX, e.clientY));
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!touchDragging || state !== "playing") return;
    updateTouchKeys(clientToWorld(e.clientX, e.clientY));
  });
  function updateTouchKeys(pt) {
    keys["ArrowLeft"] = pt.x < player.x - 14;
    keys["ArrowRight"] = pt.x > player.x + 14;
    keys["ArrowUp"] = pt.y < player.y - 14;
    keys["ArrowDown"] = pt.y > player.y + 14;
  }
  function stopTouch() {
    if (!touchDragging) return;
    touchDragging = false;
    keys["ArrowLeft"] = keys["ArrowRight"] = keys["ArrowUp"] = keys["ArrowDown"] = false;
  }
  window.addEventListener("pointerup", stopTouch);
  window.addEventListener("pointercancel", stopTouch);

  btnTouchDash.addEventListener("click", triggerDash);
  btnTouchOverdrive.addEventListener("click", triggerOverdrive);
  btnTouchJump.addEventListener("click", triggerJump);

  // Codex Modal with Tabs
  function switchCodexTab(tabName) {
    codexTabs.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    codexTabRules.classList.toggle("hidden", tabName !== "rules");
    codexTabSynergies.classList.toggle("hidden", tabName !== "synergies");
    codexTabAchievements.classList.toggle("hidden", tabName !== "achievements");
  }

  codexTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    Audio.click();
    switchCodexTab(btn.dataset.tab);
  });

  function openCodex() {
    Audio.click();
    if (state === "playing") togglePause();
    codexSubtitle.textContent = `规则 ${profile.discoveredRules.length}/${RULE_POOL.length} · 羁绊 ${profile.discoveredSynergies.length}/${SYNERGIES.length} · 成就 ${profile.achievements.length}/${ACHIEVEMENTS.length}`;

    const allBest = Math.max(
      profile.bestByMode.chill,
      profile.bestByMode.standard,
      profile.bestByMode.chaos,
      profile.bestByMode.daily
    );
    codexStats.innerHTML = `
      <div class="over-stat"><span>累计局数</span><strong>${profile.totalGames}</strong></div>
      <div class="over-stat"><span>全模式最高</span><strong>${Math.floor(allBest)}</strong></div>
      <div class="over-stat"><span>最多规则 / 连击</span><strong>${profile.maxRules} / ×${profile.maxCombo}</strong></div>
      <div class="over-stat"><span>累计擦弹</span><strong>${profile.totalGrazes}</strong></div>
    `;

    codexTabRules.innerHTML = "";
    RULE_POOL.forEach((r) => {
      const unlocked = profile.discoveredRules.includes(r.id);
      const card = document.createElement("div");
      card.className = "codex-item" + (unlocked ? "" : " locked");
      card.innerHTML = `
        <div class="rule-card-top">
          <span class="tag">${r.tag}</span>
          <span class="rarity-tag ${r.rarity}">${getRarityLabel(r.rarity)}</span>
        </div>
        <h4>${unlocked ? r.name : "？？？"}</h4>
        <p>${unlocked ? r.desc : "在游戏中选择该词条后解锁图鉴记录。"}</p>
      `;
      codexTabRules.appendChild(card);
    });

    codexTabSynergies.innerHTML = "";
    SYNERGIES.forEach((s) => {
      const unlocked = profile.discoveredSynergies.includes(s.id);
      const card = document.createElement("div");
      card.className = "codex-syn-card" + (unlocked ? "" : " locked");
      card.innerHTML = unlocked
        ? `<h4>✦ ${s.name}</h4><p>${s.desc}</p>`
        : `<h4>✦ ？？？</h4><p>同时叠加特定 2 条规则即可解锁</p>`;
      codexTabSynergies.appendChild(card);
    });

    codexTabAchievements.innerHTML = "";
    ACHIEVEMENTS.forEach((a) => {
      const unlocked = profile.achievements.includes(a.id);
      const card = document.createElement("div");
      card.className = "codex-ach-card" + (unlocked ? "" : " locked");
      card.innerHTML = `
        <div class="codex-ach-icon">${unlocked ? a.icon : "🔒"}</div>
        <div>
          <h4>${a.name}</h4>
          <p>${a.desc}</p>
        </div>
      `;
      codexTabAchievements.appendChild(card);
    });

    switchCodexTab("rules");
    codexOverlay.classList.remove("hidden");
  }

  function closeCodex() {
    codexOverlay.classList.add("hidden");
  }

  // Keyboard Controls
  window.addEventListener("blur", () => {
    keys = {};
    touchDragging = false;
  });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    if (!codexOverlay.classList.contains("hidden")) {
      if (e.code === "Escape") closeCodex();
      return;
    }

    if (e.code === "KeyM") {
      const next = !Audio.isMuted();
      Audio.setMuted(next);
      safeWrite("rule_stacker_muted", next ? "1" : "0");
      btnMute.textContent = next ? "音效：关" : "音效：开";
      return;
    }

    if (state === "menu") {
      if (e.code === "Enter" || e.code === "Space") startNewGame();
      return;
    }

    if (state === "choosing") {
      if (e.key === "1" && currentChoices[0]) pickRule(currentChoices[0]);
      else if (e.key === "2" && currentChoices[1]) pickRule(currentChoices[1]);
      else if (e.key === "3" && currentChoices[2]) pickRule(currentChoices[2]);
      else if (e.code === "KeyR") rerollDraft();
      return;
    }

    if (state === "over") {
      if (e.code === "Enter" || e.code === "KeyR") startNewGame();
      return;
    }

    if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
      return;
    }

    if (state !== "playing") return;

    if (!keys[e.code]) {
      if (e.code === "KeyE") {
        triggerOverdrive();
      } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        triggerDash();
      } else if (hasRule("gravity") && (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp")) {
        triggerJump();
      } else if (!hasRule("gravity") && e.code === "Space") {
        triggerDash();
      }
    }
    keys[e.code] = true;
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  // Button Bindings
  btnStartGame.addEventListener("click", startNewGame);
  btnRestart.addEventListener("click", startNewGame);
  btnOverRestart.addEventListener("click", startNewGame);
  btnPause.addEventListener("click", togglePause);
  btnResume.addEventListener("click", togglePause);
  btnPauseRestart.addEventListener("click", startNewGame);
  btnBackMenu.addEventListener("click", openMenu);
  btnOverMenu.addEventListener("click", openMenu);
  btnReroll.addEventListener("click", rerollDraft);
  btnPurgeRule.addEventListener("click", purgeLatestRule);
  btnOverdrive.addEventListener("click", triggerOverdrive);
  btnCodex.addEventListener("click", openCodex);
  btnCloseCodex.addEventListener("click", closeCodex);
  codexOverlay.addEventListener("click", (e) => {
    if (e.target === codexOverlay) closeCodex();
  });

  btnMute.addEventListener("click", () => {
    const next = !Audio.isMuted();
    Audio.setMuted(next);
    safeWrite("rule_stacker_muted", next ? "1" : "0");
    btnMute.textContent = next ? "音效：关" : "音效：开";
    if (!next) Audio.click();
  });

  btnMusic.addEventListener("click", () => {
    const next = !Audio.isMusicEnabled();
    Audio.setMusicEnabled(next);
    safeWrite("rule_stacker_music", next ? "1" : "0");
    btnMusic.textContent = next ? "音乐：开" : "音乐：关";
    Audio.click();
  });

  btnShare.addEventListener("click", () => {
    const rank = getRank(activeRules.length);
    const ruleNames = activeRules.length ? activeRules.map((r) => r.name).join(" + ") : "无";
    const synText = activeSynergies.length ? `\n隐藏羁绊：${activeSynergies.map((s) => s.name).join("、")}` : "";
    const modeLabel = getMode().seeded ? `每日挑战 ${RNG.getTodayKey()}` : getMode().name;
    const text = `【规则叠加器 · ${modeLabel}】${rank.emoji} ${rank.title}\n得分：${Math.floor(score)} | 生存：${elapsed.toFixed(1)}s | 擦弹：${runGrazes} | 最高连击：×${maxCombo}\n叠加规则(${activeRules.length})：${ruleNames}${synText}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        btnShare.textContent = "已复制！";
        Audio.click();
      }).catch(() => {
        btnShare.textContent = "复制失败";
      });
    } else {
      btnShare.textContent = "浏览器不支持复制";
    }
  });

  // Initialize into menu with ambient orbs
  for (let i = 0; i < 3; i++) spawnOrb(true);
  openMenu();
  requestAnimationFrame(loop);
})(window);
