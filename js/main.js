(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const startOverlay = document.getElementById('start-overlay');
    const endOverlay = document.getElementById('end-overlay');
    const startBtn = document.getElementById('start-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const respondentTagInput = document.getElementById('respondent-tag');

    const hudScore = document.getElementById('hud-score');
    const hudWaveLabel = document.getElementById('hud-wave-label');
    const hudTimerFill = document.getElementById('hud-timer-fill');
    const hudTimeText = document.getElementById('hud-time-text');
    const hudStreak = document.getElementById('hud-streak');
    const nudgeToast = document.getElementById('nudge-toast');

    const soundToggle = document.getElementById('sound-toggle');
    const soundIcon = document.getElementById('sound-icon');

    const pledgeBtns = Array.from(document.querySelectorAll('.pledge-btn'));
    const tokenResult = document.getElementById('token-result');
    const endTallyToken = document.getElementById('end-tally-token');

    let toastTimer = null;

    // Pull latest researcher A/B setting in background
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
        hudScore.textContent = hud.score.toLocaleString();
        hudWaveLabel.textContent = `ROUND ${hud.wave}/3`;
        hudTimerFill.style.width = `${hud.progressPct}%`;
        hudTimeText.textContent = `${hud.picksLeft} picks left`;
        hudStreak.textContent = `${hud.streak}x`;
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
      const { persona, snackMatch } = global.MomSnacks.computePersonaAndSnackMatch(s);

      document.getElementById('end-persona-tag').textContent = persona.tag;
      document.getElementById('end-persona-name').textContent = persona.name;
      document.getElementById('end-persona-desc').textContent = persona.desc;
      document.getElementById('end-score').textContent = s.finalScore.toLocaleString();
      document.getElementById('end-makhana-pct').textContent = `${s.makhanaSharePct}%`;
      document.getElementById('end-best-streak').textContent = `${(s.nutsSharePct || 0) + (s.fruitSharePct || 0)}%`;

      document.getElementById('end-flavor-match').textContent = snackMatch.title;
      document.getElementById('end-flavor-why').textContent = snackMatch.why;

      pledgeBtns.forEach((btn) => btn.classList.remove('selected'));
      tokenResult.classList.add('hidden');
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
      });
    });

    soundToggle.addEventListener('click', () => {
      const muted = global.MomAudio.toggleMute();
      soundIcon.textContent = muted ? '🔇' : '🔊';
    });
  });
})(window);
