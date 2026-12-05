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
      <strong>Snack Preference:</strong> Mom Makhana captured <strong>${summary.makhanaSharePct}%</strong> of picks (${sc.mom_makhana}) vs. <strong>${summary.junkSharePct}%</strong> fried &amp; sweet (${sc.fried_chips + sc.sweet_snacks}) and <strong>${(summary.nutsSharePct || 0) + (summary.fruitSharePct || 0)}%</strong> nuts &amp; fruit.<br /><br />
      <strong>Amul Shop Visibility Gap:</strong> <strong>${summary.amulUnawarePct}%</strong> of respondents didn't know Mom Makhana is stocked at the Amul Shop, and <strong>${summary.amulIntentPct}%</strong> pledged to check or pick it up.<br /><br />
      <strong>Data Cleaning Log:</strong> ${summary.validCount} valid deliberate sessions • ${summary.spamCount} flagged as rapid-tap / zero-aim spam.
    `;
  }

  function renderABTab(container, abData) {
    const a = abData.A;
    const b = abData.B;

    if (a.sessionCount === 0 && b.sessionCount === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>No A/B sessions recorded yet.</strong></p>
          <p>Variant A tests <strong>Light Snack Positioning</strong> vs. Variant B <strong>Amul Shop Visibility Cue (@ AMUL)</strong>.</p>
        </div>
      `;
      return;
    }

    const fmtDelta = (d) => `${d >= 0 ? '+' : ''}${d} pts`;

    container.innerHTML = `
      <div class="panel-card">
        <h3>A/B Test: Healthy Positioning (A) vs. Amul Shop Visibility Cue (B)</h3>
        <table class="ab-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Variant A (Healthy Swap)</th>
              <th>Variant B (@ Amul Visibility)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Real Respondents (n)</strong></td>
              <td>${a.sessionCount} (${a.validCount} valid)</td>
              <td>${b.sessionCount} (${b.validCount} valid)</td>
            </tr>
            <tr>
              <td><strong>Wave 1 Unbiased Baseline</strong></td>
              <td>${a.wave1MakhanaPct}% Makhana</td>
              <td>${b.wave1MakhanaPct}% Makhana</td>
            </tr>
            <tr>
              <td><strong>Waves 2–3 Nudged Makhana</strong></td>
              <td>${a.nudgedMakhanaPct}% (${fmtDelta(a.waveConversionDelta)})</td>
              <td>${b.nudgedMakhanaPct}% (${fmtDelta(b.waveConversionDelta)})</td>
            </tr>
            <tr>
              <td><strong>Nuts &amp; Fruit Share</strong></td>
              <td>${(a.nutsSharePct || 0) + (a.fruitSharePct || 0)}%</td>
              <td>${(b.nutsSharePct || 0) + (b.fruitSharePct || 0)}%</td>
            </tr>
            <tr>
              <td><strong>Amul Shop Intent (Will Check / Pick)</strong></td>
              <td>${a.amulIntentPct}% (${a.willCheckCount}/${a.answeredPledgeCount})</td>
              <td>${b.amulIntentPct}% (${b.willCheckCount}/${b.answeredPledgeCount})</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="takeaway-box">
        <strong>What this A/B Test Measures for Your Report:</strong><br />
        Both groups play an identical unbiased Wave 1. In Waves 2–3, <strong>Variant A</strong> positions Mom Makhana purely as a light roasted snack, while <strong>Variant B</strong> adds explicit <strong>"@ Amul Shop"</strong> visibility cues. Comparing lift and Amul-shop intent tells you whether solving <em>where to find it</em> beats generic snack positioning.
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
          <p>Share the participant link to collect real campus choices.</p>
        </div>
      `;
      return;
    }

    const total = summary.totalChoices;
    const pctOf = (n) => (total ? Math.round((n / total) * 100) : 0);
    const sc = summary.snackCounts;
    const deltaSign = summary.waveConversionDelta >= 0 ? '+' : '';

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Mom Makhana Preference</div>
          <div class="kpi-val" style="color:#D97706;">${summary.makhanaSharePct}%</div>
          <div class="kpi-sub">${sc.mom_makhana} of ${total} picks (${summary.sessionCount} sessions)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Amul Visibility Gap</div>
          <div class="kpi-val" style="color:#E11D48;">${summary.amulUnawarePct}% Unaware</div>
          <div class="kpi-sub">${summary.amulIntentPct}% pledged to check/pick @ Amul</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Wave 1 → 2–3 Lift</div>
          <div class="kpi-val" style="color:#EA580C;">${deltaSign}${summary.waveConversionDelta}%</div>
          <div class="kpi-sub">W1 ${summary.wave1MakhanaPct}% → W2–3 ${summary.nudgedMakhanaPct}%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Data Quality (Anti-Spam)</div>
          <div class="kpi-val" style="color:#059669;">${summary.validCount}/${summary.sessionCount}</div>
          <div class="kpi-sub">Valid deliberate • ${summary.spamCount} suspect spam</div>
        </div>
      </div>

      <div class="insights-grid">
        <div class="panel-card">
          <h3>Snack Choice Breakdown</h3>
          ${pctBar('Mom Makhana', pctOf(sc.mom_makhana), '#F59E0B', sc.mom_makhana + ' picks')}
          ${pctBar('Roasted Nuts', pctOf(sc.roasted_nuts), '#10B981', sc.roasted_nuts + ' picks')}
          ${pctBar('Fresh Fruit', pctOf(sc.fresh_fruit), '#0EA5E9', sc.fresh_fruit + ' picks')}
          ${pctBar('Fried Chips', pctOf(sc.fried_chips), '#DC2626', sc.fried_chips + ' picks')}
          ${pctBar('Sweet Snacks', pctOf(sc.sweet_snacks), '#EC4899', sc.sweet_snacks + ' picks')}
        </div>

        <div class="panel-card">
          <h3>Wave Progression &amp; Behavioral Signals</h3>
          ${pctBar('Wave 1 Unbiased Makhana Baseline', summary.wave1MakhanaPct, '#94A3B8')}
          ${pctBar('Waves 2–3 Nudged Makhana Share', summary.nudgedMakhanaPct, '#F59E0B')}
          ${pctBar('Temptation Resistance (Skipped Easy Junk)', summary.temptationResistancePct, '#059669')}
          ${pctBar('Effortful Bank-Shots for Mom Makhana', summary.bankShotMakhanaPct, '#D97706')}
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
