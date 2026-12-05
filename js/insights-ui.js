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
      <strong>Binary Preference:</strong> Mom Makhana took <strong>${summary.makhanaSharePct}%</strong> (${sc.mom_makhana} picks) vs. Deep Fried Chips <strong>${summary.chipsSharePct}%</strong> (${sc.fried_chips} picks).<br /><br />
      <strong>Shelf Visibility Effect (Round 1 Hidden → Round 2 Visible):</strong> When Chips dominated visibility in Round 1, Mom Makhana got <strong>${summary.wave1MakhanaPct}%</strong>. In Round 2, it moved to <strong>${summary.wave2MakhanaPct}%</strong> (${summary.waveConversionDelta >= 0 ? '+' : ''}${summary.waveConversionDelta} pts).<br /><br />
      <strong>Amul Shop Gap:</strong> <strong>${summary.amulUnawarePct}%</strong> didn't know Mom Makhana is stocked at the Amul Shop; <strong>${summary.amulIntentPct}%</strong> said they'll check or pick it up.<br /><br />
      <strong>Data Cleaning Log:</strong> ${summary.validCount} valid deliberate sessions • ${summary.spamCount} suspect spam sessions.
    `;
  }

  function renderABTab(container, abData) {
    const a = abData.A;
    const b = abData.B;

    if (a.sessionCount === 0 && b.sessionCount === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>No A/B sessions recorded yet.</strong></p>
          <p>Round 1 simulates Chips dominating the shelf for everyone. Round 2 tests <strong>Variant A (Equal Display)</strong> vs. <strong>Variant B (@ Amul Spotlight)</strong>.</p>
        </div>
      `;
      return;
    }

    const fmtDelta = (d) => `${d >= 0 ? '+' : ''}${d} pts`;

    container.innerHTML = `
      <div class="panel-card">
        <h3>A/B Visibility Test: Equal Display (A) vs. @ Amul Spotlight (B)</h3>
        <table class="ab-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Variant A (Equal Display)</th>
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
              <td><strong>Round 1 (Chips Dominant)</strong></td>
              <td>${a.wave1MakhanaPct}% Makhana</td>
              <td>${b.wave1MakhanaPct}% Makhana</td>
            </tr>
            <tr>
              <td><strong>Round 2 (Visible / Spotlight)</strong></td>
              <td>${a.wave2MakhanaPct}% (${fmtDelta(a.waveConversionDelta)})</td>
              <td>${b.wave2MakhanaPct}% (${fmtDelta(b.waveConversionDelta)})</td>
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
        <strong>What this A/B Test Proves:</strong><br />
        In Round 1, Chips sit big &amp; center while Mom Makhana is tucked small at the sides (simulating the Amul Shop shelf). In Round 2, <strong>Variant A</strong> makes both equal size, while <strong>Variant B</strong> highlights Mom Makhana with an <strong>@ AMUL</strong> spotlight. Compare Round 2 lift and Amul intent to measure the value of shelf visibility.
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
          <p>Share the participant link to collect real Mom Makhana vs. Deep Fried Chips choices.</p>
        </div>
      `;
      return;
    }

    const sc = summary.snackCounts;
    const deltaSign = summary.waveConversionDelta >= 0 ? '+' : '';

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Mom Makhana vs Chips</div>
          <div class="kpi-val" style="color:#D97706;">${summary.makhanaSharePct}% <span style="font-size:0.95rem;color:#E11D48;">vs ${summary.chipsSharePct}%</span></div>
          <div class="kpi-sub">${sc.mom_makhana} vs ${sc.fried_chips} picks (${summary.sessionCount} sessions)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Amul Visibility Gap</div>
          <div class="kpi-val" style="color:#E11D48;">${summary.amulUnawarePct}% Unaware</div>
          <div class="kpi-sub">${summary.amulIntentPct}% will check/pick @ Amul</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Visibility Lift (R1 → R2)</div>
          <div class="kpi-val" style="color:#EA580C;">${deltaSign}${summary.waveConversionDelta}%</div>
          <div class="kpi-sub">R1 ${summary.wave1MakhanaPct}% → R2 ${summary.wave2MakhanaPct}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Data Quality</div>
          <div class="kpi-val" style="color:#059669;">${summary.validCount}/${summary.sessionCount}</div>
          <div class="kpi-sub">Valid deliberate • ${summary.spamCount} suspect spam</div>
        </div>
      </div>

      <div class="insights-grid">
        <div class="panel-card">
          <h3>Head-to-Head Choice</h3>
          ${pctBar('Mom Makhana', summary.makhanaSharePct, '#F59E0B', sc.mom_makhana + ' picks')}
          ${pctBar('Deep Fried Chips', summary.chipsSharePct, '#DC2626', sc.fried_chips + ' picks')}
        </div>

        <div class="panel-card">
          <h3>Shelf Visibility &amp; Effort Signals</h3>
          ${pctBar('Round 1 (Chips Dominant Shelf)', summary.wave1MakhanaPct, '#94A3B8')}
          ${pctBar('Round 2 (Visible / @ Amul)', summary.wave2MakhanaPct, '#F59E0B')}
          ${pctBar('Bank-Shots Used to Reach Makhana', summary.bankShotMakhanaPct, '#D97706')}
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
