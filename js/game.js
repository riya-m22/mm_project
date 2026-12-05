(function (global) {
  'use strict';

  const LOGICAL_W = 440;
  const LOGICAL_H = 600;
  const BASKET_Y = 538;
  const BASKET_W = 80;
  const BASKET_H = 34;
  const MAX_CATCHES = 12;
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

      this.basketX = LOGICAL_W / 2;
      this.targetBasketX = LOGICAL_W / 2;
      this.keys = { left: false, right: false };

      this.resetState();
      this._bindEvents();
      this.render(0);
    }

    resetState() {
      this.elapsedSec = 0;
      this.catchesCount = 0;
      this.items = [];
      this.particles = [];
      this.floatingTexts = [];
      this.shockwaves = [];

      this.spawnTimer = 0.25;
      this.nudgeActiveTimer = 0;
      this.lastCatchAtMs = 0;
      this.wobbleTimer = 0;
      this.lastWave = 1;
      this.pairIndex = 0;
      this.basketX = LOGICAL_W / 2;
      this.targetBasketX = LOGICAL_W / 2;
    }

    start(respondentTag) {
      this.resetState();
      this.running = true;
      this.lastFrameTime = performance.now();
      this.lastCatchAtMs = this.lastFrameTime;

      const sess = global.MomTelemetry.startSession(respondentTag);
      this.abVariant = sess.abVariant;

      // Immediate opening choice pair
      this._spawnChoicePair();

      if (this.callbacks.onNudge) {
        this.callbacks.onNudge('Slide basket to catch the snack you want!', false);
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

    _getLevel() {
      if (this.catchesCount < 4) return 1;
      if (this.catchesCount < 8) return 2;
      return 3;
    }

    _spawnChoicePair() {
      const level = this._getLevel();
      const byId = global.MomSnacks.SNACK_BY_ID;

      const laneCenters = [68, 152, 236, 320, 382];
      const idxA = Math.floor(Math.random() * laneCenters.length);
      let idxB = Math.floor(Math.random() * laneCenters.length);
      while (Math.abs(idxB - idxA) < 2) {
        idxB = (idxA + 2) % laneCenters.length;
      }

      const makhanaX = laneCenters[idxA];
      const chipsX = laneCenters[idxB];
      const baseVy = level === 1 ? 135 : level === 2 ? 170 : 210;

      // Makhana: glowing, clean, crisp
      this.items.push({
        id: 'i_' + Date.now() + '_m_' + Math.random().toString(36).slice(2, 5),
        x: makhanaX,
        baseX: makhanaX,
        y: -26,
        vy: baseVy + Math.random() * 18,
        r: level >= 2 && this.abVariant === 'B' ? 32 : 29,
        snack: byId.mom_makhana,
        phase: Math.random() * Math.PI * 2,
      });

      // Chips: slightly staggered vertically
      this.items.push({
        id: 'i_' + Date.now() + '_c_' + Math.random().toString(36).slice(2, 5),
        x: chipsX,
        baseX: chipsX,
        y: -62,
        vy: baseVy + 15 + Math.random() * 20,
        r: 29,
        snack: byId.fried_chips,
        phase: Math.random() * Math.PI * 2,
      });

      // Level 3: extra Chips item on alternate spawns
      if (level === 3 && this.pairIndex % 2 === 1) {
        const idxC = laneCenters.findIndex((_, i) => i !== idxA && i !== idxB);
        if (idxC >= 0) {
          this.items.push({
            id: 'i_' + Date.now() + '_c2_' + Math.random().toString(36).slice(2, 5),
            x: laneCenters[idxC],
            baseX: laneCenters[idxC],
            y: -108,
            vy: baseVy + 22,
            r: 28,
            snack: byId.fried_chips,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }

      this.pairIndex += 1;
    }

    _bindEvents() {
      const moveToClientX = (clientX) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width) return;
        const x = ((clientX - rect.left) / rect.width) * LOGICAL_W;
        const pad = BASKET_W / 2 + 8;
        this.targetBasketX = Math.max(pad, Math.min(LOGICAL_W - pad, x));
      };

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.running) return;
        moveToClientX(e.clientX);
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.running) return;
        moveToClientX(e.clientX);
      });

      global.addEventListener('keydown', (e) => {
        if (!this.running) return;
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          this.keys.left = true;
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          this.keys.right = true;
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

    _loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this._update(dt, now);
      this.render(now);

      if (this.catchesCount >= MAX_CATCHES || this.elapsedSec >= MAX_SECONDS) {
        this._finish();
        return;
      }

      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    _update(dt, now) {
      this.elapsedSec = Math.min(MAX_SECONDS, this.elapsedSec + dt);
      if (this.nudgeActiveTimer > 0) this.nudgeActiveTimer -= dt;
      if (this.wobbleTimer > 0) this.wobbleTimer -= dt;

      // Smooth keyboard + pointer movement
      const keySpeed = 520;
      const pad = BASKET_W / 2 + 8;
      if (this.keys.left) this.targetBasketX = Math.max(pad, this.targetBasketX - keySpeed * dt);
      if (this.keys.right) this.targetBasketX = Math.min(LOGICAL_W - pad, this.targetBasketX + keySpeed * dt);
      this.basketX += (this.targetBasketX - this.basketX) * Math.min(1, dt * 20);

      const level = this._getLevel();
      if (level !== this.lastWave) {
        this.lastWave = level;
        let msg = `Level ${level}!`;
        if (level === 2) {
          msg = this.abVariant === 'B' ? '📍 Level 2 — Find Makhana @ Amul Shop!' : 'Level 2 — Slightly faster!';
        } else if (level === 3) {
          msg = this.abVariant === 'B' ? '📍 Level 3 — Final 4 @ Amul Shop!' : 'Level 3 — Final 4 catches!';
        }
        if (this.callbacks.onNudge) {
          this.callbacks.onNudge(msg, this.abVariant === 'B');
          this.nudgeActiveTimer = 5.0;
        }
      }

      // Spawn new falling snack pairs at a comfortable rhythm
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.items.length < 7) {
        this._spawnChoicePair();
        this.spawnTimer = level === 1 ? 1.45 : level === 2 ? 1.25 : 1.05;
      }

      // Update falling items & check basket catch
      const catchTop = BASKET_Y - 14;
      const catchBottom = BASKET_Y + 18;
      const catchHalfW = BASKET_W / 2 + 4;
      const swayAmp = level === 1 ? 8 : level === 2 ? 11 : 14;

      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.y += it.vy * dt;
        it.x = it.baseX + Math.sin(now * 0.0032 + it.phase) * swayAmp;

        // Check basket catch
        if (
          it.y + it.r * 0.55 >= catchTop &&
          it.y - it.r * 0.4 <= catchBottom &&
          Math.abs(it.x - this.basketX) <= catchHalfW
        ) {
          this._handleCatch(it, now);
          this.items.splice(i, 1);
          continue;
        }

        // Remove if missed past bottom (not counted as a choice)
        if (it.y - it.r > LOGICAL_H + 10) {
          this.items.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 220 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 48 * dt;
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

    _handleCatch(item, now) {
      const snack = item.snack;
      const level = this._getLevel();
      const reactionMs = now - this.lastCatchAtMs;
      this.lastCatchAtMs = now;
      this.catchesCount += 1;

      const makhanaOnScreen = this.items.some((other) => other.id !== item.id && other.snack.tier === 'hero_makhana');

      if (snack.tier === 'hero_makhana') {
        this.shockwaves.push({
          x: this.basketX,
          y: BASKET_Y - 6,
          r: 22,
          maxLife: 0.42,
          life: 0.42,
          color: '#F59E0B',
        });
        this._spawnParticles(item.x, BASKET_Y - 10, '#F59E0B', 16);
        global.MomAudio.playMakhanaCrunch(2);
        this.floatingTexts.push({
          x: this.basketX,
          y: BASKET_Y - 26,
          text: 'Makhana ✓',
          color: '#B45309',
          life: 0.95,
          maxLife: 0.95,
        });
      } else {
        this.wobbleTimer = 0.28;
        this._spawnParticles(item.x, BASKET_Y - 10, '#78716C', 14);
        global.MomAudio.playJunkPop();
        this.floatingTexts.push({
          x: this.basketX,
          y: BASKET_Y - 26,
          text: 'Chips ✓',
          color: '#57534E',
          life: 0.95,
          maxLife: 0.95,
        });
      }

      global.MomTelemetry.recordChoice({
        elapsedMs: this.elapsedSec * 1000,
        wave: level,
        snackId: snack.id,
        tier: snack.tier,
        category: snack.category,
        calories: snack.calories,
        reactionMs,
        basketX: this.basketX,
        makhanaAvailable: makhanaOnScreen || snack.tier === 'hero_makhana',
        nudgeActive: this.nudgeActiveTimer > 0,
      });
    }

    _spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI + Math.random() * Math.PI;
        const speed = 70 + Math.random() * 170;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          r: 2.5 + Math.random() * 3.5,
          color,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.68,
        });
      }
    }

    render(now) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      grad.addColorStop(0, '#FFFDF9');
      grad.addColorStop(0.7, '#FFF5E6');
      grad.addColorStop(1, '#FDE6C4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle guide lanes
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.08)';
      ctx.lineWidth = 1;
      for (const lx of [110, 220, 330]) {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, LOGICAL_H);
        ctx.stroke();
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

      for (const it of this.items) {
        this._drawFallingItem(ctx, it, now);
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

      this._drawBasket(ctx);

      for (const ft of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawFallingItem(ctx, it, now) {
      const s = it.snack;
      const level = this._getLevel();
      const pulse = Math.sin(now * 0.006 + it.phase) * 0.5 + 0.5;

      ctx.save();

      if (s.tier === 'hero_makhana') {
        // Warm golden appetizing aura around Mom Makhana
        ctx.fillStyle = s.glowColor;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r + 5 + pulse * 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Dull grimy shadow ring around ugly chips
        ctx.strokeStyle = 'rgba(87, 83, 78, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = s.tier === 'hero_makhana' ? 'rgba(180, 83, 9, 0.16)' : 'rgba(28, 25, 23, 0.2)';
      ctx.beginPath();
      ctx.arc(it.x, it.y + 3, it.r, 0, Math.PI * 2);
      ctx.fill();

      const bGrad = ctx.createRadialGradient(
        it.x - it.r * 0.3,
        it.y - it.r * 0.35,
        it.r * 0.15,
        it.x,
        it.y,
        it.r
      );
      bGrad.addColorStop(0, s.bubbleGradTop || '#FFFFFF');
      bGrad.addColorStop(1, s.bubbleBg);

      ctx.fillStyle = bGrad;
      ctx.strokeStyle = s.ringColor;
      ctx.lineWidth = s.tier === 'hero_makhana' ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (s.tier === 'hero_makhana') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.ellipse(it.x - it.r * 0.34, it.y - it.r * 0.38, it.r * 0.24, it.r * 0.11, -0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      s.draw(ctx, it.x, it.y, it.r, now);

      // Variant B visibility cue in Levels 2-3
      if (level >= 2 && s.tier === 'hero_makhana' && this.abVariant === 'B') {
        ctx.fillStyle = '#1F1712';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(it.x - 31, it.y - it.r - 8, 62, 14, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE68A';
        ctx.font = '900 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('@ AMUL SHOP', it.x, it.y - it.r - 1);
      }

      ctx.restore();
    }

    _drawBasket(ctx) {
      const wobble = this.wobbleTimer > 0 ? Math.sin(this.wobbleTimer * 45) * 0.08 : 0;

      ctx.save();
      ctx.translate(this.basketX, BASKET_Y);
      ctx.rotate(wobble);

      ctx.fillStyle = 'rgba(120, 53, 15, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, BASKET_H / 2 + 8, BASKET_W * 0.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const topHalf = BASKET_W / 2;
      const botHalf = BASKET_W * 0.36;
      const halfH = BASKET_H / 2;

      const grad = ctx.createLinearGradient(0, -halfH, 0, halfH);
      grad.addColorStop(0, '#F59E0B');
      grad.addColorStop(0.5, '#D97706');
      grad.addColorStop(1, '#92400E');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-topHalf, -halfH);
      ctx.lineTo(topHalf, -halfH);
      ctx.lineTo(botHalf, halfH);
      ctx.lineTo(-botHalf, halfH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Criss-cross woven rattan texture clipped to bowl body
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.28)';
      ctx.lineWidth = 2;
      for (let x = -topHalf - 16; x <= topHalf + 16; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, -halfH);
        ctx.lineTo(x + 14, halfH);
        ctx.moveTo(x + 14, -halfH);
        ctx.lineTo(x, halfH);
        ctx.stroke();
      }
      ctx.restore();

      // Woven highlight rim
      const rimGrad = ctx.createLinearGradient(0, -halfH - 6, 0, -halfH + 5);
      rimGrad.addColorStop(0, '#FFFBEB');
      rimGrad.addColorStop(1, '#FCD34D');
      ctx.fillStyle = rimGrad;
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-topHalf - 5, -halfH - 6, BASKET_W + 10, 11, 6);
      ctx.fill();
      ctx.stroke();

      // Label badge
      ctx.fillStyle = 'rgba(120, 53, 15, 0.85)';
      ctx.beginPath();
      ctx.roundRect(-30, -2, 60, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.font = '900 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MY BOWL', 0, 5.5);

      ctx.restore();
    }

    _notifyHud() {
      const catchesLeft = Math.max(0, MAX_CATCHES - this.catchesCount);
      const level = this._getLevel();
      if (this.callbacks.onHud) {
        this.callbacks.onHud({
          picksUsed: this.catchesCount,
          maxPicks: MAX_CATCHES,
          picksLeft: catchesLeft,
          progressPct: (catchesLeft / MAX_CATCHES) * 100,
          level,
          moment:
            level === 1
              ? 'Warm-Up'
              : this.abVariant === 'B'
                ? '@ Amul Shop'
                : level === 2
                  ? 'Picking Up'
                  : 'Final 4',
        });
      }
    }

    _finish() {
      this.stop();
      this._notifyHud();
      const summary = global.MomTelemetry.finishSession();
      if (this.callbacks.onGameOver) {
        this.callbacks.onGameOver(summary);
      }
    }
  }

  global.CrunchChoiceGame = CrunchChoiceGame;
})(window);
