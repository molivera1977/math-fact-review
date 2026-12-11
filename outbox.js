/* 📮 PRACTICE SAVES THAT DON'T LAND ARE SENT AGAIN (Marcos 12/11/2026: "Yes, build it").
   12/10 at fact time 91 answers of 3 kids never reached the practice tab: the class sheet's script was swamped (11/18 it
   ran 71 at once and turned some away). Assignment rows already had their own re-send (assign.js); practice rows had none.

   Every practice save is kept on this device (the latest one per sitting). After a sign-in, saves at least 3 minutes old
   are checked with ONE read of this student's own rows on the tabs they are on (the sheet script's 'progress'), and a
   sitting the sheet is behind on is sent again, one at a time. A save the sheet has is forgotten. Each is sent again at
   most 3 times and kept at most 14 days. Nothing to check = no read at all. The share link never reads or sends.
   index.html calls FactsOutbox.keep(body) from factsSubmit and FactsOutbox.check(name, url) from signIn. */
(function () {
  'use strict';
  const KEY = 'facts_outbox_v1';                 // + ':' + student name
  const SETTLE_MS = 3 * 60 * 1000;               // a save this new may still be on its way (fact time: saves took up to 2 min)
  const KEEP_MS = 14 * 24 * 60 * 60 * 1000;
  const MAX_SENDS = 3;
  const WAIT_MS = 15000;                         // the read gives up after this
  const SPREAD_MS = 60 * 1000;                   // a whole class signs in at once: each check waits 5–65 s
  let checking = false;

  const load = name => {
    try { const v = JSON.parse(localStorage.getItem(KEY + ':' + name) || '{}'); return v && typeof v === 'object' ? v : {}; }
    catch (e) { return {}; }
  };
  const store = (name, box) => { try { localStorage.setItem(KEY + ':' + name, JSON.stringify(box)); } catch (e) {} };
  const change = (name, fn) => { const box = load(name); fn(box); store(name, box); };   // read fresh each time: a save may have come in

  /* factsSubmit: the save it just sent (its newest one for this sitting replaces the one before) */
  function keep(body) {
    if (window.SHARE_MODE || !body || !body.name || !body.sessionId) return;
    change(body.name, box => {
      const was = box[body.sessionId];
      box[body.sessionId] = { body: body, at: Date.now(), sends: was ? was.sends : 0 };
    });
  }

  /* Does the sheet have this save? Its sitting, with at least these answers, and finished if this one is.
     open = this student's unfinished sittings by id; finished ones come back without an id, so a finished save is found
     by its form, answers and score (two finished sittings exactly alike would hide a lost one: never a doubled row). */
  function onSheet(body, got) {
    const open = ((got.open || {})[body.game] || []).find(r => String(r.sessionId) === String(body.sessionId));
    if (open) return !body.done && Number(open.total) >= Number(body.total);
    if (!body.done) return false;
    return ((got.games || {})[body.game] || []).some(r =>
      String(r.form) === String(body.form) && Number(r.total) === Number(body.total) && Number(r.score) === Number(body.score));
  }

  function read(url, name, games) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctl) ctl.abort(); }, WAIT_MS);
    return fetch(url, { method: 'POST', body: JSON.stringify({ action: 'progress', name: name, games: games, open: true }), signal: ctl ? ctl.signal : undefined })
      .then(r => r.json())
      .then(d => (d && d.name === name && d.games ? d : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }

  function send(url, body) {
    fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
  }

  const pause = ms => new Promise(done => setTimeout(done, ms));

  async function run(url, name) {
    const now = Date.now();
    change(name, box => Object.keys(box).forEach(id => { if (!box[id] || !box[id].body || now - box[id].at > KEEP_MS) delete box[id]; }));
    const due = Object.entries(load(name)).filter(([, e]) => now - e.at >= SETTLE_MS).map(([id]) => id);
    if (!due.length) return;
    const games = [...new Set(due.map(id => load(name)[id].body.game))].filter(g => /^[a-z0-9_-]{1,40}$/.test(g));
    const got = await read(url, name, games);
    if (!got) return;                                     // the sheet could not be reached: next sign-in
    for (const id of due) {
      const e = load(name)[id];
      if (!e || e.at > now) continue;                     // a newer save of this sitting came in meanwhile: next time
      if (onSheet(e.body, got)) { change(name, box => { delete box[id]; }); continue; }
      if (e.sends >= MAX_SENDS) { change(name, box => { delete box[id]; }); continue; }
      send(url, e.body);
      change(name, box => { if (box[id]) box[id].sends = e.sends + 1; });
      await pause(1000);                                  // one at a time
    }
  }

  /* signIn: check this student's kept saves a little later (spread out), unless one is running */
  function check(name, url) {
    if (window.SHARE_MODE || !name || !url || / \(Guest\)$|^Guest$/.test(name)) return;
    if (!Object.keys(load(name)).length) return;          // nothing kept: no read at all
    const wait = 5000 + Math.floor(Math.random() * api.spread);
    setTimeout(() => {
      if (checking) return;
      checking = true;
      run(url, name).catch(() => {}).finally(() => { checking = false; });
    }, wait);
  }

  // spread: the random part of the wait (the tests set it to 0); busy: a check is running (the tests wait for it)
  const api = { keep: keep, check: check, spread: SPREAD_MS, busy: () => checking };
  window.FactsOutbox = api;
})();
