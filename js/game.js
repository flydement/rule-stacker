(function (global) {
  "use strict";

  const NS = global.RuleStacker;
  const { MODES, RULE_POOL, SYNERGIES, RANKS, Audio } = NS;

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

  // DOM references
  const modePill = document.getElementById("modePill");
  const modeSubtitle = document.getElementById("modeSubtitle");
  const scoreVal = document.getElementById("scoreVal");
  const multBadge = document.getElementById("multBadge");
  const bestVal = document.getElementById("bestVal");
  const timeVal = document.getElementById("timeVal");
  const chaosVal = document.getElementById("chaosVal");
  const nextCardVal = document.getElementById("nextCardVal");
  const nextCardFill = document.getElementById("nextCardFill");
  const comboVal = document.getElementById("comboVal");
  const dashVal = document.getElementById("dashVal");
  const ruleCount = document.getElementById("ruleCount");
  const synergyCount = document.getElementById("synergyCount");
  const synergyBadges = document.getElementById("synergyBadges");
  const ruleBadges = document.getElementById("ruleBadges");
  const toastBanner = document.getElementById("toastBanner");

  const startOverlay = document.getElementById("startOverlay");
  const modeSelector = document.getElementById("modeSelector");
  const btnStartGame = document.getElementById("btnStartGame");

  const pauseOverlay = document.getElementById("pauseOverlay");
  const btnResume = document.getElementById("btnResume");
  const btnPauseRestart = document.getElementById("btnPauseRestart");
  const btnBackMenu = document.getElementById("btnBackMenu");

  const cardOverlay = document.getElementById("cardOverlay");
  const cardChoices = document.getElementById("cardChoices");
  const btnReroll = document.getElementById("btnReroll");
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
  const btnMute = document.getElementById("btnMute");

  const btnTouchDash = document.getElementById("btnTouchDash");
  const btnTouchJump = document.getElementById("btnTouchJump");

  const codexOverlay = document.getElementById("codexOverlay");
  const codexSubtitle = document.getElementById("codexSubtitle");
  const codexStats = document.getElementById("codexStats");
  const codexSynergies = document.getElementById("codexSynergies");
  const codexGrid = document.getElementById("codexGrid");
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
    const profile = {
      bestByMode: { chill: 0, standard: legacyBest, chaos: 0 },
      totalGames: 0,
      maxRules: 0,
      maxCombo: 1,
      discoveredRules: [],
      discoveredSynergies: []
    };
    if (data && typeof data === "object") {
      if (data.bestByMode) {
        profile.bestByMode.chill = Number(data.bestByMode.chill) || 0;
        profile.bestByMode.standard = Math.max(legacyBest, Number(data.bestByMode.standard) || 0);
        profile.bestByMode.chaos = Number(data.bestByMode.chaos) || 0;
      }
      profile.totalGames = Number(data.totalGames) || 0;
      profile.maxRules = Number(data.maxRules) || 0;
      profile.maxCombo = Number(data.maxCombo) || 1;
      if (Array.isArray(data.discoveredRules)) profile.discoveredRules = data.discoveredRules;
      if (Array.isArray(data.discoveredSynergies)) profile.discoveredSynergies = data.discoveredSynergies;
    }
    return profile;
  }

  function saveProfile() {
    safeWrite("rule_stacker_data_v2", JSON.stringify(profile));
    safeWrite("rule_stacker_best", profile.bestByMode.standard);
  }

  const profile = loadProfile();
  let currentModeId = safeRead("rule_stacker_mode", "standard");
  if (!MODES[currentModeId]) currentModeId = "standard";

  const initialMuted = safeRead("rule_stacker_muted", "0") === "1";
  Audio.setMuted(initialMuted);
  btnMute.textContent = initialMuted ? "音效：关" : "音效：开";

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
  let orbsCollected = 0;
  let combo = 0;
  let maxCombo = 1;
  let comboTimer = 0;
  let toastTimer = 0;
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
  let trails = [];
  let particles = [];
  let floatTexts = [];
  let shockwaves = [];

  function getMode() {
    return MODES[currentModeId] || MODES.standard;
  }

  function hasRule(id) {
    return activeRules.some((r) => r.id === id);
  }

  function countRule(id) {
    return activeRules.filter((r) => r.id === id).length;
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

  function spawnOrb(forceNormal) {
    const pad = arenaMargin + 38;
    const minX = pad;
    const maxX = W - pad;
    const minY = pad;
    const maxY = H - pad;
    let x = W / 2;
    let y = H / 2;
    for (let tries = 0; tries < 10; tries++) {
      x = minX + Math.random() * Math.max(40, maxX - minX);
      y = minY + Math.random() * Math.max(40, maxY - minY);
      if (Math.hypot(x - player.x, y - player.y) > 75) break;
    }
    const hasGolden = orbs.some((o) => o.golden);
    const isGolden = !forceNormal && !hasGolden && orbsCollected > 0 && (orbsCollected % 6 === 5 || Math.random() < 0.12);
    orbs.push({
      x,
      y,
      r: isGolden ? 12 : 10,
      golden: isGolden,
      life: 6.0,
      maxLife: 6.0,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function queueHazard() {
    const mode = getMode();
    const m = arenaMargin;
    const edge = Math.floor(Math.random() * 4);
    let x, y, warnX, warnY;
    for (let tries = 0; tries < 6; tries++) {
      if (edge === 0) {
        x = m + 20 + Math.random() * (W - 2 * m - 40);
        y = m - 14;
        warnX = x;
        warnY = m + 12;
      } else if (edge === 1) {
        x = W - m + 14;
        y = m + 20 + Math.random() * (H - 2 * m - 40);
        warnX = W - m - 12;
        warnY = y;
      } else if (edge === 2) {
        x = m + 20 + Math.random() * (W - 2 * m - 40);
        y = H - m + 14;
        warnX = x;
        warnY = H - m - 12;
      } else {
        x = m - 14;
        y = m + 20 + Math.random() * (H - 2 * m - 40);
        warnX = m + 12;
        warnY = y;
      }
      if (Math.hypot(warnX - player.x, warnY - player.y) > 105) break;
    }

    const ang = Math.atan2(player.y - y, player.x - x) + (Math.random() - 0.5) * 0.42;
    const spd = (115 + Math.random() * 80 + Math.min(100, elapsed * 1.45)) * mode.hazardScale;
    const r = 10 + Math.random() * 4.5;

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
      bounces: hasRule("ricochet") ? 1 : 0
    });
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
    player.dashTimer = 0.14;
    player.dashCooldown = 2.1;
    Audio.dash();
    spawnParticles(player.x, player.y, "#ffd23f", 10, 60, 170, 4);
  }

  function triggerJump() {
    if (state !== "playing" || !hasRule("gravity")) return;
    if (player.jumps > 0) {
      const isDouble = player.jumps === 1;
      player.vy = isDouble ? -425 : -455;
      player.jumps--;
      Audio.jump(isDouble);
      spawnParticles(player.x, player.y + player.size / 2, isDouble ? "#2ec4b6" : "#ffffff", 8, 45, 130, 3.5);
    }
  }

  function updateModeUI() {
    const mode = getMode();
    modePill.textContent = mode.name;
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
      btn.innerHTML = `<h4>${m.name}</h4><p>${m.desc}</p><p style="margin-top:4px;font-weight:800;color:#0d7a6e;">最高 ${best}</p>`;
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

  function startNewGame() {
    const mode = getMode();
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
    orbsCollected = 0;
    combo = 0;
    maxCombo = 1;
    comboTimer = 0;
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
    btnTouchJump.classList.add("hidden");
    btnPause.textContent = "暂停";
    updateModeUI();
    renderBadges();
    updateHUD();

    if (mode.startDraft) {
      openRuleDraft();
    }
  }

  function openMenu() {
    state = "menu";
    startOverlay.classList.remove("hidden");
    pauseOverlay.classList.add("hidden");
    cardOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    renderModeSelector();
    updateModeUI();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
      btnPause.textContent = "继续";
      Audio.click();
    } else if (state === "paused") {
      state = "playing";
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

  function checkNewSynergies() {
    let unlocked = null;
    for (const syn of SYNERGIES) {
      if (activeSynergies.some((s) => s.id === syn.id)) continue;
      if (syn.requires.every((reqId) => hasRule(reqId))) {
        activeSynergies.push(syn);
        if (!profile.discoveredSynergies.includes(syn.id)) {
          profile.discoveredSynergies.push(syn.id);
          saveProfile();
        }
        unlocked = syn;
      }
    }
    return unlocked;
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

    if (rule.id === "rotate") rotateSteps += 1;
    if (rule.id === "giant") player.size = 32;
    if (rule.id === "gravity") btnTouchJump.classList.remove("hidden");

    // Grace invulnerability shield after choosing a rule
    player.shieldTimer = 1.25;
    addShake(6, 0.2);

    const newSyn = checkNewSynergies();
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
      // Fallback: allow rotate again if almost all rules collected
      const extra = RULE_POOL.filter((r) => !pool.includes(r));
      extra.sort(() => Math.random() - 0.5);
      pool = pool.concat(extra.slice(0, 3 - pool.length));
    }
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    currentChoices = pool.slice(0, 3);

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
  }

  function openRuleDraft() {
    state = "choosing";
    draftCount += 1;
    if (draftCount > 1 && draftCount % 3 === 1) {
      rerollsLeft += 1;
    }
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
    Audio.gameOver();
    addShake(12, 0.35);
    spawnParticles(player.x, player.y, "#ffd23f", 26, 80, 260, 5.5);
    spawnParticles(player.x, player.y, "#ff595e", 16, 60, 210, 4.5);

    profile.totalGames += 1;
    if (maxCombo > profile.maxCombo) profile.maxCombo = maxCombo;
    const finalScore = Math.floor(score);
    if (finalScore > runStartBest) {
      profile.bestByMode[currentModeId] = finalScore;
      brokeRecord = true;
    }
    saveProfile();

    const rank = getRank(activeRules.length);
    overRank.textContent = `${rank.emoji} ${rank.title}`;
    newRecordTag.classList.toggle("hidden", !brokeRecord || score < 10);
    overSummary.textContent = `在【${getMode().name}】中顶住了 ${activeRules.length} 条离谱规则，获得 ${Math.floor(score)} 分！`;

    overStats.innerHTML = `
      <div class="over-stat"><span>最终得分</span><strong>${Math.floor(score)}</strong></div>
      <div class="over-stat"><span>生存时间</span><strong>${elapsed.toFixed(1)}s</strong></div>
      <div class="over-stat"><span>叠加规则</span><strong>${activeRules.length}</strong></div>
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

    if (state !== "playing") return;

    elapsed += dt;
    cardTimer -= dt;
    if (cardTimer <= 0) {
      openRuleDraft();
      return;
    }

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
        quakeTimer = 3.5 + Math.random() * 2.0;
      }
    }

    const turboMul = hasRule("turbo") ? 1.35 : 1.0;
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

    const baseSpd = 270 * turboMul;
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      const dashSpd = baseSpd * 2.9;
      player.vx = player.dashDirX * dashSpd;
      player.vy = player.dashDirY * dashSpd;
      trails.push({ x: player.x, y: player.y, a: 0.75, color: "#2ec4b6", size: player.size });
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
      trails.push({ x: player.x, y: player.y, a: 0.52, color: "#ffd23f", size: player.size });
      if (trails.length > 20) trails.shift();
    }

    // Orbs update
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
          // Corrupt orb into a hazard!
          const ang = Math.atan2(player.y - o.y, player.x - o.x);
          spawnHazardDirect(o.x, o.y, Math.cos(ang) * 165, Math.sin(ang) * 165, 11, false);
          spawnParticles(o.x, o.y, "#ff595e", 12, 40, 140, 4);
          addFloatText(o.x, o.y - 10, "黑化!", "#ff595e");
          Audio.corrupt();
          orbs.splice(i, 1);
          spawnOrb();
          continue;
        }
      }

      if (Math.hypot(o.x - player.x, o.y - player.y) < half + o.r + 2) {
        orbsCollected += 1;
        combo = comboTimer > 0 ? combo + 1 : 1;
        if (combo > maxCombo) maxCombo = combo;
        comboTimer = o.golden ? 4.8 : 3.6;

        let pts = o.golden ? 30 : 10;
        if (hasRule("giant")) pts *= 2;
        if (hasRule("greed")) pts *= 2;
        const comboMul = 1 + Math.min(2.0, (combo - 1) * 0.25);
        const finalPts = Math.round(pts * comboMul * getScoreMultiplier());
        score += finalPts;

        if (o.golden) {
          Audio.goldenPickup();
          addShake(7, 0.22);
          shockwaves.push({ x: o.x, y: o.y, r: 12, speed: 480, alpha: 0.95, color: "#ffd23f" });
          spawnParticles(o.x, o.y, "#ffd23f", 20, 70, 220, 5);
          // Clear nearby hazards!
          let cleared = 0;
          for (let j = hazards.length - 1; j >= 0; j--) {
            const h = hazards[j];
            if (Math.hypot(h.x - o.x, h.y - o.y) < 195) {
              spawnParticles(h.x, h.y, "#ff595e", 8, 50, 150, 3.5);
              hazards.splice(j, 1);
              cleared++;
            }
          }
          const msg = cleared > 0 ? `+${finalPts} 震波清弹×${cleared}!` : `+${finalPts} 金星!`;
          addFloatText(o.x, o.y - 10, msg, "#ffd23f");
        } else {
          Audio.pickup(combo);
          spawnParticles(o.x, o.y, "#2ec4b6", 10, 45, 145, 3.5);
          const tag = combo >= 2 ? `+${finalPts} (${combo}连击)` : `+${finalPts}`;
          addFloatText(o.x, o.y - 8, tag, combo >= 3 ? "#ffd23f" : "#64dfdf");
        }

        orbs.splice(i, 1);
        spawnOrb();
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
    const maxHazards = Math.min(22, 14 + Math.floor(elapsed / 18));
    if (spawnTimer <= 0 && hazards.length + warnings.length < maxHazards) {
      queueHazard();
      spawnTimer = Math.max(0.68, (1.85 - elapsed * 0.014) / getMode().hazardScale);
    }

    if (hasRule("split")) {
      splitTimer -= dt;
      if (splitTimer <= 0 && hazards.length > 0 && hazards.length < 24) {
        const candidates = hazards.filter((h) => !h.small && h.x > 40 && h.x < W - 40 && h.y > 40 && h.y < H - 40);
        if (candidates.length > 0) {
          const src = candidates[Math.floor(Math.random() * candidates.length)];
          for (let k = -1; k <= 1; k += 2) {
            const ang = Math.atan2(src.vy, src.vx) + k * 0.62;
            spawnHazardDirect(src.x, src.y, Math.cos(ang) * 155, Math.sin(ang) * 155, 7, true);
          }
          spawnParticles(src.x, src.y, "#ff595e", 8, 40, 120, 3);
          Audio.split();
        }
        splitTimer = 3.5;
      }
    }

    const invulnerable = player.shieldTimer > 0 || player.dashTimer > 0;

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

      h.x += h.vx * dt * turboMul * pulseMul;
      h.y += h.vy * dt * turboMul * pulseMul;

      // Ricochet off active arena boundary once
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

      if (h.x < -60 || h.x > W + 60 || h.y < -60 || h.y > H + 60) {
        hazards.splice(i, 1);
        continue;
      }

      if (!invulnerable && Math.hypot(h.x - player.x, h.y - player.y) < half + h.r - 3) {
        triggerGameOver();
        return;
      }
    }

    score += dt * (1.2 + activeRules.length * 0.45) * getScoreMultiplier();
    if (score > profile.bestByMode[currentModeId]) {
      profile.bestByMode[currentModeId] = Math.floor(score);
      if (score > runStartBest && runStartBest > 0) brokeRecord = true;
    }
    updateHUD();
  }

  function getFitScale(angle) {
    const c = Math.abs(Math.cos(angle));
    const s = Math.abs(Math.sin(angle));
    const rw = W * c + H * s;
    const rh = W * s + H * c;
    return Math.min(W / rw, H / rh);
  }

  function drawRoundRect(x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStar(cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  function drawPlayer() {
    const half = player.size / 2;
    const isInvuln = player.shieldTimer > 0 || player.dashTimer > 0;

    // Shield ring
    if (player.shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(46, 196, 182, ${0.5 + 0.4 * Math.sin(ambientTime * 18)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, half + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Body
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.dashTimer > 0) {
      ctx.scale(1.18, 0.85);
    }
    ctx.fillStyle = isInvuln && Math.floor(ambientTime * 20) % 2 === 0 ? "#fff3b0" : "#ffd23f";
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 2.5;
    drawRoundRect(-half, -half, player.size, player.size, 4);
    ctx.fill();
    ctx.stroke();

    // Expressive Eyes
    let dangerClose = false;
    for (const h of hazards) {
      if (Math.hypot(h.x - player.x, h.y - player.y) < 72) {
        dangerClose = true;
        break;
      }
    }
    const lookX = player.faceX * 2.2;
    const lookY = player.faceY * 2.2;
    const eyeOffX = player.size * 0.2;
    const eyeY = -player.size * 0.08;
    const eyeR = dangerClose ? 3.2 : 2.3;

    ctx.fillStyle = "#171717";
    if (hasRule("invert") || rotateSteps % 4 !== 0) {
      // Dizzy X / tilted eyes
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#171717";
      [-eyeOffX, eyeOffX].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex + lookX - 2.3, eyeY + lookY - 2.3);
        ctx.lineTo(ex + lookX + 2.3, eyeY + lookY + 2.3);
        ctx.moveTo(ex + lookX + 2.3, eyeY + lookY - 2.3);
        ctx.lineTo(ex + lookX - 2.3, eyeY + lookY + 2.3);
        ctx.stroke();
      });
    } else {
      ctx.beginPath();
      ctx.arc(-eyeOffX + lookX, eyeY + lookY, eyeR, 0, Math.PI * 2);
      ctx.arc(eyeOffX + lookX, eyeY + lookY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      if (dangerClose) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-eyeOffX + lookX - 0.8, eyeY + lookY - 0.8, 1, 0, Math.PI * 2);
        ctx.arc(eyeOffX + lookX - 0.8, eyeY + lookY - 0.8, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Jump pips when gravity active
    if (hasRule("gravity")) {
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = i < player.jumps ? "#2ec4b6" : "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.arc(player.x - 5 + i * 10, player.y + half + 7, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function draw() {
    ctx.save();
    ctx.fillStyle = "#101420";
    ctx.fillRect(0, 0, W, H);

    // Camera transforms: shake + earthquake + smooth rotate + fit scale + mirror
    let sx = 0;
    let sy = 0;
    if (shakeTime > 0) {
      sx += (Math.random() - 0.5) * shakeMag * 2;
      sy += (Math.random() - 0.5) * shakeMag * 2;
    }
    if (hasRule("earthquake") && state === "playing") {
      sx += Math.sin(ambientTime * 29) * 1.8;
      sy += Math.cos(ambientTime * 23) * 1.8;
    }

    const fitScale = getFitScale(currentAngle);
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(fitScale * (hasRule("mirror") ? -1 : 1), fitScale);
    ctx.rotate(currentAngle);
    ctx.translate(-W / 2, -H / 2);

    // Arena floor
    ctx.fillStyle = hasRule("ice") ? "#162235" : "#141824";
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = hasRule("ice") ? "rgba(130, 210, 255, 0.09)" : "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Shrink arena danger border
    if (arenaMargin > 1) {
      ctx.fillStyle = "rgba(255, 89, 94, 0.22)";
      ctx.fillRect(0, 0, W, arenaMargin);
      ctx.fillRect(0, H - arenaMargin, W, arenaMargin);
      ctx.fillRect(0, arenaMargin, arenaMargin, H - 2 * arenaMargin);
      ctx.fillRect(W - arenaMargin, arenaMargin, arenaMargin, H - 2 * arenaMargin);
      ctx.strokeStyle = "#ff595e";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(arenaMargin, arenaMargin, W - 2 * arenaMargin, H - 2 * arenaMargin);
    }

    // Portal neon border
    if (hasRule("portal")) {
      ctx.strokeStyle = "#3a86ff";
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(arenaMargin + 2, arenaMargin + 2, W - 2 * arenaMargin - 4, H - 2 * arenaMargin - 4);
      ctx.setLineDash([]);
    } else if (rotateSteps % 4 !== 0) {
      // Clear outer frame when rotated so players always see exact walls
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, W - 2, H - 2);
    }

    // Gravity ground stripe
    if (hasRule("gravity")) {
      const gy = H - arenaMargin;
      ctx.fillStyle = "rgba(46, 196, 182, 0.25)";
      ctx.fillRect(arenaMargin, gy - 5, W - 2 * arenaMargin, 5);
    }

    // Shockwaves
    for (const sw of shockwaves) {
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Trails
    for (const t of trails) {
      ctx.globalAlpha = Math.max(0, t.a * 0.48);
      ctx.fillStyle = t.color || "#ffd23f";
      ctx.fillRect(t.x - t.size / 2, t.y - t.size / 2, t.size, t.size);
    }
    ctx.globalAlpha = 1;

    // Incoming hazard warnings
    for (const w of warnings) {
      const blink = 0.5 + 0.5 * Math.sin(ambientTime * 28);
      ctx.fillStyle = `rgba(255, 89, 94, ${0.4 + blink * 0.55})`;
      ctx.beginPath();
      ctx.arc(w.warnX, w.warnY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", w.warnX, w.warnY + 0.5);
    }

    // Orbs
    for (const o of orbs) {
      const scale = 1 + Math.sin(o.pulse) * 0.08;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(scale, scale);

      if (o.golden) {
        ctx.fillStyle = "#ffd23f";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        drawStar(0, 0, 5, o.r + 2, o.r * 0.5);
        ctx.fill();
        ctx.stroke();
      } else {
        // Greed countdown ring
        if (hasRule("greed")) {
          const ratio = Math.max(0, o.life / o.maxLife);
          ctx.strokeStyle = ratio < 0.35 ? "#ff595e" : "#ffd23f";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, o.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();
        }
        ctx.fillStyle = "#2ec4b6";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        drawRoundRect(-o.r, -o.r, o.r * 2, o.r * 2, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hazards
    for (const h of hazards) {
      ctx.fillStyle = h.small ? "#ff7b54" : "#ff595e";
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (hasRule("homing")) {
        ctx.fillStyle = "#ffd23f";
        ctx.beginPath();
        ctx.arc(h.x, h.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player
    if (state !== "over") {
      drawPlayer();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Flashlight overlay
    if (hasRule("flashlight") && state !== "menu") {
      const grad = ctx.createRadialGradient(player.x, player.y, 48, player.x, player.y, 165);
      grad.addColorStop(0, "rgba(10,12,20,0)");
      grad.addColorStop(1, "rgba(10,12,20,0.96)");
      ctx.fillStyle = grad;
      ctx.fillRect(-200, -200, W + 400, H + 400);
    }

    // Floating texts (un-mirrored if mirrored so text stays readable)
    for (const f of floatTexts) {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (hasRule("mirror")) ctx.scale(-1, 1);
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = "900 13px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  let last = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Inverse-transform touch coordinates to game world space
  function clientToWorld(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    let x = ((clientX - r.left) / r.width) * W - W / 2;
    let y = ((clientY - r.top) / r.height) * H - H / 2;
    const fitScale = getFitScale(currentAngle);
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
      const pt = clientToWorld(e.clientX, e.clientY);
      updateTouchKeys(pt);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!touchDragging || state !== "playing") return;
    const pt = clientToWorld(e.clientX, e.clientY);
    updateTouchKeys(pt);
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
  btnTouchJump.addEventListener("click", triggerJump);

  // Codex Modal
  function openCodex() {
    Audio.click();
    if (state === "playing") togglePause();
    codexSubtitle.textContent = `已解锁 ${profile.discoveredRules.length} / ${RULE_POOL.length} 条离谱规则 · 已发现 ${profile.discoveredSynergies.length} / ${SYNERGIES.length} 个隐藏羁绊`;

    const allBest = Math.max(profile.bestByMode.chill, profile.bestByMode.standard, profile.bestByMode.chaos);
    codexStats.innerHTML = `
      <div class="over-stat"><span>累计局数</span><strong>${profile.totalGames}</strong></div>
      <div class="over-stat"><span>全模式最高</span><strong>${Math.floor(allBest)}</strong></div>
      <div class="over-stat"><span>单局最多规则</span><strong>${profile.maxRules}</strong></div>
      <div class="over-stat"><span>历史最高连击</span><strong>×${profile.maxCombo}</strong></div>
    `;

    codexSynergies.innerHTML = "";
    SYNERGIES.forEach((s) => {
      const unlocked = profile.discoveredSynergies.includes(s.id);
      const card = document.createElement("div");
      card.className = "codex-syn-card" + (unlocked ? "" : " locked");
      card.innerHTML = unlocked
        ? `<h4>✦ ${s.name}</h4><p>${s.desc}</p>`
        : `<h4>✦ ？？？</h4><p>同时叠加特定 2 条规则即可解锁</p>`;
      codexSynergies.appendChild(card);
    });

    codexGrid.innerHTML = "";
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
      codexGrid.appendChild(card);
    });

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
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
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

  btnShare.addEventListener("click", () => {
    const rank = getRank(activeRules.length);
    const ruleNames = activeRules.length ? activeRules.map((r) => r.name).join(" + ") : "无";
    const synText = activeSynergies.length ? `\n隐藏羁绊：${activeSynergies.map((s) => s.name).join("、")}` : "";
    const text = `【规则叠加器 · ${getMode().name}】${rank.emoji} ${rank.title}\n得分：${Math.floor(score)} | 生存：${elapsed.toFixed(1)}s | 最高连击：×${maxCombo}\n叠加规则(${activeRules.length})：${ruleNames}${synText}`;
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
