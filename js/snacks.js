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
      label: 'Chips',
      color: '#2563EB',
      bg: '#EFF6FF',
      ring: '#1D4ED8',
    },
  };

  function loadImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }

  const MAKHANA_IMG = loadImg('assets/makhana.png');
  const CHIPS_IMG = loadImg('assets/chips.png');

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
      glowColor: 'rgba(245, 158, 11, 0.55)',
      draw(ctx, x, y, r, now, phase) {
        ctx.save();
        ctx.translate(x, y);
        const tilt = Math.sin((now || 0) * 0.003 + (phase || 0)) * 0.07;
        ctx.rotate(tilt);

        if (MAKHANA_IMG.complete && MAKHANA_IMG.naturalWidth > 0) {
          const size = r * 2.55;
          ctx.drawImage(MAKHANA_IMG, -size / 2, -size / 2, size, size);
        } else {
          ctx.fillStyle = '#84CC16';
          ctx.beginPath();
          ctx.roundRect(-r * 0.7, -r * 0.9, r * 1.4, r * 1.8, 6);
          ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      id: 'fried_chips',
      name: 'Chips',
      shortName: 'Chips',
      tier: 'junk',
      category: 'chips',
      calories: 45,
      bubbleBg: '#DBEAFE',
      bubbleGradTop: '#FFFFFF',
      ringColor: '#1D4ED8',
      glowColor: 'rgba(37, 99, 235, 0.25)',
      draw(ctx, x, y, r, now, phase) {
        ctx.save();
        ctx.translate(x, y);
        const tilt = Math.sin((now || 0) * 0.003 + (phase || 0)) * 0.07;
        ctx.rotate(tilt);

        if (CHIPS_IMG.complete && CHIPS_IMG.naturalWidth > 0) {
          const size = r * 2.55;
          ctx.drawImage(CHIPS_IMG, -size / 2, -size / 2, size, size);
        } else {
          ctx.fillStyle = '#1D4ED8';
          ctx.beginPath();
          ctx.roundRect(-r * 0.7, -r * 0.9, r * 1.4, r * 1.8, 6);
          ctx.fill();
        }
        ctx.restore();
      },
    },
  ];

  const SNACK_BY_ID = Object.fromEntries(SNACKS.map((s) => [s.id, s]));

  const MAKHANA_FACTS = [
    'Makhana (popped lotus seeds) is roasted, not deep-fried — giving you crisp crunch with ~55% fewer calories per bite than chips.',
    'Harvested from lotus pods and slow-popped like popcorn, Makhana delivers an airy crunch without heavy oil — and it is right at our campus Amul Shop!',
    'A bowl of roasted Makhana has less than half the calories of fried chips while keeping your afternoon snack light and crisp.',
  ];

  function computePersonaAndSnackMatch(summary) {
    const totalChoices = summary.totalChoices || 12;
    const makhanaPct = summary.makhanaSharePct || 0;
    const totalCal = summary.totalCalories || 0;
    const allChipsCal = totalChoices * 45;
    const allMakhanaCal = totalChoices * 20;
    const savedCal = Math.max(0, allChipsCal - totalCal);
    const extraOverMakhana = Math.max(0, totalCal - allMakhanaCal);
    const makhanaCount = (summary.snackCounts && summary.snackCounts.mom_makhana) || 0;
    const chipsCount = (summary.snackCounts && summary.snackCounts.fried_chips) || 0;

    let persona;
    let metricValue;
    let metricLabel;
    let metricColor;

    if (makhanaPct >= 50) {
      persona = {
        tag: 'SMART CATCHER',
        name: `Congrats! You saved ${savedCal} kcal by choosing Makhana!`,
        desc: `Your bowl totaled ${totalCal} kcal vs ${allChipsCal} kcal for a full bowl of chips (${makhanaCount} Makhana caught).`,
      };
      metricValue = `${savedCal} kcal`;
      metricLabel = 'Calories Saved';
      metricColor = '#059669';
    } else if (makhanaCount > 0) {
      persona = {
        tag: 'MOSTLY CHIPS',
        name: `Whoa — ${totalCal} kcal from mostly Chips!`,
        desc: `You caught ${chipsCount} Chips vs only ${makhanaCount} Makhana (+${extraOverMakhana} kcal heavier than an all-Makhana bowl).`,
      };
      metricValue = `${totalCal} kcal`;
      metricLabel = 'Total Calories';
      metricColor = '#E11D48';
    } else {
      persona = {
        tag: 'ALL CHIPS',
        name: `${totalCal} kcal — All Chips!`,
        desc: `An all-Makhana bowl is just ${allMakhanaCal} kcal (${allChipsCal - allMakhanaCal} kcal lighter)!`,
      };
      metricValue = `${totalCal} kcal`;
      metricLabel = 'Total Calories';
      metricColor = '#E11D48';
    }

    const fact = MAKHANA_FACTS[Math.floor(Math.random() * MAKHANA_FACTS.length)];

    return {
      persona,
      metricValue,
      metricLabel,
      metricColor,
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
