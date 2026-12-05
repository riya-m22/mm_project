(function (global) {
  'use strict';

  const STORAGE_KEY = 'mom_makhana_campaign_sessions_v2';
  const AB_MODE_KEY = 'mom_makhana_ab_mode_v1';

  class PsychologyTelemetry {
    constructor() {
      this.currentSession = null;
      this.cachedAbMode = this.getABMode();
    }

    getABMode() {
      const saved = localStorage.getItem(AB_MODE_KEY);
      return saved === 'A' || saved === 'B' ? saved : 'auto';
    }

    setABMode(mode) {
      const clean = mode === 'A' || mode === 'B' ? mode : 'auto';
      this.cachedAbMode = clean;
      localStorage.setItem(AB_MODE_KEY, clean);
      return clean;
    }

    async syncConfigFromServer() {
      try {
        const res = await fetch('/api/config', { cache: 'no-store' });
        if (res.ok) {
          const cfg = await res.json();
          if (cfg && (cfg.abMode === 'auto' || cfg.abMode === 'A' || cfg.abMode === 'B')) {
            this.setABMode(cfg.abMode);
          }
        }
      } catch (_err) {
        // Fallback silently
      }
      return this.cachedAbMode;
    }

    async pushConfigToServer(mode) {
      const clean = this.setABMode(mode);
      try {
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ abMode: clean }),
        });
      } catch (_err) {
        // Fallback silently
      }
      return clean;
    }

    _resolveVariant() {
      const urlVariant = new URLSearchParams(global.location.search).get('ab');
      if (urlVariant === 'A' || urlVariant === 'B') return urlVariant;
      const mode = this.cachedAbMode || this.getABMode();
      if (mode === 'A' || mode === 'B') return mode;
      return Math.random() < 0.5 ? 'A' : 'B';
    }

    startSession(respondentTag) {
      const abVariant = this._resolveVariant();
      const cleanTag = String(respondentTag || '')
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 16);

      this.currentSession = {
        sessionId: 'R_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        respondentTag: cleanTag || 'ANON',
        abVariant,
        startedAt: new Date().toISOString(),
        endedAt: null,
        pledgeStatus: 'none',
        tallyToken: '',
        qualityFlag: 'VALID',
        events: [],
      };
      return this.currentSession;
    }

    recordChoice(event) {
      if (!this.currentSession) return;
      this.currentSession.events.push({
        t: Math.round(event.elapsedMs),
        wave: event.wave,
        snackId: event.snackId,
        tier: event.tier,
        category: event.category,
        reactionMs: Math.round(event.reactionMs),
        aimAngle: Number((event.aimAngle || -1.57).toFixed(3)),
        heightRatio: Number(event.heightRatio.toFixed(3)),
        usedBankShot: Boolean(event.usedBankShot),
        easyJunkAvailable: Boolean(event.easyJunkAvailable),
        makhanaAvailable: Boolean(event.makhanaAvailable),
        nudgeActive: Boolean(event.nudgeActive),
      });
    }

    _computeQualityFlag(events) {
      if (!events || events.length < 5) return 'INCOMPLETE';
      const fastCount = events.filter((e) => (e.reactionMs || 1000) < 420).length;
      const angles = events.map((e) => e.aimAngle || -1.57);
      const angleRange = Math.max(...angles) - Math.min(...angles);
      if (fastCount / events.length >= 0.65 || angleRange < 0.06) {
        return 'SUSPECT_SPAM';
      }
      return 'VALID';
    }

    finishSession() {
      if (!this.currentSession) return null;
      this.currentSession.endedAt = new Date().toISOString();
      this.currentSession.qualityFlag = this._computeQualityFlag(this.currentSession.events);

      const summary = this.summarizeEvents(this.currentSession.events, {
        sessionCount: 1,
        abVariant: this.currentSession.abVariant,
        qualityFlag: this.currentSession.qualityFlag,
      });
      this.currentSession.summary = summary;

      if (this.currentSession.events.length > 0) {
        this._upsertLocal(this.currentSession);
        this._postSessionToServer(this.currentSession);
      }
      return summary;
    }

    recordPledge(status) {
      if (!this.currentSession) return null;
      this.currentSession.pledgeStatus = status;
      if ((status === 'unaware_will_check' || status === 'already_knew') && !this.currentSession.tallyToken) {
        const rand = Math.floor(100 + Math.random() * 900);
        this.currentSession.tallyToken = `MM-${this.currentSession.abVariant}${rand}`;
      }
      if (this.currentSession.events.length > 0) {
        this._upsertLocal(this.currentSession);
        this._postSessionToServer(this.currentSession);
      }
      return {
        pledgeStatus: this.currentSession.pledgeStatus,
        tallyToken: this.currentSession.tallyToken,
      };
    }

    _postSessionToServer(session) {
      try {
        fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(session),
          keepalive: true,
        }).catch(() => {});
      } catch (_err) {
        // Ignore offline
      }
    }

    _upsertLocal(session) {
      const stored = this.loadAllSessions();
      const idx = stored.findIndex((s) => s.sessionId === session.sessionId);
      if (idx >= 0) stored[idx] = session;
      else stored.push(session);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored.slice(-300)));
      } catch (_err) {
        // Ignore
      }
    }

    loadAllSessions() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_err) {
        return [];
      }
    }

    async loadAllSessionsAsync() {
      try {
        const res = await fetch('/api/sessions', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.sessions)) return data.sessions;
        }
      } catch (_err) {
        // Fallback
      }
      return this.loadAllSessions();
    }

    async clearAllSessionsAsync() {
      localStorage.removeItem(STORAGE_KEY);
      try {
        await fetch('/api/sessions', { method: 'DELETE' });
      } catch (_err) {
        // Ignore
      }
    }

    summarizeCohortFromList(allSessions, filterVariant) {
      const sessions = filterVariant
        ? allSessions.filter((s) => s.abVariant === filterVariant)
        : allSessions;
      const allEvents = sessions.flatMap((s) => s.events || []);

      const answered = sessions.filter((s) => s.pledgeStatus && s.pledgeStatus !== 'none');
      const unawareCount = answered.filter((s) => s.pledgeStatus === 'unaware_will_check').length;
      const willCheckCount = answered.filter(
        (s) => s.pledgeStatus === 'unaware_will_check' || s.pledgeStatus === 'already_knew'
      ).length;

      const validCount = sessions.filter((s) => (s.qualityFlag || 'VALID') === 'VALID').length;
      const spamCount = sessions.filter((s) => s.qualityFlag === 'SUSPECT_SPAM').length;

      return this.summarizeEvents(allEvents, {
        sessionCount: sessions.length,
        answeredPledgeCount: answered.length,
        unawareCount,
        willCheckCount,
        amulUnawarePct: answered.length ? Math.round((unawareCount / answered.length) * 100) : 0,
        amulIntentPct: answered.length ? Math.round((willCheckCount / answered.length) * 100) : 0,
        validCount,
        spamCount,
      });
    }

    summarizeEvents(events, meta = {}) {
      const binaryEvents = events.filter(
        (ev) => ev.snackId === 'mom_makhana' || ev.snackId === 'fried_chips'
      );
      const total = binaryEvents.length;

      if (total === 0) {
        return {
          totalChoices: 0,
          sessionCount: meta.sessionCount || 0,
          abVariant: meta.abVariant || null,
          answeredPledgeCount: meta.answeredPledgeCount || 0,
          unawareCount: meta.unawareCount || 0,
          willCheckCount: meta.willCheckCount || 0,
          amulUnawarePct: meta.amulUnawarePct || 0,
          amulIntentPct: meta.amulIntentPct || 0,
          validCount: meta.validCount || 0,
          spamCount: meta.spamCount || 0,
          makhanaSharePct: 0,
          chipsSharePct: 0,
          avgReactionMakhanaMs: 0,
          avgReactionChipsMs: 0,
          wave1MakhanaPct: 0,
          wave2MakhanaPct: 0,
          waveConversionDelta: 0,
          bankShotMakhanaPct: 0,
          snackCounts: { mom_makhana: 0, fried_chips: 0 },
        };
      }

      const snackCounts = { mom_makhana: 0, fried_chips: 0 };
      let makhanaReactSum = 0;
      let chipsReactSum = 0;
      let makhanaBankShots = 0;

      const waveStats = {
        1: { total: 0, makhana: 0 },
        2: { total: 0, makhana: 0 },
      };

      for (const ev of binaryEvents) {
        const rMs = Math.min(8000, Math.max(180, ev.reactionMs || 1200));
        const w = ev.wave === 1 ? 1 : 2;
        waveStats[w].total += 1;

        if (ev.snackId === 'mom_makhana') {
          snackCounts.mom_makhana += 1;
          makhanaReactSum += rMs;
          if (ev.usedBankShot) makhanaBankShots += 1;
          waveStats[w].makhana += 1;
        } else {
          snackCounts.fried_chips += 1;
          chipsReactSum += rMs;
        }
      }

      const pct = (num, den) => (den > 0 ? Math.round((num / den) * 100) : 0);

      const makhanaSharePct = pct(snackCounts.mom_makhana, total);
      const chipsSharePct = pct(snackCounts.fried_chips, total);
      const wave1MakhanaPct = pct(waveStats[1].makhana, waveStats[1].total);
      const wave2MakhanaPct = pct(waveStats[2].makhana, waveStats[2].total);

      return {
        totalChoices: total,
        sessionCount: meta.sessionCount || 0,
        abVariant: meta.abVariant || null,
        answeredPledgeCount: meta.answeredPledgeCount || 0,
        unawareCount: meta.unawareCount || 0,
        willCheckCount: meta.willCheckCount || 0,
        amulUnawarePct: meta.amulUnawarePct || 0,
        amulIntentPct: meta.amulIntentPct || 0,
        validCount: meta.validCount || 0,
        spamCount: meta.spamCount || 0,
        makhanaSharePct,
        chipsSharePct,
        avgReactionMakhanaMs: snackCounts.mom_makhana ? Math.round(makhanaReactSum / snackCounts.mom_makhana) : 0,
        avgReactionChipsMs: snackCounts.fried_chips ? Math.round(chipsReactSum / snackCounts.fried_chips) : 0,
        wave1MakhanaPct,
        wave2MakhanaPct,
        waveConversionDelta: wave2MakhanaPct - wave1MakhanaPct,
        bankShotMakhanaPct: pct(makhanaBankShots, snackCounts.mom_makhana),
        snackCounts,
      };
    }

    buildJSONFromSessions(sessions) {
      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          note: 'Uncleaned raw respondent sessions for PGP 42 Proof Pack',
          cohortSummary: this.summarizeCohortFromList(sessions),
          abComparison: {
            A: this.summarizeCohortFromList(sessions, 'A'),
            B: this.summarizeCohortFromList(sessions, 'B'),
          },
          sessions,
        },
        null,
        2
      );
    }

    buildCSVFromSessions(sessions) {
      const headers = [
        'sessionId',
        'respondentTag',
        'abVariant',
        'qualityFlag',
        'pledgeStatus',
        'tallyToken',
        'startedAt',
        'wave',
        'snackId',
        'reactionMs',
        'aimAngle',
        'heightRatio',
        'usedBankShot',
      ];
      const rows = [headers.join(',')];
      for (const s of sessions) {
        for (const ev of s.events || []) {
          rows.push(
            [
              s.sessionId,
              s.respondentTag || 'ANON',
              s.abVariant || 'A',
              s.qualityFlag || 'VALID',
              s.pledgeStatus || 'none',
              s.tallyToken || '',
              s.startedAt,
              ev.wave,
              ev.snackId,
              ev.reactionMs,
              ev.aimAngle || '',
              ev.heightRatio,
              ev.usedBankShot,
            ].join(',')
          );
        }
      }
      return rows.join('\n');
    }
  }

  global.MomTelemetry = new PsychologyTelemetry();
})(window);
