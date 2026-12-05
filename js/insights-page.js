(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const insightsBody = document.getElementById('insights-body');
    const sessionLogSection = document.getElementById('session-log-section');
    const tabCohort = document.getElementById('tab-cohort');
    const tabAb = document.getElementById('tab-ab');
    const cohortCountEl = document.getElementById('cohort-count');
    const uniqueOnlyToggle = document.getElementById('unique-only-toggle');
    const abModeSelect = document.getElementById('ab-mode-select');
    const refreshBtn = document.getElementById('refresh-btn');
    const exportCsvBtn = document.getElementById('export-csv-btn');
    const exportJsonBtn = document.getElementById('export-json-btn');
    const resetDataBtn = document.getElementById('reset-data-btn');
    const participantUrlCode = document.getElementById('participant-url-code');
    const copyLinkBtn = document.getElementById('copy-link-btn');

    let activeScope = 'cohort';
    let cachedSessions = [];

    const participantUrl = global.location.origin + '/';
    participantUrlCode.textContent = participantUrl;

    copyLinkBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(participantUrl);
        copyLinkBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyLinkBtn.textContent = 'Copy Link';
        }, 1600);
      } catch (_err) {
        copyLinkBtn.textContent = participantUrl;
      }
    });

    function renderSessionLog(sessions) {
      if (!sessions.length) {
        sessionLogSection.innerHTML = '';
        return;
      }
      const recent = sessions.slice(-25).reverse();
      const rows = recent
        .map((s) => {
          const total = (s.events || []).length;
          const makhanaCount = (s.events || []).filter((e) => e.tier === 'hero_makhana').length;
          const makhanaPct = total ? Math.round((makhanaCount / total) * 100) : 0;
          const timeStr = s.startedAt ? new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
          const visitorBadge = s._isRepeat ? 'Repeat' : 'Unique';
          const ipShort = s.ipHash ? s.ipHash.replace('ip_', '') : '—';
          return `
            <tr>
              <td><code>${s.respondentTag || 'ANON'}</code></td>
              <td>${visitorBadge} <small style="color:#6e5c50;">(${ipShort})</small></td>
              <td>Variant ${s.abVariant || 'A'}</td>
              <td>${s.qualityFlag || 'VALID'}</td>
              <td>${total} catches</td>
              <td>${makhanaPct}%</td>
              <td>${s.pledgeStatus || 'none'}</td>
              <td>${s.tallyToken ? `<code>${s.tallyToken}</code>` : '—'}</td>
              <td>${timeStr}</td>
            </tr>
          `;
        })
        .join('');

      sessionLogSection.innerHTML = `
        <div class="panel-card">
          <h3>Participant Session Log (Latest ${recent.length} of ${sessions.length})</h3>
          <div class="table-scroll">
            <table class="ab-table">
              <thead>
                <tr>
                  <th>Tag</th>
                  <th>Visitor / IP Hash</th>
                  <th>A/B</th>
                  <th>Quality</th>
                  <th>Choices</th>
                  <th>Makhana %</th>
                  <th>Amul Shop</th>
                  <th>Token</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    async function loadAndRender() {
      const rawSessions = await global.MomTelemetry.loadAllSessionsAsync();
      const annotated = global.MomTelemetry.annotateVisitors(rawSessions);
      cachedSessions = uniqueOnlyToggle && uniqueOnlyToggle.checked
        ? annotated.filter((s) => !s._isRepeat)
        : annotated;

      cohortCountEl.textContent = String(cachedSessions.length);

      tabCohort.classList.toggle('active', activeScope === 'cohort');
      tabAb.classList.toggle('active', activeScope === 'ab');

      const summary = global.MomTelemetry.summarizeCohortFromList(cachedSessions);
      const abData = {
        A: global.MomTelemetry.summarizeCohortFromList(cachedSessions, 'A'),
        B: global.MomTelemetry.summarizeCohortFromList(cachedSessions, 'B'),
      };

      global.MomInsightsUI.renderInsightsBody(insightsBody, summary, activeScope, abData);
      renderSessionLog(cachedSessions);
    }

    global.MomTelemetry.syncConfigFromServer().then((mode) => {
      abModeSelect.value = mode;
    });

    tabCohort.addEventListener('click', () => {
      activeScope = 'cohort';
      loadAndRender();
    });

    tabAb.addEventListener('click', () => {
      activeScope = 'ab';
      loadAndRender();
    });

    uniqueOnlyToggle.addEventListener('change', loadAndRender);

    abModeSelect.addEventListener('change', async () => {
      await global.MomTelemetry.pushConfigToServer(abModeSelect.value);
    });

    refreshBtn.addEventListener('click', loadAndRender);

    function triggerDownload(filename, content, mimeType) {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    exportCsvBtn.addEventListener('click', async () => {
      const sessions = await global.MomTelemetry.loadAllSessionsAsync();
      triggerDownload(
        'mom-makhana-raw-proof-pack.csv',
        global.MomTelemetry.buildCSVFromSessions(sessions),
        'text/csv'
      );
    });

    exportJsonBtn.addEventListener('click', async () => {
      const sessions = await global.MomTelemetry.loadAllSessionsAsync();
      triggerDownload(
        'mom-makhana-raw-proof-pack.json',
        global.MomTelemetry.buildJSONFromSessions(sessions),
        'application/json'
      );
    });

    resetDataBtn.addEventListener('click', async () => {
      if (!global.confirm('Clear all recorded participant sessions? Make sure you exported your Raw CSV first.')) {
        return;
      }
      await global.MomTelemetry.clearAllSessionsAsync();
      loadAndRender();
    });

    loadAndRender();
    setInterval(loadAndRender, 5000);
  });
})(window);
