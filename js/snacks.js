(function (global) {
  'use strict';

  const TIER_INFO = {
    hero_makhana: {
      label: 'Mom Makhana',
      color: '#F59E0B',
      bg: '#FFFBEB',
      ring: '#D97706',
    },
    healthy_alt: {
      label: 'Roasted Nuts',
      color: '#10B981',
      bg: '#ECFDF5',
      ring: '#059669',
    },
    healthy: {
      label: 'Fresh Fruit',
      color: '#0EA5E9',
      bg: '#F0F9FF',
      ring: '#0284C7',
    },
    junk: {
      label: 'Fried & Sweet',
      color: '#F43F5E',
      bg: '#FFF1F2',
      ring: '#E11D48',
    },
  };

  function drawBottomPill(ctx, r, text, bgColor) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(-r * 0.82, r * 0.34, r * 1.64, r * 0.42, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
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
      points: 100,
      category: 'makhana',
      bubbleBg: '#FCD34D',
      bubbleGradTop: '#FFFBEB',
      ringColor: '#D97706',
      glowColor: 'rgba(245, 158, 11, 0.5)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y);

        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.roundRect(-15, -r * 0.88, 30, 11, 5);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '900 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MOM', 0, -r * 0.88 + 5.8);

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

        drawBottomPill(ctx, r, 'MAKHANA', '#B45309');
        ctx.restore();
      },
    },
    {
      id: 'roasted_nuts',
      name: 'Roasted Nuts',
      shortName: 'Nuts',
      tier: 'healthy_alt',
      points: 65,
      category: 'nuts',
      bubbleBg: '#6EE7B7',
      bubbleGradTop: '#ECFDF5',
      ringColor: '#047857',
      glowColor: 'rgba(16, 185, 129, 0.32)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y);

        for (const [ox, oy, rot] of [[-7, -5, -0.45], [7, -2, 0.35]]) {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(rot);
          ctx.fillStyle = '#9A5B25';
          ctx.strokeStyle = '#5C310C';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.24, r * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#D99B66';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.25);
          ctx.lineTo(0, r * 0.25);
          ctx.stroke();
          ctx.restore();
        }

        drawBottomPill(ctx, r, 'NUTS', '#047857');
        ctx.restore();
      },
    },
    {
      id: 'fresh_fruit',
      name: 'Fresh Fruit',
      shortName: 'Fruit',
      tier: 'healthy',
      points: 55,
      category: 'fruit',
      bubbleBg: '#7DD3FC',
      bubbleGradTop: '#F0F9FF',
      ringColor: '#0369A1',
      glowColor: 'rgba(14, 165, 233, 0.28)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y - 3);

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(-r * 0.14, 0, r * 0.3, 0, Math.PI * 2);
        ctx.arc(r * 0.14, 0, r * 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.2, -r * 0.1, 3, 6, -0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.24);
        ctx.lineTo(2, -r * 0.46);
        ctx.stroke();
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(r * 0.2, -r * 0.36, r * 0.19, r * 0.09, -0.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(0, 3);
        drawBottomPill(ctx, r, 'FRUIT', '#0369A1');
        ctx.restore();
      },
    },
    {
      id: 'fried_chips',
      name: 'Fried Chips',
      shortName: 'Chips',
      tier: 'junk',
      points: 10,
      category: 'chips',
      bubbleBg: '#FDA4AF',
      bubbleGradTop: '#FFF1F2',
      ringColor: '#BE123C',
      glowColor: 'rgba(244, 63, 94, 0.35)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y - 3);

        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-r * 0.36, -r * 0.44, r * 0.72, r * 0.76, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(0, -r * 0.05, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#991B1B';
        ctx.font = '900 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('FRY', 0, -r * 0.05);

        ctx.translate(0, 3);
        drawBottomPill(ctx, r, 'CHIPS', '#BE123C');
        ctx.restore();
      },
    },
    {
      id: 'sweet_snacks',
      name: 'Sweet Snacks',
      shortName: 'Sweet',
      tier: 'junk',
      points: 10,
      category: 'sweet',
      bubbleBg: '#F472B6',
      bubbleGradTop: '#FDF2F8',
      ringColor: '#9D174D',
      glowColor: 'rgba(236, 72, 153, 0.36)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y - 3);

        ctx.fillStyle = '#D97706';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#EC4899';
        ctx.beginPath();
        ctx.arc(0, -1.5, r * 0.38, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FDF2F8';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-8, -8, 4, 2);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(4, -7, 4, 2);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(5, 5, 4, 2);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(-7, 5, 4, 2);

        ctx.translate(0, 3);
        drawBottomPill(ctx, r, 'SWEET', '#9D174D');
        ctx.restore();
      },
    },
  ];

  const SNACK_BY_ID = Object.fromEntries(SNACKS.map((s) => [s.id, s]));

  function getSnacksByTier(tier) {
    return SNACKS.filter((s) => s.tier === tier);
  }

  function computePersonaAndSnackMatch(summary) {
    const makhanaPct = summary.makhanaSharePct;
    const healthyOtherPct = (summary.nutsSharePct || 0) + (summary.fruitSharePct || 0);
    const junkPct = summary.junkSharePct;

    let persona = {
      tag: 'BALANCED SNACKER',
      name: 'Smart Explorer',
      desc: `Mom Makhana (${makhanaPct}%) vs other snacks.`,
    };

    if (makhanaPct >= 45) {
      persona = {
        tag: 'MAKHANA PICKER',
        name: 'Mom Makhana Loyalist',
        desc: `Picked Mom Makhana ${makhanaPct}% of the time over chips, sweet & other snacks.`,
      };
    } else if (healthyOtherPct >= 35) {
      persona = {
        tag: 'LIGHT SNACKER',
        name: 'Natural Snack Leaner',
        desc: `Leaned toward nuts & fruit (${healthyOtherPct}%) — Mom Makhana fits that light habit.`,
      };
    } else if (junkPct >= 45) {
      persona = {
        tag: 'IMPULSE SNACKER',
        name: 'Chips & Sweet Craver',
        desc: 'Quick fried & sweet snacks grabbed your attention first.',
      };
    }

    return {
      persona,
      snackMatch: {
        title: 'Find Mom Makhana at the Amul Shop',
        why: 'Stocked on campus right next to regular snacks — easy to miss unless you look for it.',
      },
    };
  }

  global.MomSnacks = {
    SNACKS,
    SNACK_BY_ID,
    TIER_INFO,
    getSnacksByTier,
    computePersonaAndSnackMatch,
  };
})(window);
