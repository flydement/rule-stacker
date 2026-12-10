(function (global) {
  "use strict";

  const NS = (global.RuleStacker = global.RuleStacker || {});

  function getFitScale(W, H, angle) {
    const c = Math.abs(Math.cos(angle));
    const s = Math.abs(Math.sin(angle));
    const rw = W * c + H * s;
    const rh = W * s + H * c;
    return Math.min(W / rw, H / rh);
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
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

  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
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

  function drawBlackhole(ctx, W, H, ambientTime) {
    const cx = W / 2;
    const cy = H / 2;
    ctx.save();
    ctx.translate(cx, cy);

    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 110);
    grad.addColorStop(0, "rgba(155, 93, 229, 0.55)");
    grad.addColorStop(0.45, "rgba(155, 93, 229, 0.18)");
    grad.addColorStop(1, "rgba(155, 93, 229, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.fill();

    // Swirling accretion rings
    ctx.rotate(ambientTime * 2.2);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? "rgba(233, 216, 253, 0.7)" : "rgba(155, 93, 229, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + i * 16, i * 1.4, i * 1.4 + Math.PI * 1.15);
      ctx.stroke();
    }

    // Event horizon core
    ctx.fillStyle = "#08040f";
    ctx.strokeStyle = "#c77dff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawLasers(ctx, W, H, lasers, ambientTime) {
    for (const l of lasers) {
      ctx.save();
      if (l.phase === "warn") {
        const blink = 0.45 + 0.55 * Math.sin(ambientTime * 34);
        ctx.strokeStyle = `rgba(255, 89, 94, ${blink})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        if (l.axis === "h") {
          ctx.moveTo(0, l.pos);
          ctx.lineTo(W, l.pos);
        } else {
          ctx.moveTo(l.pos, 0);
          ctx.lineTo(l.pos, H);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Active deadly beam
        const alpha = Math.min(1, l.timer / 0.12);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(255, 56, 92, 0.35)";
        if (l.axis === "h") {
          ctx.fillRect(0, l.pos - l.halfWidth * 1.7, W, l.halfWidth * 3.4);
          ctx.fillStyle = "#ff595e";
          ctx.fillRect(0, l.pos - l.halfWidth, W, l.halfWidth * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, l.pos - l.halfWidth * 0.38, W, l.halfWidth * 0.76);
        } else {
          ctx.fillRect(l.pos - l.halfWidth * 1.7, 0, l.halfWidth * 3.4, H);
          ctx.fillStyle = "#ff595e";
          ctx.fillRect(l.pos - l.halfWidth, 0, l.halfWidth * 2, H);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(l.pos - l.halfWidth * 0.38, 0, l.halfWidth * 0.76, H);
        }
      }
      ctx.restore();
    }
  }

  function drawPlayer(ctx, st, theme) {
    const { player, hazards, ambientTime, hasRule, rotateSteps, overdrive } = st;
    const half = player.size / 2;
    const isInvuln = player.shieldTimer > 0 || player.dashTimer > 0;

    // Overdrive ready golden aura
    if (overdrive >= 100) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 210, 63, ${0.45 + 0.4 * Math.sin(ambientTime * 12)})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(player.x, player.y, half + 13, ambientTime * 2, ambientTime * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Shield ring
    if (player.shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(46, 196, 182, ${0.5 + 0.4 * Math.sin(ambientTime * 18)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, half + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Body
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.dashTimer > 0) {
      ctx.scale(1.18, 0.85);
    }
    ctx.fillStyle = isInvuln && Math.floor(ambientTime * 20) % 2 === 0 ? "#ffffff" : theme.player;
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, -half, -half, player.size, player.size, 4);
    ctx.fill();
    ctx.stroke();

    // Expressive Eyes
    let dangerClose = false;
    for (const h of hazards) {
      if (Math.hypot(h.x - player.x, h.y - player.y) < 74) {
        dangerClose = true;
        break;
      }
    }
    const lookX = player.faceX * Math.min(2.2, player.size * 0.1);
    const lookY = player.faceY * Math.min(2.2, player.size * 0.1);
    const eyeOffX = player.size * 0.2;
    const eyeY = -player.size * 0.08;
    const eyeR = Math.max(1.5, (dangerClose ? 3.1 : 2.2) * (player.size / 22));

    ctx.fillStyle = "#171717";
    if (hasRule("invert") || rotateSteps % 4 !== 0) {
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#171717";
      const s = Math.max(1.6, 2.2 * (player.size / 22));
      [-eyeOffX, eyeOffX].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex + lookX - s, eyeY + lookY - s);
        ctx.lineTo(ex + lookX + s, eyeY + lookY + s);
        ctx.moveTo(ex + lookX + s, eyeY + lookY - s);
        ctx.lineTo(ex + lookX - s, eyeY + lookY + s);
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
        ctx.arc(-eyeOffX + lookX - 0.7, eyeY + lookY - 0.7, 1, 0, Math.PI * 2);
        ctx.arc(eyeOffX + lookX - 0.7, eyeY + lookY - 0.7, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Jump pips when gravity active
    if (hasRule("gravity")) {
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = i < player.jumps ? theme.orb : "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.arc(player.x - 5 + i * 10, player.y + half + 7, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function draw(ctx, W, H, st) {
    const {
      theme,
      state,
      ambientTime,
      currentAngle,
      rotateSteps,
      arenaMargin,
      shakeTime,
      shakeMag,
      hasRule,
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
    } = st;

    ctx.save();
    ctx.fillStyle = theme.outerBg;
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

    const fitScale = getFitScale(W, H, currentAngle);
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(fitScale * (hasRule("mirror") ? -1 : 1), fitScale);
    ctx.rotate(currentAngle);
    ctx.translate(-W / 2, -H / 2);

    // Arena floor
    ctx.fillStyle = hasRule("ice") ? theme.iceBg : theme.floorBg;
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = hasRule("ice") ? theme.iceGrid : theme.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Blackhole vortex
    if (hasRule("blackhole")) {
      drawBlackhole(ctx, W, H, ambientTime);
    }

    // Boss Spiral Emitter core visual
    if (bossWave && bossWave.type === "spiral" && bossWave.phase === "active") {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(ambientTime * 4);
      ctx.strokeStyle = "#ff595e";
      ctx.lineWidth = 3;
      drawStar(ctx, 0, 0, 6, 20, 10);
      ctx.fillStyle = "rgba(255, 89, 94, 0.35)";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Shrink arena danger border
    if (arenaMargin > 1) {
      ctx.fillStyle = "rgba(255, 89, 94, 0.22)";
      ctx.fillRect(0, 0, W, arenaMargin);
      ctx.fillRect(0, H - arenaMargin, W, arenaMargin);
      ctx.fillRect(0, arenaMargin, arenaMargin, H - 2 * arenaMargin);
      ctx.fillRect(W - arenaMargin, arenaMargin, arenaMargin, H - 2 * arenaMargin);
      ctx.strokeStyle = theme.hazard;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(arenaMargin, arenaMargin, W - 2 * arenaMargin, H - 2 * arenaMargin);
    }

    // Portal neon border / Bouncy wall highlight
    if (hasRule("portal")) {
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(arenaMargin + 2, arenaMargin + 2, W - 2 * arenaMargin - 4, H - 2 * arenaMargin - 4);
      ctx.setLineDash([]);
    } else if (hasRule("bouncy_player")) {
      ctx.strokeStyle = "#ffd23f";
      ctx.lineWidth = 4;
      ctx.strokeRect(arenaMargin + 2, arenaMargin + 2, W - 2 * arenaMargin - 4, H - 2 * arenaMargin - 4);
    } else if (rotateSteps % 4 !== 0) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, W - 2, H - 2);
    }

    // Gravity ground stripe
    if (hasRule("gravity")) {
      const gy = H - arenaMargin;
      ctx.fillStyle = "rgba(46, 196, 182, 0.28)";
      ctx.fillRect(arenaMargin, gy - 5, W - 2 * arenaMargin, 5);
    }

    // Shockwaves
    for (const sw of shockwaves) {
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = sw.lineWidth || 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Trails
    for (const t of trails) {
      ctx.globalAlpha = Math.max(0, t.a * 0.48);
      ctx.fillStyle = t.color || theme.player;
      ctx.fillRect(t.x - t.size / 2, t.y - t.size / 2, t.size, t.size);
    }
    ctx.globalAlpha = 1;

    // Lasers
    if (lasers.length > 0) {
      drawLasers(ctx, W, H, lasers, ambientTime);
    }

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
        drawStar(ctx, 0, 0, 5, o.r + 2, o.r * 0.5);
        ctx.fill();
        ctx.stroke();
      } else {
        if (hasRule("greed")) {
          const ratio = Math.max(0, o.life / o.maxLife);
          ctx.strokeStyle = ratio < 0.35 ? "#ff595e" : "#ffd23f";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, o.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();
        }
        ctx.fillStyle = theme.orb;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        drawRoundRect(ctx, -o.r, -o.r, o.r * 2, o.r * 2, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hazards
    const phantomOn = hasRule("phantom_balls");
    for (const h of hazards) {
      ctx.save();
      if (phantomOn) {
        ctx.globalAlpha = 0.22 + 0.78 * Math.abs(Math.sin(ambientTime * 5 + (h.phase || 0)));
      }
      ctx.fillStyle = h.small ? theme.hazardSmall : theme.hazard;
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
      ctx.restore();
    }

    // Player
    if (state !== "over") {
      drawPlayer(ctx, st, theme);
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
      const grad = ctx.createRadialGradient(st.player.x, st.player.y, 48, st.player.x, st.player.y, 165);
      grad.addColorStop(0, "rgba(10,12,20,0)");
      grad.addColorStop(1, "rgba(10,12,20,0.96)");
      ctx.fillStyle = grad;
      ctx.fillRect(-200, -200, W + 400, H + 400);
    }

    // Pulse blind blackout overlay
    if (blindAlpha > 0.01 && state === "playing") {
      ctx.fillStyle = `rgba(6, 8, 16, ${Math.min(0.92, blindAlpha)})`;
      ctx.fillRect(-200, -200, W + 400, H + 400);
    }

    // Floating texts (un-mirrored if mirrored)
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

  NS.Renderer = {
    draw,
    getFitScale
  };
})(window);
