(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const startOverlay = document.getElementById('start-overlay');
    const endOverlay = document.getElementById('end-overlay');
    const startBtn = document.getElementById('start-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const respondentTagInput = document.getElementById('respondent-tag');

    const hudMoment = document.getElementById('hud-moment');
    const hudWaveLabel = document.getElementById('hud-wave-label');
    const hudTimerFill = document.getElementById('hud-timer-fill');
    const hudTimeText = document.getElementById('hud-time-text');
    const hudPicked = document.getElementById('hud-picked');
    const nudgeToast = document.getElementById('nudge-toast');

    const soundToggle = document.getElementById('sound-toggle');
    const soundIcon = document.getElementById('sound-icon');

    const pledgeBtns = Array.from(document.querySelectorAll('.pledge-btn'));
    const tokenResult = document.getElementById('token-result');
    const endTallyToken = document.getElementById('end-tally-token');
    const resultReveal = document.getElementById('result-reveal');

    let toastTimer = null;

    global.MomTelemetry.syncConfigFromServer();

    function showNudge(message, isMakhanaGlow) {
      nudgeToast.textContent = message;
      nudgeToast.classList.remove('hidden');
      nudgeToast.classList.toggle('makhana-glow', Boolean(isMakhanaGlow));
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        nudgeToast.classList.add('hidden');
      }, 2800);
    }

    const game = new global.CrunchChoiceGame(canvas, {
      onHud(hud) {
        hudMoment.textContent = hud.moment;
        hudMoment.classList.toggle('hud-moment-amul', hud.moment === '@ Amul Shop');
        hudWaveLabel.textContent = `LEVEL ${hud.level}/3`;
        hudTimerFill.style.width = `${hud.progressPct}%`;
        hudTimeText.textContent = `${hud.picksLeft} catches left`;
        hudPicked.textContent = `${hud.picksUsed}/${hud.maxPicks}`;
      },
      onNudge(message, isMakhanaGlow) {
        showNudge(message, isMakhanaGlow);
      },
      onGameOver(summary) {
        renderEndScreen(summary);
      },
    });

    function renderEndScreen(summary) {
      const s = summary || global.MomTelemetry.summarizeEvents([]);
      const { persona, metricValue, metricLabel, metricColor, snackMatch } =
        global.MomSnacks.computePersonaAndSnackMatch(s);

      document.getElementById('end-persona-tag').textContent = '1 QUICK QUESTION';
      document.getElementById('end-persona-name').textContent = persona.name;
      document.getElementById('end-persona-desc').textContent = persona.desc;
      document.getElementById('end-makhana-pct').textContent = `${s.makhanaSharePct}%`;
      document.getElementById('end-chips-pct').textContent = `${s.chipsSharePct}%`;

      const calEl = document.getElementById('end-calories');
      calEl.textContent = metricValue;
      calEl.style.color = metricColor;
      document.getElementById('end-calories-label').textContent = metricLabel;

      document.getElementById('end-flavor-match').textContent = snackMatch.title;
      document.getElementById('end-flavor-why').textContent = snackMatch.why;

      pledgeBtns.forEach((btn) => btn.classList.remove('selected'));
      tokenResult.classList.add('hidden');
      resultReveal.classList.add('hidden');
      endOverlay.classList.remove('hidden');
    }

    async function startNewRound() {
      await global.MomTelemetry.syncConfigFromServer();
      startOverlay.classList.add('hidden');
      endOverlay.classList.add('hidden');
      nudgeToast.classList.add('hidden');
      const tag = respondentTagInput ? respondentTagInput.value : '';
      game.start(tag);
    }

    startBtn.addEventListener('click', startNewRound);

    playAgainBtn.addEventListener('click', () => {
      endOverlay.classList.add('hidden');
      if (respondentTagInput) respondentTagInput.value = '';
      startOverlay.classList.remove('hidden');
    });

    pledgeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const status = btn.getAttribute('data-pledge');
        const res = global.MomTelemetry.recordPledge(status);
        pledgeBtns.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');

        if (res && res.tallyToken) {
          endTallyToken.textContent = res.tallyToken;
          tokenResult.classList.remove('hidden');
        } else {
          tokenResult.classList.add('hidden');
        }

        document.getElementById('end-persona-tag').textContent = 'YOUR SNACK RESULT';
        resultReveal.classList.remove('hidden');
      });
    });

    soundToggle.addEventListener('click', () => {
      const muted = global.MomAudio.toggleMute();
      soundIcon.textContent = muted ? '🔇' : '🔊';
    });
  });
})(window);
