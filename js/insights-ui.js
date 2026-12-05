(function (global) {
  'use strict';

  function pctBar(label, pct, color, extraText) {
    const safePct = Math.max(0, Math.min(100, pct));
    return `
      <div class="bar-row">
        <div class="bar-meta">
          <span>${label}</span>
          <span>${safePct}% ${extraText ? `<small style="color:#6e5c50;font-weight:600">(${extraText})</small>` : ''}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${safePct}%;background:${color};"></div>
        </div>
      </div>
    `;
  }

  function buildTakeaway(summary) {
    if (summary.totalChoices === 0) return '';
    const sc = summary.snackCounts;
    return `
      <strong>Catch Preference:</strong> Players caught <strong>Makhana ${summary.makhanaSharePct}%</strong> of the time (${sc.mom_makhana}) vs. <strong>Chips ${summary.chipsSharePct}%</strong> (${sc.fried_chips}), averaging <strong>${summary.avgCaloriesPerSession || 0} kcal</strong> per session.<br /><br />
      <strong>Level 1 → Level 2–3 Shift:</strong> Level 1 Makhana share was <strong>${summary.wave1MakhanaPct}%</strong>; Level 2 was <strong>${summary.wave2MakhanaPct}%</strong> and Level 3 was <strong>${summary.wave3MakhanaPct}%</strong> (${summary.waveConversionDelta >= 0 ? '+' : ''}${summary.waveConversionDelta} pts).<br /><br />
      <strong>Amul Shop Visibility Gap:</strong> <strong>${summary.amulUnawarePct}%</strong> didn't know Makhana is stocked at the Amul Shop; <strong>${summary.amulIntentPct}%</strong> pledged to check or pick it up.<br /><br />
      <strong>Data Cleaning Log:</strong> ${summary.uniqueVisitors} unique visitors (${summary.uniqueIps} unique IP hashes, ${summary.repeatCount} repeat plays) • ${summary.validCount} valid steered • ${summary.spamCount} parked/inactive.
    `;
  }

  function renderABTab(container, abData) {
    const a = abData.A;
    const b = abData.B;

    if (a.sessionCount === 0 && b.sessionCount === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>No A/B sessions recorded yet.</strong></p>
          <p>Variant A tests neutral catching vs. Variant B <strong>@ Amul Spotlight</strong> in Round 2.</p>
        </div>
      `;
      return;
    }

    const fmtDelta = (d) => `${d >= 0 ? '+' : ''}${d} pts`;

    container.innerHTML = `
      <div class="panel-card">
        <h3>A/B Test: Neutral Catch (A) vs. @ Amul Spotlight (B)</h3>
        <table class="ab-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Variant A (Neutral)</th>
              <th>Variant B (@ Amul Spotlight)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Real Respondents (n)</strong></td>
              <td>${a.sessionCount} (${a.validCount} valid)</td>
              <td>${b.sessionCount} (${b.validCount} valid)</td>
            </tr>
            <tr>
              <td><strong>Level 1 Makhana Catch %</strong></td>
              <td>${a.wave1MakhanaPct}%</td>
              <td>${b.wave1MakhanaPct}%</td>
            </tr>
            <tr>
              <td><strong>Levels 2–3 Makhana Catch %</strong></td>
              <td>${a.wave2MakhanaPct}% / ${a.wave3MakhanaPct}% (${fmtDelta(a.waveConversionDelta)})</td>
              <td>${b.wave2MakhanaPct}% / ${b.wave3MakhanaPct}% (${fmtDelta(b.waveConversionDelta)})</td>
            </tr>
            <tr>
              <td><strong>Amul Shop Intent (Check / Pick)</strong></td>
              <td>${a.amulIntentPct}% (${a.willCheckCount}/${a.answeredPledgeCount})</td>
              <td>${b.amulIntentPct}% (${b.willCheckCount}/${b.answeredPledgeCount})</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="takeaway-box">
        <strong>What this A/B Test Measures:</strong><br />
        In Round 2, <strong>Variant A</strong> keeps neutral copy while <strong>Variant B</strong> highlights Makhana with an <strong>@ AMUL</strong> tag and nudge. Compare Round 2 catch lift and Amul intent between the two groups.
      </div>
    `;
  }

  function renderInsightsBody(container, summary, scope, abData) {
    if (scope === 'ab') {
      renderABTab(container, abData);
      return;
    }

    if (!summary || summary.totalChoices === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>No real participant data recorded yet.</strong></p>
          <p>Share the participant link to collect real Makhana vs. Chips catches.</p>
        </div>
      `;
      return;
    }

    const sc = summary.snackCounts;
    const deltaSign = summary.waveConversionDelta >= 0 ? '+' : '';

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Makhana vs Chips</div>
          <div class="kpi-val" style="color:#D97706;">${summary.makhanaSharePct}% <span style="font-size:0.95rem;color:#57534E;">vs ${summary.chipsSharePct}%</span></div>
          <div class="kpi-sub">${sc.mom_makhana} vs ${sc.fried_chips} catches (${summary.sessionCount} sessions)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Amul Visibility Gap</div>
          <div class="kpi-val" style="color:#E11D48;">${summary.amulUnawarePct}% Unaware</div>
          <div class="kpi-sub">${summary.amulIntentPct}% will check/pick @ Amul</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Level 1 → 2–3 Lift</div>
          <div class="kpi-val" style="color:#EA580C;">${deltaSign}${summary.waveConversionDelta}%</div>
          <div class="kpi-sub">L1 ${summary.wave1MakhanaPct}% → L2 ${summary.wave2MakhanaPct}% → L3 ${summary.wave3MakhanaPct}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Unique People / IPs</div>
          <div class="kpi-val" style="color:#059669;">${summary.uniqueVisitors} <span style="font-size:0.9rem;color:#6e5c50;">(${summary.uniqueIps} IPs)</span></div>
          <div class="kpi-sub">${summary.sessionCount} plays • ${summary.validCount} valid • ${summary.repeatCount} repeat</div>
        </div>
      </div>

      <div class="insights-grid">
        <div class="panel-card">
          <h3>Head-to-Head Catches</h3>
          ${pctBar('Makhana (Clean & Glowing)', summary.makhanaSharePct, '#F59E0B', sc.mom_makhana + ' catches')}
          ${pctBar('Chips', summary.chipsSharePct, '#57534E', sc.fried_chips + ' catches')}
        </div>

        <div class="panel-card">
          <h3>Level Progression &amp; Nudge Effect</h3>
          ${pctBar('Level 1 (Warm-Up)', summary.wave1MakhanaPct, '#94A3B8')}
          ${pctBar('Level 2 (Medium / @ Amul)', summary.wave2MakhanaPct, '#FBBF24')}
          ${pctBar('Level 3 (Final 4 / @ Amul)', summary.wave3MakhanaPct, '#F59E0B')}
          ${pctBar('Post-Nudge Makhana Catch %', summary.nudgeConversionPct, '#059669')}
        </div>
      </div>

      <div class="takeaway-box">
        ${buildTakeaway(summary)}
      </div>
    `;
  }

  global.MomInsightsUI = {
    renderInsightsBody,
  };
})(window);
