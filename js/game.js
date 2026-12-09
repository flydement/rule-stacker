(function () {
  "use strict";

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

  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const timeVal = document.getElementById("timeVal");
  const chaosVal = document.getElementById("chaosVal");
  const nextCardVal = document.getElementById("nextCardVal");
  const nextCardFill = document.getElementById("nextCardFill");
  const ruleCount = document.getElementById("ruleCount");
  const ruleBadges = document.getElementById("ruleBadges");
  const cardOverlay = document.getElementById("cardOverlay");
  const cardChoices = document.getElementById("cardChoices");
  const overOverlay = document.getElementById("overOverlay");
  const overSummary = document.getElementById("overSummary");
  const btnRestart = document.getElementById("btnRestart");
  const btnOverRestart = document.getElementById("btnOverRestart");
  const btnMute = document.getElementById("btnMute");

  const RULE_POOL = [
    { id: "invert", name: "操作反向", tag: "操控", desc: "上下左右全部颠倒，考验大脑肌肉记忆！" },
    { id: "rotate", name: "画面旋转 90°", tag: "视觉", desc: "整个画布顺时针旋转 90°（可叠加再转）。" },
    { id: "gravity", name: "重力降临", tag: "物理", desc: "俯视角秒变横版跳跃！按 W/↑/Space 二段跳。" },
    { id: "portal", name: "边界传送门", tag: "空间", desc: "撞墙不再停下，而是从屏幕对面穿出。" },
    { id: "timepulse", name: "时间膨胀", tag: "节奏", desc: "全场弹幕速度呈正弦波忽快忽慢。" },
    { id: "giant", name: "巨物化", tag: "体型", desc: "玩家体积变大 45%，但吃分收益翻倍！" },
    { id: "split", name: "分裂弹幕", tag: "弹幕", desc: "每隔几秒随机一颗障碍球分裂出小弹幕。" },
    { id: "flashlight", name: "暗夜手电筒", tag: "视野", desc: "视野缩小为玩家周围一圈亮光。" },
    { id: "ice", name: "冰面打滑", tag: "物理", desc: "移动带有极强惯性漂移，刹车变慢。" },
    { id: "flee", name: "磁力反转", tag: "道具", desc: "绿色得分块看到你会主动逃跑！" },
    { id: "ghost", name: "幽灵闪屏", tag: "视觉", desc: "屏幕留下运动残影，干扰判断。" },
    { id: "turbo", name: "双倍狂飙", tag: "速度", desc: "全场速度提升 35%，同时得分额外 +50%！" }
  ];

  function safeRead(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function safeWrite(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (e) {}
  }

  let audioCtx = null;
  let muted = safeRead("rule_stacker_muted", "0") === "1";
  btnMute.textContent = muted ? "音效：关" : "音效：开";

  function sfx(freq, dur, type, vol) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  let bestScore = Number(safeRead("rule_stacker_best", 0)) || 0;
  bestVal.textContent = bestScore;

  let keys = {};
  let state = "playing";
  let activeRules = [];
  let currentChoices = [];
  let rotateSteps = 0;
  let score = 0;
  let elapsed = 0;
  let cardTimer = 12.0;
  let splitTimer = 4.5;
  let spawnTimer = 1.2;

  let player = { x: W / 2, y: H / 2, vx: 0, vy: 0, size: 22, jumps: 2 };
  let orbs = [];
  let hazards = [];
  let trails = [];

  function hasRule(id) { return activeRules.some((r) => r.id === id); }

  function spawnOrb() {
    orbs.push({
      x: 50 + Math.random() * (W - 100),
      y: 50 + Math.random() * (H - 100),
      r: 10
    });
  }

  function spawnHazard() {
    const edge = Math.floor(Math.random() * 4);
    let x, y;
    if (edge === 0) { x = Math.random() * W; y = -16; }
    else if (edge === 1) { x = W + 16; y = Math.random() * H; }
    else if (edge === 2) { x = Math.random() * W; y = H + 16; }
    else { x = -16; y = Math.random() * H; }
    const ang = Math.atan2(player.y - y, player.x - x) + (Math.random() - 0.5) * 0.45;
    const spd = 115 + Math.random() * 85 + Math.min(90, elapsed * 1.4);
    hazards.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 10 + Math.random() * 5, small: false });
  }

  function resetGame() {
    state = "playing";
    activeRules = [];
    currentChoices = [];
    rotateSteps = 0;
    score = 0;
    elapsed = 0;
    cardTimer = 12.0;
    splitTimer = 4.5;
    spawnTimer = 1.0;
    player = { x: W / 2, y: H / 2, vx: 0, vy: 0, size: 22, jumps: 2 };
    orbs = [];
    hazards = [];
    trails = [];
    for (let i = 0; i < 3; i++) spawnOrb();
    for (let i = 0; i < 4; i++) spawnHazard();
    cardOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    renderBadges();
    updateHUD();
  }

  function renderBadges() {
    ruleCount.textContent = activeRules.length;
    if (activeRules.length === 0) {
      ruleBadges.innerHTML = '<span class="empty">暂无，先热身 12 秒…</span>';
      return;
    }
    ruleBadges.innerHTML = "";
    activeRules.forEach((r) => {
      const el = document.createElement("span");
      el.className = "badge";
      el.textContent = r.name;
      ruleBadges.appendChild(el);
    });
  }

  function pickRule(rule) {
    if (state !== "choosing" || !rule) return;
    activeRules.push(rule);
    if (rule.id === "rotate") rotateSteps = (rotateSteps + 1) % 4;
    if (rule.id === "giant") player.size = 32;
    sfx(660, 0.15, "triangle", 0.09);
    cardOverlay.classList.add("hidden");
    cardTimer = 12.0;
    currentChoices = [];
    state = "playing";
    renderBadges();
  }

  function openRuleDraft() {
    state = "choosing";
    sfx(440, 0.14, "triangle", 0.08);
    let pool = RULE_POOL.filter((r) => r.id === "rotate" || !hasRule(r.id));
    if (pool.length < 3) pool = RULE_POOL.slice();
    pool.sort(() => Math.random() - 0.5);
    currentChoices = pool.slice(0, 3);

    cardChoices.innerHTML = "";
    currentChoices.forEach((rule, idx) => {
      const card = document.createElement("button");
      card.className = "rule-card";
      card.innerHTML = `<span class="tag">${idx + 1} · ${rule.tag}</span><h4>${rule.name}</h4><p>${rule.desc}</p>`;
      card.addEventListener("click", () => pickRule(rule));
      cardChoices.appendChild(card);
    });
    cardOverlay.classList.remove("hidden");
  }

  function updateHUD() {
    scoreVal.textContent = Math.floor(score);
    bestVal.textContent = Math.floor(bestScore);
    timeVal.textContent = elapsed.toFixed(1) + "s";
    chaosVal.textContent = Math.min(999, activeRules.length * 18) + "%";
    nextCardVal.textContent = Math.max(0, cardTimer).toFixed(1) + "s";
    nextCardFill.style.width = (((12 - cardTimer) / 12) * 100).toFixed(1) + "%";
  }

  function update(dt) {
    if (state !== "playing") return;
    elapsed += dt;
    cardTimer -= dt;
    if (cardTimer <= 0) {
      openRuleDraft();
      return;
    }

    const turboMul = hasRule("turbo") ? 1.35 : 1.0;
    const inv = hasRule("invert") ? -1 : 1;
    let ix = 0, iy = 0;
    if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
    if (keys["KeyW"] || keys["ArrowUp"]) iy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) iy += 1;
    ix *= inv;
    iy *= inv;

    const baseSpd = 265 * turboMul;
    if (hasRule("gravity")) {
      const accel = hasRule("ice") ? 4.5 : 16;
      player.vx += (ix * baseSpd - player.vx) * Math.min(1, accel * dt);
      player.vy += 920 * dt;
    } else {
      if (ix !== 0 && iy !== 0) { ix *= Math.SQRT1_2; iy *= Math.SQRT1_2; }
      const accel = hasRule("ice") ? 3.2 : 18;
      player.vx += (ix * baseSpd - player.vx) * Math.min(1, accel * dt);
      player.vy += (iy * baseSpd - player.vy) * Math.min(1, accel * dt);
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const half = player.size / 2;
    if (hasRule("portal")) {
      if (player.x < -half) player.x = W + half;
      if (player.x > W + half) player.x = -half;
      if (player.y < -half) player.y = H + half;
      if (player.y > H + half) player.y = -half;
      if (hasRule("gravity") && player.y >= H - half - 2) player.jumps = 2;
    } else {
      if (player.x < half) { player.x = half; player.vx = 0; }
      if (player.x > W - half) { player.x = W - half; player.vx = 0; }
      if (player.y < half) { player.y = half; player.vy = 0; }
      if (player.y > H - half) {
        player.y = H - half;
        player.vy = 0;
        player.jumps = 2;
      }
    }

    if (hasRule("ghost")) {
      trails.push({ x: player.x, y: player.y, a: 0.55 });
      if (trails.length > 14) trails.shift();
      trails.forEach((t) => (t.a -= dt * 1.1));
    }

    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      if (hasRule("flee")) {
        const dx = o.x - player.x, dy = o.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < 150 && d > 1) {
          o.x = Math.max(20, Math.min(W - 20, o.x + (dx / d) * 125 * dt));
          o.y = Math.max(20, Math.min(H - 20, o.y + (dy / d) * 125 * dt));
        }
      }
      if (Math.hypot(o.x - player.x, o.y - player.y) < half + o.r) {
        let pts = 10;
        if (hasRule("giant")) pts *= 2;
        if (hasRule("turbo")) pts *= 1.5;
        score += pts;
        if (score > bestScore) {
          bestScore = Math.floor(score);
          safeWrite("rule_stacker_best", bestScore);
        }
        sfx(740, 0.09, "triangle", 0.06);
        orbs.splice(i, 1);
        spawnOrb();
      }
    }

    const pulseMul = hasRule("timepulse") ? 0.55 + 0.85 * Math.abs(Math.sin(elapsed * 2.4)) : 1.0;
    spawnTimer -= dt;
    if (spawnTimer <= 0 && hazards.length < 18) {
      spawnHazard();
      spawnTimer = Math.max(0.75, 2.0 - elapsed * 0.015);
    }

    if (hasRule("split")) {
      splitTimer -= dt;
      if (splitTimer <= 0 && hazards.length > 0 && hazards.length < 22) {
        const src = hazards[Math.floor(Math.random() * hazards.length)];
        if (!src.small) {
          for (let k = -1; k <= 1; k += 2) {
            const ang = Math.atan2(src.vy, src.vx) + k * 0.6;
            hazards.push({ x: src.x, y: src.y, vx: Math.cos(ang) * 150, vy: Math.sin(ang) * 150, r: 7, small: true });
          }
        }
        splitTimer = 3.6;
      }
    }

    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.x += h.vx * dt * turboMul * pulseMul;
      h.y += h.vy * dt * turboMul * pulseMul;
      if (h.x < -50 || h.x > W + 50 || h.y < -50 || h.y > H + 50) {
        hazards.splice(i, 1);
        continue;
      }
      if (Math.hypot(h.x - player.x, h.y - player.y) < half + h.r - 3) {
        state = "over";
        sfx(130, 0.3, "sawtooth", 0.1);
        overSummary.textContent = `坚持了 ${elapsed.toFixed(1)} 秒，叠加了 ${activeRules.length} 条离谱规则，获得 ${Math.floor(score)} 分！`;
        overOverlay.classList.remove("hidden");
        return;
      }
    }

    score += dt * (1 + activeRules.length * 0.4);
    if (score > bestScore) {
      bestScore = Math.floor(score);
      safeWrite("rule_stacker_best", bestScore);
    }
    updateHUD();
  }

  function draw() {
    ctx.save();
    ctx.fillStyle = "#141824";
    ctx.fillRect(0, 0, W, H);

    if (rotateSteps > 0) {
      ctx.translate(W / 2, H / 2);
      ctx.rotate((rotateSteps * Math.PI) / 2);
      ctx.translate(-W / 2, -H / 2);
    }

    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    for (const t of trails) {
      ctx.fillStyle = `rgba(255, 210, 63, ${Math.max(0, t.a * 0.45)})`;
      ctx.fillRect(t.x - player.size / 2, t.y - player.size / 2, player.size, player.size);
    }

    for (const o of orbs) {
      ctx.fillStyle = "#2ec4b6";
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const h of hazards) {
      ctx.fillStyle = "#ff595e";
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = "#ffd23f";
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 2.5;
    ctx.fillRect(player.x - player.size / 2, player.y - player.size / 2, player.size, player.size);
    ctx.strokeRect(player.x - player.size / 2, player.y - player.size / 2, player.size, player.size);

    if (hasRule("flashlight")) {
      const grad = ctx.createRadialGradient(player.x, player.y, 45, player.x, player.y, 155);
      grad.addColorStop(0, "rgba(10,12,20,0)");
      grad.addColorStop(1, "rgba(10,12,20,0.96)");
      ctx.fillStyle = grad;
      ctx.fillRect(-200, -200, W + 400, H + 400);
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

  // Touch drag direct steering on canvas
  let touchDragging = false;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && state === "playing") {
      touchDragging = true;
      if (hasRule("gravity") && player.jumps > 0) {
        player.vy = -440;
        player.jumps--;
        sfx(500, 0.08, "sine", 0.06);
      }
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!touchDragging || state !== "playing") return;
    const r = canvas.getBoundingClientRect();
    const tx = ((e.clientX - r.left) / r.width) * W;
    const ty = ((e.clientY - r.top) / r.height) * H;
    keys["ArrowLeft"] = tx < player.x - 16;
    keys["ArrowRight"] = tx > player.x + 16;
    keys["ArrowUp"] = ty < player.y - 16;
    keys["ArrowDown"] = ty > player.y + 16;
  });
  function stopTouch() {
    if (!touchDragging) return;
    touchDragging = false;
    keys["ArrowLeft"] = keys["ArrowRight"] = keys["ArrowUp"] = keys["ArrowDown"] = false;
  }
  window.addEventListener("pointerup", stopTouch);
  window.addEventListener("pointercancel", stopTouch);

  window.addEventListener("blur", () => { keys = {}; touchDragging = false; });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (state === "choosing") {
      if (e.key === "1" && currentChoices[0]) pickRule(currentChoices[0]);
      else if (e.key === "2" && currentChoices[1]) pickRule(currentChoices[1]);
      else if (e.key === "3" && currentChoices[2]) pickRule(currentChoices[2]);
      return;
    }
    if (state === "over" && (e.code === "Enter" || e.code === "KeyR")) {
      resetGame();
      return;
    }
    if (!keys[e.code] && hasRule("gravity") && (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp")) {
      if (player.jumps > 0) {
        player.vy = -440;
        player.jumps--;
        sfx(500, 0.08, "sine", 0.06);
      }
    }
    keys[e.code] = true;
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  btnRestart.addEventListener("click", resetGame);
  btnOverRestart.addEventListener("click", resetGame);
  btnMute.addEventListener("click", () => {
    muted = !muted;
    safeWrite("rule_stacker_muted", muted ? "1" : "0");
    btnMute.textContent = muted ? "音效：关" : "音效：开";
  });

  resetGame();
  requestAnimationFrame(loop);
})();
