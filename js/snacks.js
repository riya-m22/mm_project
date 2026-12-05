(function (global) {
  'use strict';

  const TIER_INFO = {
    hero_makhana: {
      label: 'Mom Makhana',
      color: '#F59E0B',
      bg: '#FFFBEB',
      ring: '#D97706',
    },
    junk: {
      label: 'Deep Fried Chips',
      color: '#78716C',
      bg: '#E7E5E4',
      ring: '#57534E',
    },
  };

  function drawBottomPill(ctx, r, text, bgColor, textColor) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(-r * 0.84, r * 0.34, r * 1.68, r * 0.42, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = textColor || '#FFFFFF';
    ctx.font = '900 8px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, r * 0.56);
    ctx.restore();
  }

  const SNACKS = [
    {
      id: 'mom_makhana',
      name: 'Mom Makhana',
      shortName: 'Mom Makhana',
      tier: 'hero_makhana',
      category: 'makhana',
      bubbleBg: '#FCD34D',
      bubbleGradTop: '#FFFBEB',
      ringColor: '#D97706',
      glowColor: 'rgba(245, 158, 11, 0.58)',
      draw(ctx, x, y, r, now) {
        ctx.save();
        ctx.translate(x, y);

        // Fresh sparkle dots around Mom Makhana
        const t = (now || 0) * 0.004;
        ctx.fillStyle = '#FFFBEB';
        for (let i = 0; i < 3; i++) {
          const a = t + i * 2.1;
          const sx = Math.cos(a) * (r + 5);
          const sy = Math.sin(a) * (r + 5);
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp "MOM" badge
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.roundRect(-15, -r * 0.88, 30, 11, 5);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '900 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MOM', 0, -r * 0.88 + 5.8);

        // Bright, fluffy popped lotus seed puffs
        const puffs = [
          { px: -r * 0.25, py: -r * 0.08, pr: r * 0.27 },
          { px: r * 0.25, py: -r * 0.08, pr: r * 0.26 },
          { px: 0, py: r * 0.09, pr: r * 0.31 },
        ];
        for (const p of puffs) {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.px, p.py, p.pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(p.px - p.pr * 0.15, p.py - p.pr * 0.1, p.pr * 0.42, 0.4, 2.3);
          ctx.stroke();
        }

        drawBottomPill(ctx, r, 'MAKHANA', '#B45309', '#FFFFFF');
        ctx.restore();
      },
    },
    {
      id: 'fried_chips',
      name: 'Deep Fried Chips',
      shortName: 'Greasy Chips',
      tier: 'junk',
      category: 'chips',
      // Deliberately murky, greasy, unappealing palette
      bubbleBg: '#A89F91',
      bubbleGradTop: '#D6CFC2',
      ringColor: '#57534E',
      glowColor: 'rgba(87, 83, 78, 0.25)',
      draw(ctx, x, y, r, now) {
        ctx.save();
        ctx.translate(x, y - 2);

        // Murky wavy grease/stink lines rising from top
        const sway = Math.sin((now || 0) * 0.008) * 2;
        ctx.strokeStyle = '#65A30D';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (const ox of [-9, 0, 9]) {
          ctx.beginPath();
          ctx.moveTo(ox, -r * 0.46);
          ctx.quadraticCurveTo(ox + sway, -r * 0.62, ox - sway, -r * 0.78);
          ctx.stroke();
        }

        // Crumpled, oily stained chip bag (tilted awkwardly)
        ctx.save();
        ctx.rotate(-0.14);
        ctx.fillStyle = '#7C2D12';
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-r * 0.38, -r * 0.42, r * 0.76, r * 0.74, 4);
        ctx.fill();
        ctx.stroke();

        // Dark grease splotches on bag
        ctx.fillStyle = 'rgba(28, 25, 23, 0.42)';
        ctx.beginPath();
        ctx.arc(-6, -4, 6, 0, Math.PI * 2);
        ctx.arc(7, 5, 5, 0, Math.PI * 2);
        ctx.fill();

        // Oily yellow-brown "OIL" warning circle
        ctx.fillStyle = '#A16207';
        ctx.beginPath();
        ctx.arc(0, -2, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OIL', 0, -2);
        ctx.restore();

        // Greasy oil drips at bottom of bag
        ctx.fillStyle = '#CA8A04';
        ctx.beginPath();
        ctx.arc(-8, r * 0.28, 2.8, 0, Math.PI * 2);
        ctx.arc(6, r * 0.31, 2.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(0, 2);
        drawBottomPill(ctx, r, 'FRIED OIL', '#44403C', '#E7E5E4');
        ctx.restore();
      },
    },
  ];

  const SNACK_BY_ID = Object.fromEntries(SNACKS.map((s) => [s.id, s]));

  function computePersonaAndSnackMatch(summary) {
    const makhanaPct = summary.makhanaSharePct;
    const chipsPct = summary.chipsSharePct;

    let persona = {
      tag: 'SNACK RESULT',
      name: 'Balanced Picker',
      desc: `You caught Mom Makhana ${makhanaPct}% of the time vs Deep Fried Chips (${chipsPct}%).`,
    };

    if (makhanaPct >= 65) {
      persona = {
        tag: 'SMART CATCHER',
        name: 'Mom Makhana Chooser',
        desc: `You dodged the greasy fried chips and caught Mom Makhana ${makhanaPct}% of the time!`,
      };
    } else if (chipsPct >= 60) {
      persona = {
        tag: 'CHIPS CATCHER',
        name: 'Fried Chips Grabber',
        desc: `Fried chips made up ${chipsPct}% of your catches.`,
      };
    }

    return {
      persona,
      snackMatch: {
        title: 'Mom Makhana is stocked at our campus Amul Shop',
        why: 'Light, clean, and right on campus — just tucked away on the shelf unless you look for it.',
      },
    };
  }

  global.MomSnacks = {
    SNACKS,
    SNACK_BY_ID,
    TIER_INFO,
    computePersonaAndSnackMatch,
  };
})(window);
