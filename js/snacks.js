(function (global) {
  'use strict';

  const TIER_INFO = {
    hero_makhana: {
      label: 'Makhana',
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

  function makeSvgSprite(svgMarkup) {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup.trim());
    return img;
  }

  // Appetizing, fresh, airy popped Makhana illustration
  const MAKHANA_SVG = makeSvgSprite(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="puffGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="65%" stop-color="#FEF3C7"/>
          <stop offset="100%" stop-color="#F59E0B"/>
        </radialGradient>
        <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#34D399"/>
          <stop offset="100%" stop-color="#059669"/>
        </linearGradient>
      </defs>
      <!-- Fresh mint leaves behind puffs -->
      <path d="M28 46 C14 28, 34 16, 48 34 C42 42, 34 46, 28 46 Z" fill="url(#leafGrad)" stroke="#065F46" stroke-width="2"/>
      <path d="M92 44 C106 26, 86 14, 72 32 C78 40, 86 44, 92 44 Z" fill="url(#leafGrad)" stroke="#065F46" stroke-width="2"/>
      <!-- Back left popped lotus puff -->
      <path d="M38 34 C46 28, 56 32, 58 40 C62 46, 56 58, 46 60 C34 62, 26 52, 28 42 C30 36, 34 36, 38 34 Z" fill="url(#puffGrad)" stroke="#B45309" stroke-width="2.2"/>
      <path d="M39 42 Q44 48 48 42" fill="none" stroke="#B45309" stroke-width="2" stroke-linecap="round"/>
      <!-- Back right popped lotus puff -->
      <path d="M80 32 C88 28, 96 34, 94 44 C96 54, 86 62, 74 60 C64 58, 60 46, 66 38 C70 34, 74 34, 80 32 Z" fill="url(#puffGrad)" stroke="#B45309" stroke-width="2.2"/>
      <path d="M74 42 Q79 48 84 42" fill="none" stroke="#B45309" stroke-width="2" stroke-linecap="round"/>
      <!-- Hero front popped makhana -->
      <path d="M58 40 C70 36, 80 44, 80 56 C84 68, 72 78, 58 76 C44 78, 34 68, 38 56 C38 44, 48 40, 58 40 Z" fill="url(#puffGrad)" stroke="#92400E" stroke-width="2.5"/>
      <path d="M50 55 Q58 63 66 55" fill="none" stroke="#92400E" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="52" cy="49" r="2" fill="#D97706"/>
      <circle cx="65" cy="51" r="1.8" fill="#D97706"/>
      <circle cx="58" cy="66" r="1.8" fill="#D97706"/>
      <!-- Crisp sparkles -->
      <path d="M22 68 L24 62 L26 68 L32 70 L26 72 L24 78 L22 72 L16 70 Z" fill="#FFFFFF"/>
      <path d="M96 64 L98 59 L100 64 L105 66 L100 68 L98 73 L96 68 L91 66 Z" fill="#FFFFFF"/>
    </svg>
  `);

  // Visibly ugly, soggy, greasy deep-fried chips illustration
  const CHIPS_SVG = makeSvgSprite(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="oilChipGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#A16207"/>
          <stop offset="55%" stop-color="#78350F"/>
          <stop offset="100%" stop-color="#451A03"/>
        </linearGradient>
      </defs>
      <!-- Rising green stink fumes -->
      <path d="M36 28 Q31 20 37 13 T35 4" fill="none" stroke="#65A30D" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M60 24 Q65 16 59 9 T61 2" fill="none" stroke="#4D7C0F" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M84 28 Q89 20 83 13 T85 4" fill="none" stroke="#65A30D" stroke-width="2.8" stroke-linecap="round"/>
      <!-- Buzzing flies -->
      <circle cx="24" cy="24" r="2.6" fill="#1C1917"/>
      <ellipse cx="21" cy="21" rx="3" ry="1.6" fill="#D6D3D1" transform="rotate(-30 21 21)"/>
      <circle cx="96" cy="26" r="2.6" fill="#1C1917"/>
      <ellipse cx="99" cy="23" rx="3" ry="1.6" fill="#D6D3D1" transform="rotate(30 99 23)"/>
      <!-- Greasy puddle behind chips -->
      <ellipse cx="60" cy="76" rx="36" ry="10" fill="#CA8A04" opacity="0.55"/>
      <!-- Wilted, burnt, jagged fried chips -->
      <path d="M26 52 C22 36, 46 32, 56 44 C64 52, 54 68, 38 66 C28 65, 28 58, 26 52 Z" fill="url(#oilChipGrad)" stroke="#292524" stroke-width="2.2" transform="rotate(-14 42 50)"/>
      <path d="M62 42 C72 30, 96 36, 94 52 C92 66, 70 70, 60 58 C54 50, 58 46, 62 42 Z" fill="url(#oilChipGrad)" stroke="#292524" stroke-width="2.2" transform="rotate(16 76 50)"/>
      <path d="M36 58 C42 46, 78 44, 84 58 C88 70, 68 78, 50 76 C36 74, 32 66, 36 58 Z" fill="#854D0E" stroke="#1C1917" stroke-width="2.4"/>
      <!-- Dark burnt blisters & grease spots -->
      <circle cx="48" cy="58" r="4.5" fill="#1C1917" opacity="0.72"/>
      <circle cx="71" cy="61" r="5" fill="#1C1917" opacity="0.72"/>
      <circle cx="60" cy="52" r="3.2" fill="#451A03" opacity="0.8"/>
      <circle cx="40" cy="46" r="3" fill="#1C1917" opacity="0.65"/>
      <!-- Thick dripping yellow-brown grease drops -->
      <path d="M44 74 C44 82, 38 86, 44 88 C50 86, 44 82, 44 74 Z" fill="#EAB308" stroke="#854D0E" stroke-width="1.4"/>
      <path d="M74 72 C74 81, 68 85, 74 87 C80 85, 74 81, 74 72 Z" fill="#EAB308" stroke="#854D0E" stroke-width="1.4"/>
    </svg>
  `);

  function drawBottomPill(ctx, r, text, bgColor, textColor) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(-r * 0.86, r * 0.38, r * 1.72, r * 0.42, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = textColor || '#FFFFFF';
    ctx.font = '900 8px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, r * 0.6);
    ctx.restore();
  }

  const SNACKS = [
    {
      id: 'mom_makhana',
      name: 'Makhana',
      shortName: 'Makhana',
      tier: 'hero_makhana',
      category: 'makhana',
      calories: 20,
      bubbleBg: '#FDE68A',
      bubbleGradTop: '#FFFFFF',
      ringColor: '#D97706',
      glowColor: 'rgba(245, 158, 11, 0.58)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y);
        if (MAKHANA_SVG.complete && MAKHANA_SVG.naturalWidth > 0) {
          const size = r * 1.85;
          ctx.drawImage(MAKHANA_SVG, -size / 2, -size / 2 - r * 0.1, size, size);
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, -4, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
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
      calories: 45,
      bubbleBg: '#8A8173',
      bubbleGradTop: '#C2B9AA',
      ringColor: '#44403C',
      glowColor: 'rgba(87, 83, 78, 0.28)',
      draw(ctx, x, y, r) {
        ctx.save();
        ctx.translate(x, y);
        if (CHIPS_SVG.complete && CHIPS_SVG.naturalWidth > 0) {
          const size = r * 1.82;
          ctx.drawImage(CHIPS_SVG, -size / 2, -size / 2 - r * 0.1, size, size);
        } else {
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.arc(0, -4, r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        drawBottomPill(ctx, r, 'GREASY CHIPS', '#292524', '#E7E5E4');
        ctx.restore();
      },
    },
  ];

  const SNACK_BY_ID = Object.fromEntries(SNACKS.map((s) => [s.id, s]));

  const MAKHANA_FACTS = [
    'Makhana (popped lotus seeds) is roasted, not deep-fried — giving you crisp crunch with ~55% fewer calories per bite than fried chips.',
    'Harvested from lotus pods and slow-popped like popcorn, Makhana delivers an airy crunch without heavy oil — and it is right at our campus Amul Shop!',
    'A bowl of roasted Makhana has less than half the calories of deep-fried chips while keeping your afternoon snack light and crisp.',
  ];

  function computePersonaAndSnackMatch(summary) {
    const makhanaPct = summary.makhanaSharePct;
    const totalCal = summary.totalCalories || 0;
    const allChipsCal = (summary.totalChoices || 12) * 45;
    const savedCal = Math.max(0, allChipsCal - totalCal);
    const makhanaCount = (summary.snackCounts && summary.snackCounts.mom_makhana) || 0;

    let persona = {
      tag: 'SNACK RESULT',
      name: `Congrats! You saved ${savedCal} kcal by choosing Makhana!`,
      desc: `Your bowl totaled ${totalCal} kcal vs ${allChipsCal} kcal for all fried chips (${makhanaCount} Makhana caught).`,
    };

    if (savedCal === 0) {
      persona = {
        tag: 'CHIPS CATCHER',
        name: `${totalCal} kcal — All Fried Chips`,
        desc: `Choosing Makhana instead would have saved ${allChipsCal - (summary.totalChoices || 12) * 20} kcal!`,
      };
    }

    const fact = MAKHANA_FACTS[Math.floor(Math.random() * MAKHANA_FACTS.length)];

    return {
      persona,
      savedCal,
      snackMatch: {
        title: 'Did You Know? Makhana Fact',
        why: fact,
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
