(function (global) {
  'use strict';

  const LOGICAL_W = 440;
  const LOGICAL_H = 600;
  const SHOOTER_X = LOGICAL_W / 2;
  const SHOOTER_Y = 552;
  const DANGER_Y = 492;
  const BUBBLE_R = 28;
  const ORB_R = 11;
  const MAX_PICKS = 15;
  const MAX_SECONDS = 90;

  class CrunchChoiceGame {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.dpr = Math.min(2, global.devicePixelRatio || 1);
      this.canvas.width = LOGICAL_W * this.dpr;
      this.canvas.height = LOGICAL_H * this.dpr;

      this.running = false;
      this.rafId = null;
      this.lastFrameTime = 0;

      this.aimAngle = -Math.PI / 2;
      this.keys = { left: false, right: false };

      this.resetState();
      this._bindEvents();
      this.render(0);
    }

    resetState() {
      this.elapsedSec = 0;
      this.picksUsed = 0;
      this.score = 0;
      this.streak = 1;
      this.peakStreak = 1;
      this.bubbles = [];
      this.projectiles = [];
      this.particles = [];
      this.floatingTexts = [];
      this.shockwaves = [];

      this.rowIndex = 0;
      this.slumpTimer = 0;
      this.nudgeActiveTimer = 0;
      this.lastShotAtMs = 0;
      this.shakeTimer = 0;
      this.shootCooldown = 0;
      this.lastWave = 1;
    }

    start(respondentTag) {
      this.resetState();
      this.running = true;
      this.lastFrameTime = performance.now();
      this.lastShotAtMs = this.lastFrameTime;

      const sess = global.MomTelemetry.startSession(respondentTag);
      this.abVariant = sess.abVariant;

      this._spawnRow(62);
      this._spawnRow(126);
      this._spawnRow(190);

      if (this.callbacks.onNudge) {
        this.callbacks.onNudge('Round 1: Pick 5 snacks (+50 each)', false);
      }

      this._notifyHud();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _getWave() {
      if (this.picksUsed < 5) return 1;
      if (this.picksUsed < 10) return 2;
      return 3;
    }

    _spawnRow(startY) {
      const wave = this._getWave();
      const byId = global.MomSnacks.SNACK_BY_ID;

      const cols = this.rowIndex % 2 === 0 ? 5 : 4;
      const spacing = 78;
      const totalSpan = (cols - 1) * spacing;
      const startX = (LOGICAL_W - totalSpan) / 2;

      // Guarantee fair side-by-side comparison: Mom Makhana, Roasted Nuts, Chips, Sweet, Fruit
      const rowSnacks = [
        byId.mom_makhana,
        byId.roasted_nuts,
        byId.fried_chips,
        byId.sweet_snacks,
        byId.fresh_fruit,
      ];
      // Shuffle rowSnacks so no snack camps in one column
      for (let i = rowSnacks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rowSnacks[i], rowSnacks[j]] = [rowSnacks[j], rowSnacks[i]];
      }

      for (let c = 0; c < cols; c++) {
        const snack = rowSnacks[c % rowSnacks.length];
        const isBait = wave >= 2 && snack.tier === 'junk' && Math.random() < 0.45;

        this.bubbles.push({
          id: 'b_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          x: startX + c * spacing,
          baseX: startX + c * spacing,
          y: startY,
          r: BUBBLE_R,
          snack,
          isBait,
          phase: Math.random() * Math.PI * 2,
        });
      }

      this.rowIndex += 1;
    }

    _bindEvents() {
      const updateAimFromClient = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((clientX - rect.left) / rect.width) * LOGICAL_W;
        const y = ((clientY - rect.top) / rect.height) * LOGICAL_H;
        const dx = x - SHOOTER_X;
        const dy = Math.min(-24, y - SHOOTER_Y);
        let angle = Math.atan2(dy, dx);
        const minA = -Math.PI + 0.22;
        const maxA = -0.22;
        angle = Math.max(minA, Math.min(maxA, angle));
        this.aimAngle = angle;
      };

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.running) return;
        updateAimFromClient(e.clientX, e.clientY);
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.running) return;
        updateAimFromClient(e.clientX, e.clientY);
        this.fire();
      });

      global.addEventListener('keydown', (e) => {
        if (!this.running) return;
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          this.keys.left = true;
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          this.keys.right = true;
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.fire();
        }
      });

      global.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          this.keys.left = false;
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          this.keys.right = false;
        }
      });
    }

    fire() {
      if (!this.running || this.shootCooldown > 0) return;
      if (this.picksUsed >= MAX_PICKS) return;
      // 1 projectile at a time + deliberate 0.65s cooldown prevents spam-tapping
      if (this.projectiles.length >= 1) return;

      const speed = 780;
      this.projectiles.push({
        x: SHOOTER_X + Math.cos(this.aimAngle) * 26,
        y: SHOOTER_Y + Math.sin(this.aimAngle) * 26,
        vx: Math.cos(this.aimAngle) * speed,
        vy: Math.sin(this.aimAngle) * speed,
        aimAngle: this.aimAngle,
        r: ORB_R,
        bounces: 0,
        trail: [],
      });

      this.shootCooldown = 0.65;
      global.MomAudio.playShoot();
    }

    _loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this._update(dt, now);
      this.render(now);

      if ((this.picksUsed >= MAX_PICKS && this.projectiles.length === 0) || this.elapsedSec >= MAX_SECONDS) {
        this._finish();
        return;
      }

      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    _update(dt, now) {
      this.elapsedSec = Math.min(MAX_SECONDS, this.elapsedSec + dt);
      if (this.shootCooldown > 0) this.shootCooldown -= dt;
      if (this.slumpTimer > 0) this.slumpTimer -= dt;
      if (this.nudgeActiveTimer > 0) this.nudgeActiveTimer -= dt;
      if (this.shakeTimer > 0) this.shakeTimer -= dt;

      const aimSpeed = 1.85;
      if (this.keys.left) this.aimAngle = Math.max(-Math.PI + 0.22, this.aimAngle - aimSpeed * dt);
      if (this.keys.right) this.aimAngle = Math.min(-0.22, this.aimAngle + aimSpeed * dt);

      const wave = this._getWave();
      if (wave !== this.lastWave) {
        this.lastWave = wave;
        const wave2Msg =
          this.abVariant === 'B'
            ? 'Spot it @ Amul Shop: Mom Makhana (+100)!'
            : 'Mom Makhana: Light roasted (+100)!';
        const wave3Msg =
          this.abVariant === 'B'
            ? 'Final 5 picks — Find Mom Makhana @ Amul!'
            : 'Final 5 picks — Mom Makhana combos 2x!';
        const msg = wave === 2 ? wave2Msg : wave3Msg;
        if (this.callbacks.onNudge) {
          this.callbacks.onNudge(msg, true);
          this.nudgeActiveTimer = 4.5;
        }
      }

      const baseSpeed = wave === 1 ? 15 : wave === 2 ? 20 : 25;
      const slumpMult = this.slumpTimer > 0 ? 1.3 : 1.0;
      const fallVy = baseSpeed * slumpMult;

      let minY = Infinity;
      for (const b of this.bubbles) {
        b.y += fallVy * dt;
        b.x = b.baseX + Math.sin(now * 0.0022 + b.phase) * 3;
        if (b.y < minY) minY = b.y;
      }

      if (this.bubbles.length === 0 || minY > 92) {
        this._spawnRow(28);
      }

      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        if (this.bubbles[i].y + this.bubbles[i].r >= DANGER_Y) {
          const lost = this.bubbles.splice(i, 1)[0];
          this._spawnParticles(lost.x, lost.y, '#94A3B8', 8);
          this.streak = 1;
          this.shakeTimer = 0.14;
        }
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 8) p.trail.shift();

        const steps = 3;
        let hit = false;
        for (let s = 0; s < steps; s++) {
          p.x += (p.vx * dt) / steps;
          p.y += (p.vy * dt) / steps;

          if (p.x - p.r <= 6) {
            p.x = 6 + p.r;
            p.vx = Math.abs(p.vx);
            p.bounces += 1;
            global.MomAudio.playBounce();
          } else if (p.x + p.r >= LOGICAL_W - 6) {
            p.x = LOGICAL_W - 6 - p.r;
            p.vx = -Math.abs(p.vx);
            p.bounces += 1;
            global.MomAudio.playBounce();
          }

          for (let j = 0; j < this.bubbles.length; j++) {
            const b = this.bubbles[j];
            const dx = p.x - b.x;
            const dy = p.y - b.y;
            if (dx * dx + dy * dy <= (p.r + b.r) * (p.r + b.r)) {
              this._handleBubbleHit(b, p, now);
              this.projectiles.splice(i, 1);
              hit = true;
              break;
            }
          }
          if (hit) break;
        }

        if (!hit && p.y < -20) {
          this.projectiles.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 42 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += 240 * dt;
        sw.life -= dt;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      this._notifyHud();
    }

    _hasDirectLineJunk() {
      return this.bubbles.some((b) => {
        if (b.snack.tier !== 'junk') return false;
        return b.y >= DANGER_Y * 0.45 || Math.abs(b.x - SHOOTER_X) < 110;
      });
    }

    _handleBubbleHit(target, projectile, now) {
      const snack = target.snack;
      const wave = this._getWave();
      const reactionMs = now - this.lastShotAtMs;
      this.lastShotAtMs = now;
      this.picksUsed += 1;

      const easyJunkAvailable = this._hasDirectLineJunk();
      const makhanaAvailable = this.bubbles.some((b) => b.snack.tier === 'hero_makhana');
      const heightRatio = Math.max(0, Math.min(1, target.y / DANGER_Y));
      const nudgeActive = this.nudgeActiveTimer > 0;

      this.bubbles = this.bubbles.filter((b) => b.id !== target.id);

      let chainCount = 1;
      let earned = 50;

      if (wave === 1) {
        earned = 50;
        this._spawnParticles(target.x, target.y, snack.ringColor, 12);
        global.MomAudio.playHealthyPop();
        this.floatingTexts.push({
          x: target.x,
          y: target.y - 10,
          text: `+50 ${snack.shortName}`,
          color: '#1F1712',
          life: 0.85,
          maxLife: 0.85,
        });
      } else if (snack.tier === 'hero_makhana') {
        this.streak = Math.min(5, this.streak + 1);
        this.peakStreak = Math.max(this.peakStreak, this.streak);
        this.slumpTimer = 0;

        const chainTargets = this.bubbles.filter((b) => {
          if (b.snack.tier !== 'hero_makhana') return false;
          return Math.hypot(b.x - target.x, b.y - target.y) <= 92;
        });

        for (const extra of chainTargets) {
          this.bubbles = this.bubbles.filter((b) => b.id !== extra.id);
          this._spawnParticles(extra.x, extra.y, '#F59E0B', 14);
          chainCount += 1;
        }

        for (const b of this.bubbles) {
          b.y = Math.max(20, b.y - 12);
        }

        const waveBonus = wave === 3 ? 1.25 : 1;
        earned = Math.round(snack.points * chainCount * (1 + (this.streak - 1) * 0.25) * waveBonus);
        this.shockwaves.push({ x: target.x, y: target.y, r: BUBBLE_R, maxLife: 0.45, life: 0.45, color: '#F59E0B' });
        this._spawnParticles(target.x, target.y, '#F59E0B', 18);
        global.MomAudio.playMakhanaCrunch(this.streak);

        this.floatingTexts.push({
          x: target.x,
          y: target.y - 10,
          text: chainCount > 1 ? `+${earned} x${chainCount}!` : `+${earned} Mom!`,
          color: '#B45309',
          life: 1.0,
          maxLife: 1.0,
        });
      } else if (snack.tier === 'healthy_alt' || snack.tier === 'healthy') {
        this.streak = Math.min(4, this.streak + 1);
        this.peakStreak = Math.max(this.peakStreak, this.streak);
        earned = Math.round(snack.points * (1 + (this.streak - 1) * 0.15));
        this._spawnParticles(target.x, target.y, snack.ringColor, 14);
        global.MomAudio.playHealthyPop();

        this.floatingTexts.push({
          x: target.x,
          y: target.y - 10,
          text: `+${earned} ${snack.shortName}`,
          color: '#047857',
          life: 0.9,
          maxLife: 0.9,
        });
      } else {
        this.streak = 1;
        this.slumpTimer = 2.4;
        this.nudgeActiveTimer = 5.0;
        earned = snack.points;
        this._spawnParticles(target.x, target.y, '#F43F5E', 12);
        global.MomAudio.playJunkPop();

        this.floatingTexts.push({
          x: target.x,
          y: target.y - 10,
          text: `+${earned}`,
          color: '#BE123C',
          life: 0.85,
          maxLife: 0.85,
        });

        if (this.callbacks.onNudge) {
          const msg =
            this.abVariant === 'B'
              ? 'Heavy bite — Mom Makhana is @ Amul Shop!'
              : 'Heavy bite — try roasted Mom Makhana!';
          this.callbacks.onNudge(msg, false);
        }
      }

      this.score += earned;

      global.MomTelemetry.recordChoice({
        elapsedMs: this.elapsedSec * 1000,
        wave,
        snackId: snack.id,
        tier: snack.tier,
        category: snack.category,
        points: earned,
        reactionMs,
        aimAngle: projectile.aimAngle,
        heightRatio,
        usedBankShot: projectile.bounces > 0,
        easyJunkAvailable,
        makhanaAvailable,
        nudgeActive,
        chainCount,
      });
    }

    _spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 170;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          r: 2.5 + Math.random() * 3.5,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
        });
      }
    }

    _traceAimRay() {
      const maxBounces = this.streak >= 3 ? 2 : 1;
      let x = SHOOTER_X + Math.cos(this.aimAngle) * 26;
      let y = SHOOTER_Y + Math.sin(this.aimAngle) * 26;
      let vx = Math.cos(this.aimAngle);
      let vy = Math.sin(this.aimAngle);

      const points = [{ x, y }];
      let bounces = 0;
      let hitBubble = null;
      const step = 6;

      for (let iter = 0; iter < 150; iter++) {
        x += vx * step;
        y += vy * step;

        if (x - ORB_R <= 6) {
          x = 6 + ORB_R;
          vx = Math.abs(vx);
          points.push({ x, y });
          bounces += 1;
          if (bounces > maxBounces) break;
        } else if (x + ORB_R >= LOGICAL_W - 6) {
          x = LOGICAL_W - 6 - ORB_R;
          vx = -Math.abs(vx);
          points.push({ x, y });
          bounces += 1;
          if (bounces > maxBounces) break;
        }

        for (const b of this.bubbles) {
          const dx = x - b.x;
          const dy = y - b.y;
          if (dx * dx + dy * dy <= (ORB_R + b.r) * (ORB_R + b.r)) {
            hitBubble = b;
            break;
          }
        }
        if (hitBubble || y < 10) {
          points.push({ x, y });
          break;
        }
      }

      if (points[points.length - 1].x !== x || points[points.length - 1].y !== y) {
        points.push({ x, y });
      }

      return { points, hitBubble };
    }

    render(now) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      if (this.shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
      }

      const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      grad.addColorStop(0, '#FFFDF9');
      grad.addColorStop(0.65, '#FFF5E6');
      grad.addColorStop(1, this.slumpTimer > 0 ? '#FFE4E6' : '#FDE6C4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      ctx.strokeStyle = 'rgba(217, 119, 6, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(6, LOGICAL_H);
      ctx.moveTo(LOGICAL_W - 6, 0);
      ctx.lineTo(LOGICAL_W - 6, LOGICAL_H);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, DANGER_Y);
      ctx.lineTo(LOGICAL_W - 14, DANGER_Y);
      ctx.stroke();
      ctx.restore();

      const { points, hitBubble } = this._traceAimRay();
      if (this.running) {
        ctx.save();
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = this.streak >= 3 ? 'rgba(245, 158, 11, 0.85)' : 'rgba(120, 74, 34, 0.48)';
        ctx.lineWidth = this.streak >= 3 ? 3 : 2.2;
        ctx.beginPath();
        points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      for (const sw of this.shockwaves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife) * 0.65;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const b of this.bubbles) {
        const isTargeted = hitBubble && hitBubble.id === b.id;
        this._drawSnackBubble(ctx, b, isTargeted, now);
      }

      if (this.running && hitBubble) {
        const s = hitBubble.snack;
        const ptsLabel = this._getWave() === 1 ? '+50' : `+${s.points}`;
        const label = `${s.shortName} (${ptsLabel})`;
        ctx.save();
        ctx.font = '800 11px sans-serif';
        const tw = ctx.measureText(label).width + 16;
        const px = Math.max(tw / 2 + 10, Math.min(LOGICAL_W - tw / 2 - 10, hitBubble.x));
        const py = Math.max(24, hitBubble.y - (hitBubble.r + 14));
        ctx.fillStyle = this._getWave() > 1 && s.tier === 'hero_makhana' ? '#B45309' : '#1F1712';
        ctx.beginPath();
        ctx.roundRect(px - tw / 2, py - 11, tw, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px, py - 1);
        ctx.restore();
      }

      for (const p of this.projectiles) {
        p.trail.forEach((tr, idx) => {
          ctx.save();
          ctx.globalAlpha = ((idx + 1) / p.trail.length) * 0.35;
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, p.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        ctx.save();
        ctx.fillStyle = '#EA580C';
        ctx.strokeStyle = '#FFFBEB';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const ft of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      this._drawShooter(ctx);
      ctx.restore();
    }

    _drawSnackBubble(ctx, b, isTargeted, now) {
      const s = b.snack;
      const wave = this._getWave();
      const pulse = Math.sin(now * 0.006 + b.phase) * 0.5 + 0.5;

      ctx.save();

      if (wave > 1 && s.tier === 'hero_makhana') {
        ctx.fillStyle = s.glowColor;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 5 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.isBait) {
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 3 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(31, 23, 18, 0.14)';
      ctx.beginPath();
      ctx.arc(b.x, b.y + 3, b.r, 0, Math.PI * 2);
      ctx.fill();

      const bGrad = ctx.createRadialGradient(
        b.x - b.r * 0.3,
        b.y - b.r * 0.35,
        b.r * 0.15,
        b.x,
        b.y,
        b.r
      );
      bGrad.addColorStop(0, s.bubbleGradTop || '#FFFFFF');
      bGrad.addColorStop(1, s.bubbleBg);

      ctx.fillStyle = bGrad;
      ctx.strokeStyle = isTargeted ? '#1F1712' : s.ringColor;
      ctx.lineWidth = isTargeted ? 3.5 : 2.6;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(b.x - b.r * 0.34, b.y - b.r * 0.38, b.r * 0.24, b.r * 0.11, -0.6, 0, Math.PI * 2);
      ctx.fill();

      s.draw(ctx, b.x, b.y, b.r);

      // Variant B visibility cue: "@ AMUL" tag on Mom Makhana in Waves 2-3
      if (wave > 1 && s.tier === 'hero_makhana' && this.abVariant === 'B') {
        ctx.fillStyle = '#1F1712';
        ctx.beginPath();
        ctx.roundRect(b.x - 20, b.y - b.r - 6, 40, 12, 6);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.font = '900 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('@ AMUL', b.x, b.y - b.r);
      }

      ctx.restore();
    }

    _drawShooter(ctx) {
      ctx.save();
      ctx.translate(SHOOTER_X, SHOOTER_Y);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(this.aimAngle + Math.PI / 2);
      ctx.fillStyle = '#1F1712';
      ctx.beginPath();
      ctx.roundRect(-8, -34, 16, 30, 7);
      ctx.fill();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(-5, -31, 10, 12, 4);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = this.shootCooldown > 0.15 ? '#94A3B8' : this.streak >= 3 ? '#F59E0B' : '#EA580C';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _notifyHud() {
      const picksLeft = Math.max(0, MAX_PICKS - this.picksUsed);
      if (this.callbacks.onHud) {
        this.callbacks.onHud({
          score: this.score,
          picksLeft,
          progressPct: (picksLeft / MAX_PICKS) * 100,
          wave: this._getWave(),
          streak: this.streak,
        });
      }
    }

    _finish() {
      this.stop();
      this._notifyHud();
      const summary = global.MomTelemetry.finishSession(this.score, this.peakStreak);
      if (this.callbacks.onGameOver) {
        this.callbacks.onGameOver(summary);
      }
    }
  }

  global.CrunchChoiceGame = CrunchChoiceGame;
})(window);
