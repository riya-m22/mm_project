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
      color: '#DC2626',
      bg: '#FFF1F2',
      ring: '#BE123C',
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
      id: 'fried_chips',
      name: 'Deep Fried Chips',
      shortName: 'Fried Chips',
      tier: 'junk',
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
        ctx.arc(0, -r * 0.05, r * 0.23, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#991B1B';
        ctx.font = '900 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('FRIED', 0, -r * 0.05);

        ctx.translate(0, 3);
        drawBottomPill(ctx, r, 'CHIPS', '#BE123C');
        ctx.restore();
      },
    },
  ];

  const SNACK_BY_ID = Object.fromEntries(SNACKS.map((s) => [s.id, s]));

  function computePersonaAndSnackMatch(summary) {
    const makhanaPct = summary.makhanaSharePct;
    const chipsPct = summary.chipsSharePct;

    let persona = {
      tag: 'BALANCED PICKER',
      name: 'Split Snacker',
      desc: `You split your picks: Mom Makhana (${makhanaPct}%) vs Deep Fried Chips (${chipsPct}%).`,
    };

    if (makhanaPct >= 60) {
      persona = {
        tag: 'MAKHANA PICKER',
        name: 'Mom Makhana Chooser',
        desc: `You picked Mom Makhana ${makhanaPct}% of the time over deep fried chips.`,
      };
    } else if (chipsPct >= 60) {
      persona = {
        tag: 'CHIPS CRAVER',
        name: 'Deep Fried Chips Picker',
        desc: `Deep fried chips grabbed ${chipsPct}% of your picks — just like on a busy shelf.`,
      };
    }

    return {
      persona,
      snackMatch: {
        title: 'Mom Makhana is stocked at our campus Amul Shop',
        why: 'It sits tucked away on the shelf — easy to miss unless you look for it.',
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
