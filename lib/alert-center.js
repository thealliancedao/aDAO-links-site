/* lib/alert-center.js — 1.1.0 (2026-09-17) — SPEC-alert-center Phase 1 · 1.1.0: a tile opens a FULL-PAGE window (owner):
 * left rail = every tile + counter, main = rich scrollable cards (proposal cards with vote bars, asset wind-down with its
 * timeline + affected-gauge table, forum threads with their pools, NFT events with thumbnails). The inline panel is gone.
 *
 * The home page's default window: a grid of tiles that answers "is anything happening that I should look at?".
 * Green when every counter is 0 (measured, not assumed); amber + pulse when any counter > 0; red, steady, only for
 * rows about the SELECTED ADDRESS. Click a tile → panel with one tab per counter, rows in the Today-tab grammar:
 * label · value · time ago · link. No new cron: this file composes products the page already loads.
 *
 * Every threshold is a named constant in RULES. Every row carries `rule` + `source` + the raw value that tripped it,
 * so a reader can always see why a tile is amber. A counter whose source is not captured yet renders 0 with a
 * "not captured yet" note — blank beats phantom.
 *
 * API:  AlertCenter.build(inputs, opts) → { tiles, meta }      pure
 *       AlertCenter.render(container, result, opts)              DOM
 *       AlertCenter.RULES / .VERSION / .marker (get/set "since you last looked")
 */
(function (root) {
  'use strict';
  const VERSION = '2.7.0';   // 2.7.0 (owner 2026-12-04: "can we show the voters and that info for DAODAO props like we do for Terra props … all the props should have these additional details. Also we should try and have link to forum.phoenix.money in Terra props too"): (a) a DAO-vote card (DAODAO, anchor-gov) carries "Members — who has voted, and how": each voter with its vote and voting power, share of the DAO's total power, the sum cast — from the capture's copy on the card (card.voters / card.totalPower), refreshed live from the chain on open while the vote is open when the page gives opts.memberVotes(card) → list; (b) every prop card of a governance that has a forum (opts.forumFor(card) → {threads, searchUrl, site}) carries "Discussion on forum.phoenix.money": the matched threads (title · replies · last post) and a search link for the proposal number. Nothing is fetched by this lib.
  // 2.6.1 was:   // 2.6.1 (owner 2026-11-30: "can we move the timer to the right side of the tiles? Also you can see parts of the other page faintly in background"): the countdown boxes sit at the right edge of their row with the end time to their left (on a phone they stay left, stacked); the full window's background is solid — it was 97% opaque and the home page showed through.
  // 2.6.0 was:   // 2.6.0 (owner 2026-11-30, on a live Terra prop card: "can we make it so there is a countdown timer … something that shows time until it ends and is more of a visual D - H:M:S"): a live prop card COUNTS DOWN to the end of its vote — days – hours : minutes : seconds, in a row of its own under Turnout, with the end written out in UTC and in the reader's own time. It ticks once a second (one timer per page; it stops when no countdown is on screen). Amber in the last 24 hours, red in the last hour. An ESTIMATED end (a block height turned into a time) shows no seconds and says it is an estimate. The "closes in 2d 5h" pill is gone — the row says it.
  // 2.5.0 was:   // 2.5.0 (owner 2026-11-27, on a Terra proposal card: "for props can we show who voted and how they voted please — validators"): a chain-governance (x/gov) prop card carries a section "Validators — who has voted, and how". It is filled when opened, by the page's opts.validatorVotes(card, element) — this lib still fetches nothing itself. Cards of other DAOs do not get the section   // 2.4.0 (owner 2026-10-04/05: "someone building VP to make a move on the DAO"): VOTING POWER WATCH for aDAO — inputs.vp (staked per wallet now from the NFT inventory, and per wallet 1 / 7 / 30 days ago from the daily address catalog) → a 'vp' tile: stake surges (≥ 10 in a day or ≥ 25 in a week by one wallet), wallets crossing 5 % / 10 %, an open aDAO prop with its proposer's voting power, unstaked piles that could be staked (≥ 50), the biggest wallets with their 30-day change; a uniform strip of cells on the home panel.   // 2.3.0 (owner 2026-10-05): the home panel re-laid out — one row of four equal tiles (Live · Executed early · Veto lock · Recently executed with its 30-day count) and a uniform grid of DAO cells under one header; the load popup stays in the library but the home page turns it off (owner: "pretty annoying").   // 2.2.0 (owner 2026-10-04: "when you open the website the alert panel makes you aware of these props … a way to see what DAOs are tracked and what past props each one has had"): the props window opens on load at the START OF EVERY VISIT while anything is open (once per browser session; it was once per browser, so a returning visitor never saw an open vote again) with a "don't pop up until a new prop opens" opt-out; a DAOs-we-watch directory — chips on the home panel, and in the window a table of every watched governance (type, where its history comes from, props on record, passed / not passed, open now, last prop, median turnout) plus each DAO's full prop list (newest first, a row expands to the full card), DAOs without captured history read their latest 25 from the chain when opened.   // 2.1.0 (owner 2026-09-26: "why does the top prop have more details — should the others have the same?"): every prop card decodes its own messages when the capture has not (base64 wasm msgs → action + args, contract names from the catalog when the page passes nameOf), so a prop the corpus has not caught yet (CAPA #16) or a DAO outside the corpus (ampCAPA) reads like the rest. 2.0.0 (owner, 2026-09-24): PROPS ONLY on the home window — the Ecosystem tile is off (opts.ecosystem brings it back; too much to maintain);
  //   three tiles that flash while anything is open (Live · Executed early · Veto lock), a Recently-executed tile with 7-day and 30-day counts that open
  //   every DAO's executed props in that span, a vote whose end has passed is never LIVE (anchor-gov polls stay "Open" until someone calls end_poll —
  //   CAPA #13 showed live a year after its vote closed), and every prop card carries its state: vote bar, turnout against quorum, the pass line, time left.
  // 1.10.0 was:   // 1.10.0 (owner, 2026-09-22): prop:executed_early (a prop that ran before its vote closed is an ALERT while the vote is open) + the load popup is back alongside the banner (opens for alerts not yet seen; any close marks them seen). 1.9.0 (owner): the NFTs aDAO tile is OFF on the home window (opts.nfts=true brings it back) — users lean on Live Activity for NFT rows; the banner keeps Ecosystem · Props   // 1.8.0 (owner): the TLA tile + ⚙ Thresholds are OFF on the home window by default (opts.tla=true brings them back — the product and the config keep running); registry cards open with the full text expanded; a registry entry stays on the board until its status is set inactive/retired by hand   // 1.7.0 (owner): ALERT vs ACTIVITY — a tile is amber only for rows that need a look (a live vote, a wind-down, a floor drop, a threshold crossing…); ordinary activity (sales, listings, an epoch flip, an executed prop) is counted in grey and never colours a tile   // 1.6.1: gauge/epoch rows live on the TLA tile ("Gauges · Epochs"), Ecosystem is Projects · PD · Assets — the split confused the owner   // 1.6.0: TLA tile from member-data/tla-alerts (rules tuned in docs/curated/alert-thresholds.json); Ecosystem·TLA counter live; ⚙ Thresholds tab shows the config with fire rates, edits, and downloads a new file with upload directions   // 1.5.0 (owner): itemInline() — the card's facts laid out in the row's empty width on desktop (price then/now · status · parties + holdings); the expand stays for phones   // 1.4.0 (owner): default window 7d (toggle 30d); the "seen" marker marks rows NEW instead of shrinking the window; itemCard() exported so Live Activity renders the same card   // 1.3.0: NFT cards — both parties with holdings, token status, USD then/now + spread; Staking / Breaks   // 1.2.0: full text + links on registry cards, marketplace counts every venue event (notable first), props from the corpus with full description / decoded messages / Quick audit
  const H = 3600e3, D = 24 * H;
  const RULES = Object.freeze({
    WINDOW_DEFAULT_MS: 7 * D,        // owner 2026-09-17: a week by default
    WINDOW_LONG_MS: 30 * D,          // toggle
    VOTE_END_SLACK_MS: 6 * H,        // 2.0.0: an ESTIMATED vote end (height → time) may drift; past it by more than this, the vote is over
    FLOOR_DROP_PCT: 10,              // floor-history: tier floor down ≥ 10% vs the prior day
    MASS_UNSTAKE_N: 5,               // ≥ 5 NFTs unstaked in 24h → one "mass" row
    MASS_UNSTAKE_PCT: 1,             // or ≥ 1% of staked supply
    MASS_TRANSFER_N: 5,              // ≥ 5 P2P transfers from one wallet in 24h → one "mass" row
    VP_SURGE_DAY: 10, VP_SURGE_WEEK: 25,   // 2.4.0: one wallet staking this many in a day / a week → alert
    VP_LINES: [5, 10],               // 2.4.0: a wallet crossing these % of aDAO voting power (vs a week ago) → alert
    VP_PILE: 50,                     // 2.4.0: unstaked aDAO NFTs in one wallet that could become voting power at any time
    ASSET_ACTIVE: ['migrating', 'winding_down', 'watch'],          // anything else (retired, inactive, done) leaves the board
    FORUM_ACTIVE: ['discussion', 'voting', 'watch', 'passed', 'open'],  // a curated entry stays until its status is set inactive/retired by hand
  });
  const MARKER_KEY = 'tla:alert-center:seen';
  const SEEN_KEY = 'ac-seen-alerts';    // 1.10.0: localStorage — the alert keys marked seen (mark-seen in the full view); capped
  const seenSet = { get() { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); } catch (e) { return new Set(); } }, add(keys) { try { const s2 = seenSet.get(); keys.forEach(k => s2.add(k)); localStorage.setItem(SEEN_KEY, JSON.stringify([...s2].slice(-400))); } catch (e) { } } };
  const marker = {
    get() { try { const v = localStorage.getItem(MARKER_KEY); return v ? Number(v) : null; } catch (e) { return null; } },
    set(ts) { try { localStorage.setItem(MARKER_KEY, String(ts || Date.now())); } catch (e) { } },
  };
  const ago = (ts, now) => { const s = Math.max(0, (now - ts) / 1000); if (s < 90) return 'just now'; if (s < 5400) return Math.round(s / 60) + 'm ago'; if (s < 2 * D / 1000) return Math.round(s / 3600) + 'h ago'; return Math.round(s / 86400) + 'd ago'; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => (v == null || v === '' || !isFinite(Number(v))) ? null : Number(v);
  const row = (o) => ({ severity: o.severity || 'info', ts: o.ts || null, label: o.label, value: o.value == null ? '' : String(o.value), link: o.link || null, linkLabel: o.linkLabel || null, rule: o.rule, source: o.source, raw: o.raw == null ? null : o.raw, mine: !!o.mine, note: o.note || null, data: o.data || null });
  const counter = (key, label, rows, gap) => ({ key, label, n: rows.length, rows, gap: gap || null });
  // 2.2.0 — one prop → one row (the Props tiles and the DAO directory share it)
  const propRow = (c, r, sev) => row({ severity: sev || (/executed\(/.test(r) ? 'info' : 'alert'), data: { card: c, full: c.descFull || null, actions: c.decodedActions || null, rawMsgs: c.rawMsgs || null }, ts: c.endIso ? Date.parse(c.endIso) : null, label: `${c.dao}: ${c.title || '#' + c.id}`, value: c.live ? (c.daysLeft != null ? `${Number(c.daysLeft).toFixed(1)}d left` : 'voting') : c.pending ? (c.vetoUntil ? 'veto lock until ' + String(c.vetoUntil).slice(0, 10) : 'veto lock') : String(c.outcome || c.status || ''), link: c.link || null, linkLabel: 'vote / read', mine: false, rule: r, source: 'dao-governance (corpus) + live chain read', raw: { dao: c.dao, id: c.id, yes: c.yesPct != null ? Math.round(c.yesPct) : null, turnout: c.turnoutPct != null ? Number(Number(c.turnoutPct).toFixed(2)) : null, quorum: c.quorumPct != null ? c.quorumPct : null } });
  const openOf = (c) => !c.staleLive && !!(c.live || c.pending);
  function propClass(c, isOpen) { if ((isOpen || openOf)(c)) return 'open'; const s = String(c.status || c.outcome || '').toLowerCase();
    if (/execution[_ ]?failed/.test(s)) return 'exec_failed'; if (/executed|passed|execution_success/.test(s)) return 'passed'; if (/veto/.test(s)) return 'vetoed';
    if (/reject|failed/.test(s)) return 'rejected'; if (/closed|expired|stale/.test(s)) return 'closed'; if (/vote ended/.test(s)) return 'ended'; return 'other'; }
  const CLASS_UI = { open: ['open', 'amber'], passed: ['passed', 'green'], exec_failed: ['passed · execution failed', 'red'], vetoed: ['vetoed', 'red'], rejected: ['rejected', 'red'], closed: ['closed · not passed', 'gray'], ended: ['vote ended · awaiting close', 'gray'], other: ['—', 'gray'] };
  const pidNum = (c) => Number(String(c.id).replace(/\D/g, '')) || 0;
  function daoStats(cs, isOpen) {
    const by = {}; for (const c of cs) { const k = propClass(c, isOpen); by[k] = (by[k] || 0) + 1; }
    const tos = cs.map(c => num(c.turnoutPct)).filter(v => v != null).sort((a, b) => a - b); const ends = cs.map(c => c.endIso).filter(Boolean).sort();
    return { n: cs.length, by, last: cs[0] || null, first: ends[0] || null, lastEnd: ends[ends.length - 1] || null, turnoutMedian: tos.length ? tos[Math.floor(tos.length / 2)] : null, movesFunds: cs.filter(c => c.movesFunds).length,
      notPassed: (by.rejected || 0) + (by.closed || 0) + (by.vetoed || 0) };
  }
  const KIND_UI = { daodao: 'DAODAO', 'anchor-gov': 'CAPA gov contract', 'x-gov': 'Terra chain governance', astroport: 'Astroport Assembly', other: '—' };
  const HIST_UI = { corpus: 'full history · captured', live: 'latest 25 · read from the chain when opened', latest: 'latest only' };
  const HIST = {};   // DAO name → { state: 'loading' | 'done' | 'failed', cards }
  // 2.2.0 — the load popup remembers per browser SESSION (a new visit shows what is open again); the opt-out per prop set is per browser
  const keyStore = (store, key) => ({ get() { try { return new Set(JSON.parse(root[store].getItem(key) || '[]')); } catch (e) { return new Set(); } }, add(keys) { try { const s2 = this.get(); keys.forEach(k => s2.add(k)); root[store].setItem(key, JSON.stringify([...s2].slice(-400))); } catch (e) { } } });
  const popSession = keyStore('sessionStorage', 'ac-pop-session'), popMute = keyStore('localStorage', 'ac-pop-mute');
  const propKey = (r) => r.raw && r.raw.dao != null ? r.raw.dao + '|' + r.raw.id : (r.rule || '') + '|' + (r.label || '');

  // ----------------------------------------------------------------------------- build
  // inputs: { now, alertsDoc, lpPools, props:{cards, isOpen}, items (Live Activity items), chainOnlyListings, floorHistory,
  //           bblFloor:{amount, symbol}, stakedSupply, myTokens:Set, explorerUrl, txUrl(hash) }
  // opts:   { since (ms|null), windowMs }
  function build(inputs, opts) {
    const now = inputs.now || Date.now();
    // 1.6.0: the curated thresholds (member-data/tla-alerts → config.nft) override the NFT constants when present
    const NC = (inputs.tlaAlerts && inputs.tlaAlerts.config && inputs.tlaAlerts.config.nft) || {};
    const R = Object.assign({}, RULES, { FLOOR_DROP_PCT: num(NC.floor_drop_pct) ?? RULES.FLOOR_DROP_PCT, MASS_UNSTAKE_N: num(NC.mass_unstake_n) ?? RULES.MASS_UNSTAKE_N, MASS_UNSTAKE_PCT: num(NC.mass_unstake_pct) ?? RULES.MASS_UNSTAKE_PCT, MASS_TRANSFER_N: num(NC.mass_transfer_n) ?? RULES.MASS_TRANSFER_N });
    const windowMs = (opts && opts.windowMs) || RULES.WINDOW_DEFAULT_MS;
    const since = (opts && opts.since) || null;
    // 1.4.0: the window is the window; "since you last looked" only marks what is NEW (never hides what happened this week)
    const cut = now - windowMs;
    const inWin = (ts) => ts != null && ts >= cut && ts <= now + 60e3;
    const txUrl = inputs.txUrl || ((h) => h ? `https://chainsco.pe/terra2/tx/${h}` : null);
    const explorer = inputs.explorerUrl || 'nft-explorer-index.html';
    const mine = (tok) => !!(inputs.myTokens && tok != null && inputs.myTokens.has(String(tok)));
    const tiles = [];

    // --- TLA alert rows (member-data/tla-alerts): shared by the Ecosystem·TLA counter and the TLA tile ----------------
    const TA = inputs.tlaAlerts, taRows = (TA && Array.isArray(TA.rows)) ? TA.rows.filter(r => inWin(Date.parse(r.ts))) : null;
    const taRow = (r) => row({ severity: r.rule === 'epoch_flip' ? 'info' : 'alert', ts: Date.parse(r.ts), label: r.label, value: r.value, link: 'tla-stats.html', linkLabel: 'TLA stats', rule: 'tla:' + r.rule, source: 'member-data/tla-alerts (docs/curated/alert-thresholds.json)', raw: r.raw, data: { tla: r } });
    const pick = (...rules) => taRows ? taRows.filter(r => rules.includes(r.rule)).map(taRow) : [];
    // --- Ecosystem ---------------------------------------------------------------
    // 2.0.0: off by default (owner: too hard to maintain, refocus on props); opts.ecosystem = true brings it back
    if (opts && opts.ecosystem) {
      const doc = inputs.alertsDoc, entries = (doc && Array.isArray(doc.alerts)) ? doc.alerts : [];
      const assets = entries.filter(a => a.kind === 'asset' && RULES.ASSET_ACTIVE.includes(a.status)).map(a => {
        const pools = (inputs.lpPools || []).filter(p => (p.alerts || []).some(x => x.kind === 'asset' && x.id === a.id));
        const vp = pools.reduce((s, p) => s + (num(p.vp) || 0), 0), staked = pools.reduce((s, p) => s + (num(p.staked_usd) || 0), 0);
        const tot = (inputs.lpPools || []).reduce((s, p) => s + (num(p.vp) || 0), 0);
        return row({ severity: 'alert', ts: a.dates && a.dates.announced ? Date.parse(a.dates.announced) : null, label: a.headline, value: pools.length ? `${pools.length} TLA gauge${pools.length === 1 ? '' : 's'} · ${tot ? (vp / tot * 100).toFixed(1) + '% of VP' : ''}${staked ? ' · $' + Math.round(staked).toLocaleString() + ' staked' : ''}` : (a.deadline ? 'by ' + a.deadline : ''), link: a.source_url || null, linkLabel: a.source_url ? 'source' : null, rule: 'asset:' + a.status, source: 'docs/curated/alerts.json', raw: { id: a.id, deadline: a.deadline, pools: pools.map(p => p.name) }, note: a.action, data: { entry: a, pools: pools.slice().sort((x, y) => (num(y.vp) || 0) - (num(x.vp) || 0)), totalVp: tot } });
      });
      const forum = entries.filter(a => a.kind === 'forum' && RULES.FORUM_ACTIVE.includes(a.status)).map(a => row({ severity: a.status === 'watch' ? 'info' : 'alert', ts: a.dates && a.dates.opened ? Date.parse(a.dates.opened) : null, label: a.headline, value: (a.project ? a.project + ' · ' : '') + a.status, link: a.source_url, linkLabel: 'read the thread', rule: 'forum:' + a.status, source: 'docs/curated/alerts.json', raw: { id: a.id, pools: a.affects && a.affects.pool_names }, note: a.summary || a.action, data: { entry: a, pools: (inputs.lpPools || []).filter(p => (p.alerts || []).some(x => x.kind === 'forum' && x.id === a.id)) } }));
      tiles.push({ key: 'ecosystem', title: 'Ecosystem', counters: [
        counter('projects', 'Projects', forum),
        counter('pd', 'PD', [], 'Phoenix Directive drift — not captured yet'),
        counter('assets', 'Assets', assets),
      ] });
    }
    // --- TLA (member-data/tla-alerts product; rules + thresholds in docs/curated/alert-thresholds.json) ----------
    // 1.8.0: off by default — the owner found it more confusing than helpful on the home page; opts.tla = true enables.
    if (opts && opts.tla) {
      const gap = taRows ? null : 'member-data/tla-alerts not published yet';
      tiles.push({ key: 'tla', title: 'TLA', counters: [counter('gauges', 'Gauges · Epochs', pick('gauge_set_change', 'epoch_flip'), gap), counter('vp', 'VP moves', pick('bucket_vp_move', 'pool_vp_move'), gap), counter('liq', 'Liquidity · Volume', pick('pool_liquidity_move', 'pool_volume_spike'), gap), counter('apr', 'APR', pick('pool_apr_move'), gap)] });
    }
    // --- Props -------------------------------------------------------------------
    {
      const all = (inputs.props && inputs.props.cards) || [];
      const isOpen0 = (inputs.props && inputs.props.isOpen) || ((c) => !!(c.live || c.pending));
      // 2.0.0: a vote whose end is behind us is not live, whatever the chain's status says (anchor-gov keeps a poll "in_progress"/"Open"
      // until someone calls end_poll). Slack for estimated ends (a height turned into a time).
      const ended = (c) => !!(c.live && c.endIso && Date.parse(c.endIso) < now - R.VOTE_END_SLACK_MS);
      const cards = all.map(c => ended(c) ? Object.assign({}, c, { live: false, status: 'vote ended — awaiting close', staleLive: true, daysLeft: null }) : c);
      const isOpen = (c) => !c.staleLive && isOpen0(c);
      const prow = (c, r) => propRow(c, r);   // 2.2.0: shared with the DAO directory
      const live = cards.filter(c => isOpen(c) && c.live).map(c => prow(c, 'prop:live'));
      const veto = cards.filter(c => isOpen(c) && c.pending && !c.live).map(c => prow(c, 'prop:veto_lock'));
      const done = (c) => /^(executed|passed|execution_success)$/i.test(String(c.status || c.outcome || ''));
      // 1.10.0 (owner, PD A265/A266): a prop that EXECUTED while its voting window is still open — an alert while the vote is open
      const early = cards.filter(c => !isOpen(c) && !c.staleLive && done(c) && c.endIso && Date.parse(c.endIso) > now).map(c => { const left = (Date.parse(c.endIso) - now) / D; const r = prow(c, 'prop:executed_early'); r.severity = 'alert'; r.value = `EXECUTED with ${left >= 1 ? Math.round(left) + ' day' + (Math.round(left) === 1 ? '' : 's') : Math.max(1, Math.round(left * 24)) + 'h'} of voting left`; return r; });
      // Recently executed — both spans at once (the tile shows 7 days and 30 days side by side); the date is the vote's end
      const execIn = (ms) => cards.filter(c => !isOpen(c) && done(c) && c.endIso && Date.parse(c.endIso) >= now - ms && Date.parse(c.endIso) <= now + 60e3).map(c => prow(c, 'prop:executed(voting_end_in_' + Math.round(ms / D) + 'd)'));
      tiles.push({ key: 'props', title: 'Props · open now', kind: 'props', counters: [
        counter('live', 'Live', live),
        counter('early', 'Executed early', early, early.length ? null : 'a prop that executes before its vote closes shows here while the vote is still open'),
        counter('veto', 'Veto lock', veto),
      ] });
      tiles.push({ key: 'executed', title: 'Recently executed', kind: 'record', counters: [counter('d7', 'Past 7 days', execIn(7 * D)), counter('d30', 'Past 30 days', execIn(30 * D))] });
      // 2.2.0 — the DAOs we watch: every governance the page reads, with what we hold on each (inputs.daos = [{ name, kind, link, history }])
      if (Array.isArray(inputs.daos) && inputs.daos.length) {
        const byDao = {}; for (const c of cards) (byDao[c.dao] = byDao[c.dao] || []).push(c);
        const known = new Set(inputs.daos.map(d => d.name));
        const list = [...inputs.daos, ...Object.keys(byDao).filter(n => !known.has(n)).map(n => ({ name: n, kind: 'other', history: 'latest' }))];
        const dir = list.map(d => { const cs = (byDao[d.name] || []).slice().sort((a, b) => pidNum(b) - pidNum(a)); return { dao: d, cards: cs, stats: daoStats(cs, isOpen) }; });
        tiles.push({ key: 'daos', title: 'DAOs we watch', kind: 'directory', directory: dir, counters: [counter('overview', 'All DAOs', []), ...dir.map((x, i) => counter('dao' + i, x.dao.name, x.cards.map(c => propRow(c, isOpen(c) ? 'prop:open' : 'prop:history', isOpen(c) ? 'alert' : 'info'))))] });
      }
    }
    // --- Voting power · aDAO (2.4.0) ------------------------------------------------
    if (inputs.vp && inputs.vp.now && inputs.vp.total > 0) {
      const V = inputs.vp, tot = V.total, nm = (a) => (V.names && V.names[a]) || null;
      const who = (a) => `${nm(a) ? nm(a) + ' · ' : ''}${a.slice(0, 10)}…${a.slice(-6)}`;
      const pctOf = (n, t) => t > 0 ? n / t * 100 : 0, f1 = (x) => x.toFixed(1) + '%';
      const tot7 = V.d7 ? Object.values(V.d7).reduce((a, b) => a + b, 0) : null;
      const vrow = (o) => row(Object.assign({ source: 'NFT inventory (now) + daily address catalog (1 / 7 / 30 days ago)', link: 'https://chainsco.pe/terra2/address/' + o.addr, linkLabel: 'wallet' }, o));
      const surge = [], cross = [], top = [], piles = [], prop = [];
      for (const [a, n] of Object.entries(V.now)) {
        const d1 = V.d1 ? (V.d1[a] || 0) : null, d7 = V.d7 ? (V.d7[a] || 0) : null;
        const up1 = d1 != null ? n - d1 : null, up7 = d7 != null ? n - d7 : null;
        if ((up1 != null && up1 >= R.VP_SURGE_DAY) || (up7 != null && up7 >= R.VP_SURGE_WEEK)) surge.push(vrow({ severity: 'alert', addr: a, label: `${who(a)} staked ${up1 != null && up1 >= R.VP_SURGE_DAY ? up1 + ' in a day' : up7 + ' in a week'}`, value: `now ${n} = ${f1(pctOf(n, tot))} of aDAO voting power${d7 != null && d7 === 0 ? ' · a new staker' : ''}`, rule: `vp:stake_surge≥${R.VP_SURGE_DAY}/day|${R.VP_SURGE_WEEK}/week`, raw: { now: n, day_ago: d1, week_ago: d7 } }));
        for (const L of R.VP_LINES) { const was = d7 != null && tot7 ? pctOf(d7, tot7) : null; if (pctOf(n, tot) >= L && was != null && was < L && n > d7) cross.push(vrow({ severity: 'alert', addr: a, label: `${who(a)} crossed ${L}% of aDAO voting power`, value: `${f1(was)} a week ago → ${f1(pctOf(n, tot))} now (${n} staked)`, rule: `vp:crossed_${L}pct`, raw: { now: n, week_ago: d7 } })); }
      }
      Object.entries(V.now).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([a, n], i) => { const d30 = V.d30 ? (V.d30[a] || 0) : null; const ch = d30 != null ? n - d30 : null;
        top.push(vrow({ severity: 'info', addr: a, label: `#${i + 1} ${who(a)}`, value: `${n} staked = ${f1(pctOf(n, tot))}${ch ? ` · ${ch > 0 ? '+' : ''}${ch} in 30 days` : ''}${V.liquid && V.liquid[a] ? ` · ${V.liquid[a]} more unstaked` : ''}`, rule: 'vp:top_wallets', raw: { now: n, d30, liquid: V.liquid ? V.liquid[a] || 0 : null } })); });
      Object.entries(V.liquid || {}).filter(([, n]) => n >= R.VP_PILE).sort((a, b) => b[1] - a[1]).forEach(([a, n]) => { const s0 = V.now[a] || 0;
        piles.push(vrow({ severity: 'info', addr: a, label: `${who(a)} holds ${n} unstaked`, value: `could stake at any time → ${s0 + n} = ${f1(pctOf(s0 + n, tot + n))} of voting power${s0 ? ` (has ${s0} staked now)` : ''}`, rule: `vp:unstaked_pile≥${R.VP_PILE}`, raw: { liquid: n, staked: s0 } })); });
      for (const c of ((inputs.props && inputs.props.cards) || []).filter(c => c.dao === 'aDAO' && (c.live || c.pending) && !c.staleLive)) { const a = c.proposer; const n = a ? (V.now[a] || 0) : null; const d7 = a && V.d7 ? (V.d7[a] || 0) : null;
        prop.push(row({ severity: 'alert', label: `aDAO #${c.id} open — ${c.title || ''}`, value: a ? `proposed by ${who(a)} · ${n} staked = ${f1(pctOf(n, tot))}${d7 != null && n - d7 ? ` (${n - d7 > 0 ? '+' : ''}${n - d7} in the week before)` : ''}` : 'proposer not in this read', link: c.link || null, linkLabel: 'vote / read', rule: 'vp:new_adao_prop', source: 'governance read + NFT inventory', raw: { proposer: a || null, staked: n } })); }
      const t3 = Object.values(V.now).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
      tiles.push({ key: 'vp', title: 'Voting power · aDAO', kind: 'vp', vp: { total: tot, total7: tot7, top1: top[0] ? top[0].raw.now : 0, top3: t3, top1Label: top[0] ? top[0].label.replace(/^#1 /, '') : '' }, counters: [
        counter('surge', 'Stake surges', surge, V.d1 || V.d7 ? null : 'the daily address catalog for yesterday / last week did not load — surges cannot be measured'),
        counter('cross', 'Crossed 5% / 10%', cross, V.d7 ? null : 'last week\'s address catalog did not load'),
        counter('prop', 'aDAO prop open', prop),
        counter('piles', 'Could stake (unstaked piles)', piles),
        counter('top', 'Biggest wallets', top),
      ] });
    }
    // --- NFTs aDAO ---------------------------------------------------------------
    // 1.9.0 (owner 2026-09-20): OFF on the home window — the Alert Center is for ecosystem-specific alerts; NFT activity lives
    // in Live Activity (episodes, tiers, the deal filter). opts.nfts = true brings the tile back; its rules still read the
    // legacy per-token rows the feed keeps building (__activityItems).
    if (opts && opts.nfts) {
      const items = (inputs.items || []).filter(x => x.col === 'adao' && inWin(x.ts));
      const tokLink = (t) => t != null ? `${explorer}?search=${encodeURIComponent(String(t))}` : explorer;
      const ALERT_NFT = /^nft:(listing_new_floor|chain_only_listing|floor_drop|mass_|break)/;
      const mk = (x, r, extra) => row(Object.assign({ severity: ALERT_NFT.test(r) ? 'alert' : 'info', ts: x.ts, label: `#${x.token != null ? x.token : '?'} ${x.label}`, value: x.sub || '', link: x.tx ? txUrl(x.tx) : tokLink(x.token), linkLabel: x.tx ? 'tx' : 'explorer', rule: r, source: x.tx ? 'ledger / transfers' : 'flows', raw: { token: x.token, tx: x.tx }, mine: mine(x.token), data: { item: x } }, extra || {}));
      // marketplace
      const sales = items.filter(x => x.kind === 'sale').map(x => mk(x, 'nft:sale'));
      const floorAmt = inputs.bblFloor && num(inputs.bblFloor.amount);
      const listings = items.filter(x => x.kind === 'listing').map(x => { const a = num(x.amt); const newFloor = a != null && floorAmt != null && x.sym === (inputs.bblFloor.symbol || 'bLUNA') && a <= floorAmt; return newFloor ? mk(x, 'nft:listing_new_floor', { value: `sets the floor · ${x.sub || ''}`, raw: { token: x.token, amt: a, floor: floorAmt } }) : null; }).filter(Boolean);
      const chainOnly = (inputs.chainOnlyListings || []).map(l => row({ severity: 'alert', ts: l.ts || null, label: `#${l.tokenId} listed on-chain only · not on BBL's UI`, value: `${(num(l.price) || 0).toLocaleString()} ${l.priceToken || 'bLUNA'}${l.priceUsd ? ' · $' + Number(l.priceUsd).toFixed(2) : ''}`, link: tokLink(l.tokenId), linkLabel: 'explorer', rule: 'nft:chain_only_listing', source: 'nft-inventory C.6 (listing.source = chain_only)', raw: { token: l.tokenId, auction: l.auctionId }, mine: mine(l.tokenId), data: { listing: l } }));
      const drops = [];
      const fh = inputs.floorHistory;   // { tier: [{date, floor_usd}] } newest-last
      if (fh) for (const tier of Object.keys(fh)) { const s = (fh[tier] || []).filter(p => num(p.floor_usd) != null); if (s.length < 2) continue; const a = s[s.length - 2], b = s[s.length - 1]; const ts = Date.parse(b.date); if (!inWin(ts)) continue; const pct = (b.floor_usd - a.floor_usd) / a.floor_usd * 100; if (pct <= -R.FLOOR_DROP_PCT) drops.push(row({ severity: 'alert', ts, label: `${tier} floor down ${Math.abs(pct).toFixed(0)}%`, value: `$${a.floor_usd.toFixed(2)} → $${b.floor_usd.toFixed(2)}`, link: explorer, linkLabel: 'explorer', rule: `nft:floor_drop≥${R.FLOOR_DROP_PCT}%`, source: 'floor-history', raw: { tier, from: a.floor_usd, to: b.floor_usd } })); }
      // 1.2.0 (owner): the counter is EVERY venue event in the window — sales, listings, delistings, bids — with the notable
      // ones (sale · listing that sets the floor · chain-only listing · floor drop) flagged and sorted first.
      const notableSet = new Set([...sales, ...listings].map(r => r.raw && r.raw.token + '|' + r.rule));
      const plain = items.filter(x => ['listing', 'delisting', 'bid'].includes(x.kind) && !listings.some(l => l.raw.token === x.token && l.ts === x.ts)).map(x => mk(x, 'nft:' + x.kind));
      for (const r of [...sales, ...listings, ...chainOnly, ...drops]) r.notable = true;
      const market = [...sales, ...listings, ...chainOnly, ...drops, ...plain].sort((a, b) => ((b.notable ? 1 : 0) - (a.notable ? 1 : 0)) || ((b.ts || 0) - (a.ts || 0)));
      // staking
      const stk = items.filter(x => ['staked', 'unstaked', 'break', 'claimed'].includes(x.kind));
      const unst = stk.filter(x => x.kind === 'unstaked');
      const massN = unst.filter(x => x.ts >= now - D).length;
      const massPct = inputs.stakedSupply ? massN / inputs.stakedSupply * 100 : null;
      const staking = [];
      if (massN >= R.MASS_UNSTAKE_N || (massPct != null && massPct >= R.MASS_UNSTAKE_PCT)) staking.push(row({ severity: 'alert', ts: unst[0].ts, label: `Mass unstake: ${massN} NFTs in 24h`, value: massPct != null ? `${massPct.toFixed(2)}% of staked` : '', link: '#live-activity', linkLabel: 'feed', rule: `nft:mass_unstake≥${R.MASS_UNSTAKE_N}|${R.MASS_UNSTAKE_PCT}%`, source: 'ledger', raw: { n: massN, pct: massPct }, mine: unst.some(x => mine(x.token)), data: { tokens: unst.map(x => x.token) } }));
      for (const x of stk) staking.push(mk(x, 'nft:' + x.kind));
      // p2p
      const p2p = items.filter(x => x.kind === 'transferred');
      const bySender = {}; for (const x of p2p) if (x.from && x.ts >= now - D) (bySender[x.from] = bySender[x.from] || []).push(x);
      const p2pRows = [];
      for (const [from, xs] of Object.entries(bySender)) if (xs.length >= R.MASS_TRANSFER_N) p2pRows.push(row({ severity: 'alert', ts: xs[0].ts, label: `Mass transfer: ${xs.length} NFTs from ${from.slice(0, 12)}…`, value: '', link: `https://chainsco.pe/terra2/address/${from}`, linkLabel: 'wallet', rule: `nft:mass_transfer≥${R.MASS_TRANSFER_N}`, source: 'ledger / transfers', raw: { from, n: xs.length }, mine: xs.some(x => mine(x.token)), data: { tokens: xs.map(x => x.token), from } }));
      for (const x of p2p) p2pRows.push(mk(x, 'nft:transfer'));
      tiles.push({ key: 'nfts-adao', title: 'NFTs aDAO', counters: [counter('market', 'Marketplace', market), counter('staking', 'Staking / Breaks', staking), counter('p2p', 'P2P', p2pRows, null)] });
    }
    for (const t of tiles) {
      for (const c of t.counters) { for (const r of c.rows) { r.isNew = !!(since && r.ts && r.ts > since); if (r.mine) r.severity = 'alert'; } c.rows.sort((a, b) => ((b.severity === 'alert') - (a.severity === 'alert')) || ((b.notable ? 1 : 0) - (a.notable ? 1 : 0)) || ((b.ts || 0) - (a.ts || 0))); c.alerts = c.rows.filter(r => r.severity === 'alert').length; }
      t.newCount = t.counters.reduce((s, c) => s + c.rows.filter(r => r.isNew).length, 0);
      t.total = t.counters.reduce((s, c) => s + c.n, 0);
      t.alerts = t.counters.reduce((s, c) => s + c.alerts, 0);
      t.mine = t.counters.some(c => c.rows.some(r => r.mine));
      // 1.7.0: colour follows ALERTS, never activity — green with activity is "things happened, nothing needs you"
      t.state = t.mine ? 'red' : t.alerts > 0 ? 'amber' : 'green';
      if (t.kind === 'record' || t.kind === 'directory') t.state = 'none';
      if (t.kind === 'vp' && !t.alerts) t.state = 'none';   // 2.4.0: quiet unless a rule fired   // 2.0.0: history, never a call to action (2.2.0: the directory too)
    }
    return { tiles, meta: { version: VERSION, now, cut, since, windowMs, rules: RULES } };
  }

  // ----------------------------------------------------------------------------- render
  const CSS = `
  .ac-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
  .ac-tile{position:relative;border-radius:.75rem;padding:12px 14px;cursor:pointer;background:rgba(17,24,39,.6);border:1px solid rgba(55,65,81,.6);transition:transform .12s}
  .ac-tile:hover{transform:translateY(-1px)}
  .ac-tile .ac-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#9ca3af;display:flex;align-items:center;gap:6px}
  .ac-tile .ac-counters{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px 12px;font-family:monospace;font-size:12px;color:#d1d5db}
  .ac-tile .ac-counters b{color:#fff}
  .ac-tile[data-state=green]{border-color:rgba(16,185,129,.55);box-shadow:0 0 0 1px rgba(16,185,129,.15),0 0 14px rgba(16,185,129,.18)}
  .ac-tile[data-state=green] .ac-dot{background:#10b981;box-shadow:0 0 8px rgba(16,185,129,.9)}
  .ac-tile[data-state=amber]{border-color:rgba(245,158,11,.7);animation:acPulse 1.8s ease-in-out infinite}
  .ac-tile[data-state=amber] .ac-dot{background:#f59e0b;box-shadow:0 0 8px rgba(245,158,11,.9)}
  .ac-tile[data-state=red]{border-color:rgba(239,68,68,.8);box-shadow:0 0 0 1px rgba(239,68,68,.25),0 0 14px rgba(239,68,68,.3)}
  .ac-tile[data-state=red] .ac-dot{background:#ef4444;box-shadow:0 0 8px rgba(239,68,68,.9)}
  .ac-dot{width:8px;height:8px;border-radius:9999px;display:inline-block}
  @keyframes acPulse{0%,100%{box-shadow:0 0 0 1px rgba(245,158,11,.2),0 0 10px rgba(245,158,11,.25)}50%{box-shadow:0 0 0 1px rgba(245,158,11,.45),0 0 22px rgba(245,158,11,.55)}}
  .ac-tab{font-size:11px;padding:3px 10px;border-radius:9999px;border:1px solid rgba(255,255,255,.12);color:#9ca3af;cursor:pointer;background:transparent}
  .ac-tab.active{color:#fff;border-color:rgba(255,255,255,.4);background:rgba(255,255,255,.06)}
  .ac-tab b{font-family:monospace;margin-left:4px}
  .ac-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
  .ac-head .ac-quiet{font-size:12px;color:#10b981;font-weight:600}
  .ac-head .ac-busy{font-size:12px;color:#f59e0b;font-weight:600}
  .ac-head .ac-win{display:flex;gap:4px}
  /* ---- full-page window ---- */
  .ac-full{position:fixed;inset:0;z-index:70;background:#06080c;display:flex;flex-direction:column;color:#e5e7eb}
  .ac-full-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.1);flex-wrap:wrap}
  .ac-full-head .t{font-size:15px;font-weight:800;color:#fff;display:flex;align-items:center;gap:8px}
  .ac-full-head .s{font-size:11px;color:#9ca3af}
  .ac-full-body{display:grid;grid-template-columns:260px 1fr;min-height:0;flex:1}
  @media (max-width:820px){.ac-full-body{grid-template-columns:1fr;grid-template-rows:auto 1fr}}
  .ac-rail{overflow-y:auto;border-right:1px solid rgba(255,255,255,.08);padding:12px}
  @media (max-width:820px){.ac-rail{border-right:0;border-bottom:1px solid rgba(255,255,255,.08);display:flex;gap:8px;overflow-x:auto;padding:8px 12px}.ac-rail .ac-rt{min-width:220px}}
  .ac-rt{border-radius:.6rem;border:1px solid rgba(255,255,255,.08);padding:10px 12px;margin-bottom:10px;background:rgba(255,255,255,.02)}
  .ac-rt[data-state=amber]{border-color:rgba(245,158,11,.5)}.ac-rt[data-state=red]{border-color:rgba(239,68,68,.6)}.ac-rt[data-state=green]{border-color:rgba(16,185,129,.35)}
  .ac-rt .n{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#9ca3af;display:flex;gap:6px;align-items:center;margin-bottom:6px}
  .ac-rc{display:flex;justify-content:space-between;align-items:center;width:100%;padding:5px 8px;border-radius:.4rem;font-size:12px;color:#d1d5db;background:transparent;border:1px solid transparent;cursor:pointer;text-align:left}
  .ac-rc:hover{background:rgba(255,255,255,.04)}.ac-rc.active{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.18);color:#fff}
  .ac-rc b{font-family:monospace}.ac-rc.zero{color:#6b7280}
  .ac-main{overflow-y:auto;padding:16px 20px}
  .ac-main h2{font-size:13px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.06em;margin:0 0 12px}
  .ac-card{border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.025);border-radius:.75rem;padding:14px 16px;margin-bottom:12px}
  .ac-card.mine{border-color:rgba(239,68,68,.6)}
  .ac-card .h{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}
  .ac-card .h .ttl{font-size:15px;font-weight:700;color:#fff;line-height:1.3}
  .ac-card .h .meta{font-size:11px;color:#9ca3af;font-family:monospace;white-space:nowrap}
  .ac-card .body{font-size:13px;color:#d1d5db;margin-top:8px;line-height:1.5}
  .ac-card .act{margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .ac-card .act a{font-size:12px;color:#67e8f9;text-decoration:none;border:1px solid rgba(103,232,249,.35);padding:4px 10px;border-radius:9999px}
  .ac-card .why{margin-top:10px;font-size:10px;color:#4b5563;font-family:monospace;word-break:break-all}
  .ac-pill{display:inline-block;font-size:10px;font-weight:700;padding:2px 8px;border-radius:9999px;border:1px solid;margin-right:6px;text-transform:uppercase;letter-spacing:.04em}
  .ac-pill.amber{color:#fbbf24;border-color:rgba(251,191,36,.5)}.ac-pill.cyan{color:#67e8f9;border-color:rgba(103,232,249,.5)}.ac-pill.red{color:#f87171;border-color:rgba(248,113,113,.5)}.ac-pill.green{color:#34d399;border-color:rgba(52,211,153,.5)}.ac-pill.gray{color:#9ca3af;border-color:rgba(156,163,175,.4)}
  .ac-bar{height:8px;border-radius:9999px;background:rgba(255,255,255,.06);overflow:hidden;display:flex;margin-top:6px}
  .ac-bar i{display:block;height:100%}.ac-bar .y{background:#10b981}.ac-bar .no{background:#ef4444}.ac-bar .ab{background:#6b7280}
  .ac-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:12px;margin-top:8px}.ac-kv dt{color:#6b7280}.ac-kv dd{margin:0;color:#e5e7eb;font-family:monospace}
  table.ac-t{width:100%;border-collapse:collapse;font-size:12px;margin-top:10px}table.ac-t th{text-align:left;color:#6b7280;font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:.05em;padding:4px 8px;border-bottom:1px solid rgba(255,255,255,.08)}table.ac-t td{padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.05);font-family:monospace;color:#d1d5db}table.ac-t td.n{text-align:right}
  .ac-tl{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px}.ac-tl li{border:1px solid rgba(255,255,255,.08);border-radius:.5rem;padding:6px 8px;font-size:11px}.ac-tl li b{display:block;font-family:monospace;color:#fff;font-size:12px}.ac-tl li.past{opacity:.5}.ac-tl li.next{border-color:rgba(251,191,36,.6)}
  .ac-nft{display:grid;grid-template-columns:72px 1fr;gap:12px;align-items:center}.ac-nft img{width:72px;height:72px;border-radius:.5rem;object-fit:cover;background:#111827}
  .ac-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ac-chips span{font-family:monospace;font-size:11px;padding:2px 6px;border-radius:.3rem;background:rgba(255,255,255,.06)}
  .ac-more{margin-top:10px;border:1px solid rgba(255,255,255,.1);border-radius:.5rem;padding:6px 10px;font-size:12px}.ac-more summary{cursor:pointer;color:#67e8f9;font-weight:600}.ac-more[open] summary{margin-bottom:6px}
  .ac-long{font-size:13px;color:#d1d5db;line-height:1.55;max-width:900px}.ac-long p{margin:0 0 10px}
  .ac-pre{font-size:11px;color:#d1d5db;background:rgba(0,0,0,.35);border-radius:.4rem;padding:8px;overflow:auto;max-height:340px;white-space:pre-wrap;word-break:break-word}
  .ac-status{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ac-venue{font-size:11px;color:#9ca3af}
  .ac-price{margin-top:8px;font-size:13px;color:#d1d5db;font-family:monospace}.ac-price b{color:#fff}.ac-neg{color:#f87171}.ac-pos{color:#34d399}
  .ac-parties{margin-top:8px;display:grid;gap:6px}.ac-party{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:12px;align-items:baseline}.ac-party .ac-role{color:#6b7280;font-size:10px;text-transform:uppercase;letter-spacing:.05em}.ac-party a{color:#e5e7eb;text-decoration:none;font-weight:600}.ac-party .ac-addr{color:#6b7280;font-family:monospace;font-weight:400;font-size:11px;margin-left:4px}.ac-party .ac-hold{grid-column:2;color:#9ca3af;font-family:monospace;font-size:11px}
  .ac-inline{display:flex;flex-direction:column;gap:3px;align-items:flex-end;font-size:11px;color:#9ca3af;min-width:0}
  .ac-il-price{font-family:monospace;color:#d1d5db;white-space:nowrap}.ac-il-status{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
  .ac-il-parties{display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-end}.ac-il-party{display:inline-flex;gap:5px;align-items:baseline;white-space:nowrap}.ac-il-party a{color:#e5e7eb;text-decoration:none;font-weight:600}.ac-il-hold{font-family:monospace;color:#6b7280}
  @media (max-width:767px){.ac-inline{display:none}}
  .ac-params{display:flex;flex-wrap:wrap;gap:8px 14px;margin-top:8px}.ac-params label{display:inline-flex;flex-direction:column;font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:.05em}.ac-params input{margin-top:2px;width:120px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.15);border-radius:.35rem;color:#fff;font-family:monospace;font-size:12px;padding:3px 6px}
  .ac-rates{margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#9ca3af}.ac-rates span.cur{color:#fbbf24}.ac-rates b{color:#fff;font-family:monospace}
  .ac-rt[data-state=none]{border-color:rgba(255,255,255,.12)}
  .ac-n-alert{color:#fbbf24}.ac-n-info{color:#9ca3af;font-weight:600}.ac-n-more{color:#6b7280;font-style:normal;font-size:10px;margin-left:2px}
  .ac-empty{color:#6b7280;font-size:13px;padding:24px 4px}
  .ac-gap{border:1px dashed rgba(255,255,255,.15);border-radius:.6rem;padding:12px 14px;color:#9ca3af;font-size:12px}
  /* 2.0.0 — the props home: three tiles that flash while open, one record tile under them */
  .ac-ph{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:12px}
  .ac-ph .t{font-size:13px;font-weight:700;color:#e5e7eb}.ac-ph .s{font-size:11px;color:#6b7280}
  .ac-pgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
  @media (max-width:640px){.ac-pgrid{grid-template-columns:1fr}}
  .ac-big{--c:#9ca3af;position:relative;border-radius:.8rem;padding:14px 16px;cursor:pointer;background:rgba(17,24,39,.6);border:1px solid rgba(55,65,81,.6);transition:transform .12s;text-align:left;color:#e5e7eb;font:inherit;width:100%}
  .ac-big:hover{transform:translateY(-1px)}
  .ac-big .k{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#9ca3af;display:flex;align-items:center;gap:7px}
  .ac-big .v{font-size:40px;font-weight:800;line-height:1.05;margin-top:6px;font-family:ui-monospace,monospace;color:#4b5563}
  .ac-big .d{font-size:11px;color:#6b7280;margin-top:4px;min-height:1.4em}
  .ac-big .ac-dot{background:#374151}
  .ac-big[data-on="1"]{border-color:var(--c);animation:acFlash 1.6s ease-in-out infinite}
  .ac-big[data-on="1"] .v{color:var(--c);animation:acNum 1.6s ease-in-out infinite}
  .ac-big[data-on="1"] .k{color:#e5e7eb}.ac-big[data-on="1"] .ac-dot{background:var(--c);box-shadow:0 0 8px var(--c)}
  .ac-big[data-k=live]{--c:#f59e0b}.ac-big[data-k=early]{--c:#ef4444}.ac-big[data-k=veto]{--c:#a78bfa}
  @keyframes acFlash{0%,100%{box-shadow:0 0 0 1px color-mix(in srgb,var(--c) 25%,transparent),0 0 10px color-mix(in srgb,var(--c) 20%,transparent)}50%{box-shadow:0 0 0 1px color-mix(in srgb,var(--c) 60%,transparent),0 0 26px color-mix(in srgb,var(--c) 55%,transparent)}}
  @keyframes acNum{0%,100%{opacity:1}50%{opacity:.55}}
  @media (prefers-reduced-motion:reduce){.ac-big[data-on="1"],.ac-big[data-on="1"] .v{animation:none}}
  .ac-exec{margin-top:12px;border-radius:.8rem;padding:12px 16px;background:rgba(17,24,39,.6);border:1px solid rgba(55,65,81,.6);display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .ac-exec .k{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#9ca3af;margin-right:auto;display:flex;gap:7px;align-items:center}
  .ac-exec .k i{color:#10b981}
  .ac-row4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
  @media (max-width:900px){.ac-row4{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .ac-big[data-k=exec]{--c:#10b981}.ac-big[data-k=exec] .v{color:#34d399}.ac-big[data-k=exec] .d b{color:#d1d5db}
  .ac-dwrap{margin-top:12px;border-radius:.8rem;padding:12px 14px;background:rgba(17,24,39,.6);border:1px solid rgba(55,65,81,.6)}
  .ac-dhd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
  .ac-dhd .k{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#9ca3af;display:flex;gap:7px;align-items:center}.ac-dhd .k i{color:#22d3ee}
  .ac-dall{font:inherit;font-size:11px;color:#67e8f9;background:transparent;border:0;cursor:pointer;padding:2px 4px}.ac-dall:hover{text-decoration:underline}
  .ac-vgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
  @media (max-width:1000px){.ac-vgrid{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media (max-width:640px){.ac-vgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .ac-dcell.ac-vcell .nm{font-size:20px;font-family:ui-monospace,monospace;font-weight:700}
  .ac-dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
  @media (max-width:640px){.ac-dgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .ac-dcell{font:inherit;text-align:left;display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:.6rem;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.02);color:#e5e7eb;cursor:pointer;min-height:48px}
  .ac-dcell:hover{border-color:rgba(34,211,238,.5)}
  .ac-dcell .nm{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ac-dcell .ct{font-size:11px;color:#6b7280;font-family:ui-monospace,monospace}.ac-dcell .ct i{font-style:normal;color:#f59e0b;font-weight:700}
  .ac-dcell[data-on="1"]{border-color:rgba(245,158,11,.6);background:rgba(245,158,11,.05)}
  .ac-daos{margin-top:12px;border-radius:.8rem;padding:12px 16px;background:rgba(17,24,39,.6);border:1px solid rgba(55,65,81,.6);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .ac-daos .k{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#9ca3af;display:flex;gap:7px;align-items:center;margin-right:4px}
  .ac-daos .k i{color:#22d3ee}
  .ac-dchip{font:inherit;font-size:11px;padding:4px 10px;border-radius:9999px;border:1px solid rgba(255,255,255,.12);background:transparent;color:#d1d5db;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
  .ac-dchip:hover{border-color:rgba(34,211,238,.6);color:#fff}
  .ac-dchip b{font-family:ui-monospace,monospace;color:#9ca3af;font-weight:600}
  .ac-dchip i{font-style:normal;color:#f59e0b;font-weight:700}
  .ac-dchip.on{border-color:rgba(245,158,11,.7);color:#fff}
  table.ac-dir tbody tr{cursor:pointer}table.ac-dir tbody tr:hover{background:rgba(255,255,255,.04)}
  .ac-plist details{border-bottom:1px solid rgba(255,255,255,.06)}
  .ac-plist summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:150px 64px 1fr auto;gap:10px;align-items:baseline;padding:7px 4px;font-size:12px}
  .ac-plist summary::-webkit-details-marker{display:none}
  .ac-plist summary:hover{background:rgba(255,255,255,.03)}
  .ac-plist .id{font-family:ui-monospace,monospace;color:#9ca3af}.ac-plist .tt{color:#e5e7eb}.ac-plist .mt{font-family:ui-monospace,monospace;font-size:11px;color:#6b7280;white-space:nowrap}
  @media (max-width:640px){.ac-plist summary{grid-template-columns:1fr auto}.ac-plist .id,.ac-plist .mt{display:none}}
  .ac-dhead{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:6px 0 12px}
  .ac-dhead div{border:1px solid rgba(255,255,255,.08);border-radius:.6rem;padding:8px 10px}.ac-dhead b{display:block;font-size:20px;font-family:ui-monospace,monospace;color:#fff}.ac-dhead span{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}
  .ac-mute{font:inherit;font-size:11px;padding:3px 10px;border-radius:9999px;border:1px solid rgba(255,255,255,.12);background:transparent;color:#9ca3af;cursor:pointer}
  .ac-span{display:inline-flex;align-items:baseline;gap:8px;padding:8px 14px;border-radius:.6rem;border:1px solid rgba(16,185,129,.35);background:rgba(16,185,129,.06);color:#d1d5db;cursor:pointer;font:inherit;font-size:12px}
  .ac-span:hover{background:rgba(16,185,129,.14)}.ac-span b{font-size:22px;font-family:ui-monospace,monospace;color:#34d399;font-weight:800}
  .ac-span.zero{border-color:rgba(255,255,255,.1);background:transparent}.ac-span.zero b{color:#4b5563}
  /* 2.0.0 — a prop's state: where the vote stands against what it needs */
  .ac-vs{margin-top:10px;border:1px solid rgba(255,255,255,.08);border-radius:.6rem;padding:18px 12px 10px;background:rgba(0,0,0,.2)}
  .ac-vs .row{display:grid;grid-template-columns:88px 1fr auto;gap:10px;align-items:center;font-size:12px;margin-top:20px}
  .ac-vs .row:first-child{margin-top:0}.ac-vs .lab{color:#9ca3af;font-size:11px;text-transform:uppercase;letter-spacing:.05em}.ac-vs .num{font-family:ui-monospace,monospace;color:#e5e7eb;white-space:nowrap}
  .ac-vs .track{position:relative;height:10px;border-radius:9999px;background:rgba(255,255,255,.07);overflow:visible;display:flex}
  .ac-vs .track i{display:block;height:100%}.ac-vs .track i:first-child{border-radius:9999px 0 0 9999px}
  .ac-vs .y{background:#10b981}.ac-vs .no{background:#ef4444}.ac-vs .veto{background:#fb923c}.ac-vs .ab{background:#6b7280}.ac-vs .to{background:#38bdf8;border-radius:9999px}.ac-vs .to.ok{background:#10b981}
  .ac-vs .mark{position:absolute;top:-4px;bottom:-4px;width:2px;background:#fbbf24;border-radius:1px}
  .ac-vs .mark span{position:absolute;top:-15px;transform:translateX(-50%);font-size:9px;color:#fbbf24;white-space:nowrap;font-family:ui-monospace,monospace}
  .ac-vs .verdict{margin-top:9px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:#d1d5db}
  /* 2.6.0 — the countdown to the end of a live vote: days – hours : minutes : seconds */
  .ac-vs .row.cd{grid-template-columns:88px 1fr}
  .ac-cdw{display:flex;gap:8px 16px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.ac-cdw .ac-cd{order:2}.ac-cdw .ac-cdn{text-align:right}
  .ac-cd{display:inline-flex;align-items:flex-start;gap:5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
  .ac-cd .u{display:flex;flex-direction:column;align-items:center;gap:4px}
  .ac-cd .u b{display:block;min-width:46px;padding:7px 6px;border-radius:.5rem;border:1px solid rgba(103,232,249,.4);background:rgba(103,232,249,.08);color:#ecfeff;font-size:24px;line-height:1;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}
  .ac-cd .u i{font-style:normal;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#9ca3af}
  .ac-cd em{font-style:normal;font-size:22px;line-height:40px;font-weight:700;color:#67e8f9;opacity:.85}
  .ac-cd.soon .u b{border-color:rgba(251,191,36,.5);background:rgba(251,191,36,.09);color:#fef3c7}.ac-cd.soon em{color:#fbbf24}
  .ac-cd.last .u b{border-color:rgba(248,113,113,.55);background:rgba(248,113,113,.1);color:#fee2e2}.ac-cd.last em{color:#f87171}
  .ac-cd.done .u b{border-color:rgba(255,255,255,.15);background:rgba(255,255,255,.04);color:#9ca3af}.ac-cd.done em{color:#6b7280}
  .ac-cdn{font-size:13px;color:#e5e7eb;line-height:1.45}.ac-cdn .loc{color:#9ca3af}.ac-cdn .est{color:#fbbf24}
  /* 2.6.0 repair — on a phone the three-column row left the bar 0px wide and ran the numbers off the card: label, bar and numbers now stack */
  @media (max-width:640px){.ac-vs .row,.ac-vs .row.cd{grid-template-columns:minmax(0,1fr);gap:6px}.ac-vs .row .track{margin-top:14px}.ac-vs .num{white-space:normal}.ac-cdw{justify-content:flex-start}.ac-cdw .ac-cd{order:0}.ac-cdw .ac-cdn{text-align:left}.ac-cd{gap:4px}.ac-cd .u b{min-width:40px;font-size:21px;padding:7px 5px}.ac-cd em{font-size:20px}}
  `;
  function injectCss(doc) { if (doc.getElementById('ac-css')) return; const s = doc.createElement('style'); s.id = 'ac-css'; s.textContent = CSS; doc.head.appendChild(s); }
  const fmtUsd = (v) => v == null ? '' : '$' + Number(v).toLocaleString(undefined, { maximumFractionDigits: v < 100 ? 2 : 0 });
  const pct = (v) => v == null || !isFinite(Number(v)) ? '' : Number(v).toFixed(1) + '%';

  // ---- card renderers (default); opts.propHtml(card) / opts.nftImage(token) let the page enrich ----
  const sevPill = (r) => r.severity === 'alert' ? '' : '<span class="ac-pill gray">activity</span>';
  function whyLine(r) { return `<div class="why">rule ${esc(r.rule)} · ${esc(r.source)}${r.raw != null ? ' · ' + esc(JSON.stringify(r.raw)).slice(0, 220) : ''}</div>`; }
  function linkBtn(href, label) { return href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label || 'open')} ↗</a>` : ''; }
  const paras = (t) => String(t || '').split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  function bodyBlock(entry, label) { const links = (entry.links || []).map(l => linkBtn(l.url, l.label)).join(''); return `${links ? `<div class="act">${links}</div>` : ''}${entry.body ? `<details class="ac-more" open><summary>${esc(label || 'The full text as published')}</summary><div class="ac-long">${paras(entry.body)}</div></details>` : ''}`; }
  // 2.0.0 (owner: "we aren't really showing the current state of the prop"): where the vote stands against what it needs —
  // the split of votes cast, turnout against quorum (marker), the pass line, time left or when it ended. Only numbers the capture has.
  // 2.6.0 — the countdown. cdRow draws it (from the clock, not from the build's `now`: it is the one part of a card that is about
  // this second); cdTick rewrites every countdown in the document; cdStart keeps one timer per document running while a countdown
  // is on screen, aligned to the second. AlertCenter.countdown.now can replace the clock (the gate does).
  const cdClock = () => { const cd = root.AlertCenter && root.AlertCenter.countdown; return cd && typeof cd.now === 'function' ? cd.now() : Date.now(); };
  const cdParts = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }; };
  const cdState = (ms) => ms <= 0 ? 'done' : ms < H ? 'last' : ms < D ? 'soon' : '';
  const p2 = (n) => String(n).padStart(2, '0');
  const CD_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], CD_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const CD_DONE = 'Voting has closed. The result shows the next time this page reads the chain.', CD_DONE_EST = 'The estimated end has passed. The vote closes at its block height, which can be some hours either side.';
  function cdEnds(endMs, est) {
    const t = new Date(endMs); let local = '';
    try { if (t.getTimezoneOffset() !== 0) local = t.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { local = ''; }
    return `ends ${est ? 'about ' : ''}${CD_DAY[t.getUTCDay()]} ${t.getUTCDate()} ${CD_MON[t.getUTCMonth()]} · ${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())} UTC${local ? `<span class="loc"> · ${esc(local)} your time</span>` : ''}${est ? ' <span class="est">· estimated from the block height</span>' : ''}`;
  }
  function cdRow(c) {
    const end = c && c.live && c.endIso ? Date.parse(c.endIso) : NaN; if (!isFinite(end)) return '';
    const est = !!(c.daysLeftEstimated || /anchor/.test(c.kind || '')), ms = end - cdClock(), p = cdParts(ms), stt = cdState(ms), done = stt === 'done';
    const u = (k, v, lab) => `<span class="u"><b data-u="${k}">${v}</b><i>${lab}</i></span>`;
    return `<div class="row cd"><span class="lab">${done ? (est ? 'Est. end passed' : 'Closed') : 'Closes in'}</span><div class="ac-cdw"><div class="ac-cd${stt ? ' ' + stt : ''}" data-end="${esc(new Date(end).toISOString())}"${est ? ' data-est="1"' : ''}${done ? ' data-done="1"' : ''} role="timer" aria-label="Time until the vote closes">${u('d', p.d, 'days')}<em>–</em>${u('h', p2(p.h), 'hrs')}<em>:</em>${u('m', p2(p.m), 'min')}${est ? '' : '<em>:</em>' + u('s', p2(p.s), 'sec')}</div><span class="ac-cdn">${done ? (est ? CD_DONE_EST : CD_DONE) : cdEnds(end, est)}</span></div></div>`;
  }
  function cdTick(doc, t) {
    if (!doc || !doc.querySelectorAll) return 0; t = t == null ? cdClock() : t; let n = 0;
    doc.querySelectorAll('.ac-cd[data-end]').forEach((el) => {
      const end = Date.parse(el.dataset.end); if (!isFinite(end)) return; n++;
      const ms = end - t, p = cdParts(ms), stt = cdState(ms);
      const set = (k, v) => { const b = el.querySelector('b[data-u="' + k + '"]'); if (b && b.textContent !== v) b.textContent = v; };
      set('d', String(p.d)); set('h', p2(p.h)); set('m', p2(p.m)); set('s', p2(p.s));
      ['soon', 'last', 'done'].forEach((k) => { if (el.classList.contains(k) !== (k === stt)) el.classList.toggle(k, k === stt); });
      if (stt === 'done' && !el.dataset.done) { el.dataset.done = '1'; const est = el.dataset.est === '1', row = el.closest('.row'), lab = row && row.querySelector('.lab'), note = row && row.querySelector('.ac-cdn');
        if (lab) lab.textContent = est ? 'Est. end passed' : 'Closed'; if (note) note.textContent = est ? CD_DONE_EST : CD_DONE; }
      else if (stt !== 'done' && el.dataset.done) { delete el.dataset.done; const est = el.dataset.est === '1', row = el.closest('.row'), lab = row && row.querySelector('.lab'), note = row && row.querySelector('.ac-cdn');   // a reader's clock that was wrong and is now right
        if (lab) lab.textContent = 'Closes in'; if (note) note.innerHTML = cdEnds(end, est); }
    });
    return n;
  }
  function cdStart(doc) {
    const w = doc && doc.defaultView; if (!w) return; cdTick(doc); if (doc.__acCdTimer) return;
    const next = () => w.setTimeout(loop, 1000 - (Date.now() % 1000) + 5);   // just after each second turns
    const loop = () => { const n = cdTick(doc); if (!n && !doc.getElementById('ac-full')) { doc.__acCdTimer = null; return; } doc.__acCdTimer = next(); };
    doc.__acCdTimer = next();
  }
  function voteState(c, now) {
    const yes = num(c.yesPct), no = num(c.noPct), abRaw = num(c.abstainPct), to = num(c.turnoutPct), q = num(c.quorumPct), th = num(c.thresholdPct);
    const veto = num(c.vetoPct), vth = num(c.vetoThresholdPct);   // 2.7.0: x/gov — "No with veto" is its own share of the cast, with its own line (33.4% on Terra); it counts against the pass line with No
    const cd = cdRow(c);   // 2.6.0: a live vote with no numbers yet still counts down
    if (yes == null && no == null && to == null) return cd ? `<div class="ac-vs">${cd}</div>` : '';
    const ab = abRaw != null ? abRaw : Math.max(0, 100 - (yes || 0) - (no || 0) - (veto || 0));
    const f = (v) => v == null ? '–' : (v < 1 && v > 0 ? v.toFixed(2) : v.toFixed(v < 10 ? 1 : 0)) + '%';
    let h = '<div class="ac-vs">';
    // the pass line is judged on YES vs NO — abstain counts toward quorum only (DAODAO, x/gov) — so the bar is yes:no and abstain is said in words
    const yn = (yes || 0) + (no || 0) + (veto || 0), yShare = yn > 0 ? (yes || 0) / yn * 100 : 0, vShare = yn > 0 ? (veto || 0) / yn * 100 : 0, nShare = yn > 0 ? 100 - yShare - vShare : 0;
    if (yes != null || no != null) h += `<div class="row"><span class="lab">Yes vs No</span><div class="track">${yn > 0 ? `<i class="y" style="width:${yShare}%"></i><i class="no" style="width:${nShare}%"></i>${vShare > 0 ? `<i class="veto" style="width:${vShare}%"></i>` : ''}` : ''}${th != null ? `<b class="mark" style="left:${th}%"><span>pass ${f(th)}</span></b>` : ''}</div><span class="num"><span style="color:#34d399">Y ${f(yShare)}</span> · <span style="color:#f87171">N ${f(nShare)}</span>${veto != null ? ` · <span style="color:#fb923c">Veto ${f(vShare)}</span>` : ''}${ab > 0.05 ? ` <span style="color:#9ca3af">· ${f(ab)} of cast abstained</span>` : ''}</span></div>`;
    if (to != null) { const scale = Math.min(100, Math.max(5, (q || 0) * 1.6, to * 1.15)); const ok = q != null && to >= q;
      h += `<div class="row"><span class="lab">Turnout</span><div class="track"><i class="to ${ok ? 'ok' : ''}" style="width:${Math.min(100, to / scale * 100)}%"></i>${q != null ? `<b class="mark" style="left:${Math.min(100, q / scale * 100)}%"><span>quorum ${f(q)}</span></b>` : ''}</div><span class="num">${f(to)} of voting power${scale < 100 ? ` <span style="color:#6b7280">(bar to ${f(scale)})</span>` : ''}</span></div>`; }
    h += cd;   // 2.6.0: the countdown row — it replaces the "closes in 2d 5h" pill
    const bits = [];
    if (q != null && to != null) bits.push(to >= q ? '<span class="ac-pill green">quorum reached</span>' : `<span class="ac-pill amber">short of quorum · ${f(q - to)} more needed</span>`);
    if (th != null && yes != null) { const share = yShare; bits.push(share > th ? `<span class="ac-pill green">yes ahead of the ${f(th)} line</span>` : `<span class="ac-pill red">yes below the ${f(th)} line</span>`); }
    const vetoed = veto != null && vth != null && veto >= vth;   // 2.7.0: the veto line is judged on the share of ALL votes cast (abstain included), as the chain does
    if (veto != null && vth != null) bits.push(vetoed ? `<span class="ac-pill red">no-with-veto ${f(veto)} of cast — at or above the ${vth.toFixed(1)}% veto line</span>` : (veto > 0 ? `<span style="color:#9ca3af">veto ${f(veto)} of cast (line ${vth.toFixed(1)}%)</span>` : ''));
    if (c.live && c.endIso) { /* 2.6.0: the countdown row above says when it closes */ }
    else if (c.pending && c.vetoUntil) bits.push(`<span class="ac-pill cyan">veto window closes ${esc(String(c.vetoUntil).slice(0, 16).replace('T', ' '))} UTC</span>`);
    else if (c.endIso) bits.push(`<span class="ac-pill gray">vote ended ${esc(String(c.endIso).slice(0, 10))}</span>`);
    if (c.live && q != null && to != null && th != null && yes != null) { const cast = (yes || 0) + (no || 0) + (veto || 0); const pass = to >= q && cast > 0 && yes / cast * 100 > th && !vetoed; bits.push(`<span style="color:#9ca3af">if it closed now: <b style="color:${pass ? '#34d399' : '#f87171'}">${pass ? 'passes' : to < q ? 'fails — no quorum' : vetoed ? 'fails — vetoed' : 'fails'}</b></span>`); }
    if (bits.length) h += `<div class="verdict">${bits.join('')}</div>`;
    return h + '</div>';
  }
  // 2.1.0: decode a proposal's raw messages in the browser — wasm execute / instantiate / migrate (base64 or object msg) and bank
  //   sends; anything else passes through as it came. Amounts stay raw (no decimals are guessed); names come from opts.nameOf.
  function decodeMsgs(raw, opts) {
    const b64 = (m) => { if (m && typeof m === 'object') return m; try { return JSON.parse(decodeURIComponent(escape(atob(String(m))))); } catch (e) { return { undecodable: String(m).slice(0, 200) }; } };
    const nm = (a) => { try { return opts && opts.nameOf && a ? opts.nameOf(a) : null; } catch (e) { return null; } };
    return (raw || []).map((m) => {
      const w = m && (m.wasm || (m['@type'] === '/cosmwasm.wasm.v1.MsgExecuteContract' ? { execute: { contract_addr: m.contract, msg: m.msg, funds: m.funds } } : null));
      if (w && w.execute) { const body = b64(w.execute.msg); const action = body && typeof body === 'object' ? Object.keys(body)[0] : null; return { type: 'wasm.execute', contract: w.execute.contract_addr, contractName: nm(w.execute.contract_addr), action, args: action ? body[action] : body, funds: w.execute.funds || [] }; }
      if (w && w.instantiate) return { type: 'wasm.instantiate', code_id: w.instantiate.code_id, label: w.instantiate.label, admin: w.instantiate.admin || null, args: b64(w.instantiate.msg), funds: w.instantiate.funds || [] };
      if (w && w.migrate) return { type: 'wasm.migrate', contract: w.migrate.contract_addr, contractName: nm(w.migrate.contract_addr), new_code_id: w.migrate.new_code_id, args: b64(w.migrate.msg) };
      if (w && (w.update_admin || w.clear_admin)) return { type: w.update_admin ? 'wasm.update_admin' : 'wasm.clear_admin', contract: (w.update_admin || w.clear_admin).contract_addr, admin: w.update_admin ? w.update_admin.admin : null };
      const bank = m && m.bank && m.bank.send; if (bank) return { type: 'bank.send', to: bank.to_address, toName: nm(bank.to_address), amount: bank.amount };
      return m;
    });
  }
  // 2.5.0: how each validator voted — only for chain governance (x/gov), only when the page gives a loader; filled on first open
  let VV_LOADER = null; const VV_CARDS = new Map(); let VV_WIRED = null;
  function vvBlock(c, opts) { if (!opts || typeof opts.validatorVotes !== 'function' || !(c.kind === 'x-gov' || c.validatorVotes)) return ''; VV_LOADER = opts.validatorVotes; const key = String(c.dao) + '#' + String(c.id); VV_CARDS.set(key, c);
    return `<details class="ac-more ac-vv" data-vv-key="${esc(key)}"><summary>Validators — who has voted, and how</summary><div class="ac-vvbody"><span style="color:#9ca3af;font-size:13px">Reading the validators and their votes…</span></div></details>`; }
  function vvWire(doc) { if (!doc || VV_WIRED === doc) return; VV_WIRED = doc;   // toggle does not bubble: one capturing listener for every card, wherever it is drawn
    doc.addEventListener('toggle', (ev) => { const dt = ev.target; if (!dt || !dt.classList || !dt.classList.contains('ac-vv') || !dt.open || dt.dataset.loaded) return; const c = VV_CARDS.get(dt.dataset.vvKey), body = dt.querySelector('.ac-vvbody'); if (!c || !body || !VV_LOADER) return; dt.dataset.loaded = '1';
      const fail = () => { body.innerHTML = '<span style="color:#fde68a;font-size:13px">The validators\' votes could not be read right now. Close and open this section to try again.</span>'; delete dt.dataset.loaded; };
      try { Promise.resolve(VV_LOADER(c, body)).catch(fail); } catch (e) { fail(); } }, true); }
  // 2.7.0: how each member voted (DAODAO / anchor-gov). The capture's copy is drawn at once; while the vote is open the page may refresh it live.
  const MV_LABEL = { yes: 'Yes', no: 'No', abstain: 'Abstain', no_with_veto: 'No with veto' };
  const MV_COL = { yes: '#34d399', no: '#f87171', abstain: '#94a3b8', no_with_veto: '#fb923c' };
  const shortAddr = (a) => { a = String(a || ''); return a.length > 20 ? a.slice(0, 10) + '…' + a.slice(-6) : a; };
  function membersHtml(c, voters, opts, asOf) {
    const list = (voters || []).map(v => ({ address: v.address || v.voter || '', name: v.name && v.name !== 'Unknown Member' ? v.name : null, vote: String(v.vote || '').toLowerCase(), power: num(v.power) || 0 })).sort((a, b) => b.power - a.power);
    const total = num(c.totalPower), cast = list.reduce((t, v) => t + v.power, 0);
    const by = {}; for (const v of list) { by[v.vote] = by[v.vote] || { n: 0, p: 0 }; by[v.vote].n++; by[v.vote].p += v.power; }
    const f = (v) => v == null ? '–' : (v < 10 ? v.toFixed(1) : v.toFixed(0)) + '%';
    const kinds = Object.keys(MV_LABEL).filter(k => by[k]);
    const nm = (a) => { try { return (opts && opts.nameOf && opts.nameOf(a)) || null; } catch (e) { return null; } };
    const who = (v) => { const n = v.name || nm(v.address); const url = opts && opts.addressUrl ? opts.addressUrl(v.address) : null; const inner = `${n ? `<b style="color:#fff">${esc(n)}</b> <span style="color:#6b7280;font-family:monospace;font-size:11px">${esc(shortAddr(v.address))}</span>` : `<span style="font-family:monospace">${esc(shortAddr(v.address))}</span>`}`; return url ? `<a href="${esc(url)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${inner}</a>` : inner; };
    const pill = (k) => `<span class="ac-pill" style="color:${MV_COL[k] || '#9ca3af'};border-color:${MV_COL[k] || '#9ca3af'}66">${esc(MV_LABEL[k] || k || '—')}</span>`;
    if (!list.length) return `<div style="font-size:13px;color:#cbd5e1">No vote has been cast yet.${asOf ? ` <span style="color:#6b7280">${esc(asOf)}</span>` : ''}</div>`;
    return `<div style="font-size:13px;color:#e5e7eb;line-height:1.45"><b style="color:#fff">${list.length}</b> ${list.length === 1 ? 'member has' : 'members have'} voted${total ? ` — <b style="color:#fff">${f(cast / total * 100)}</b> of the DAO's voting power (${cast.toLocaleString('en-US')} of ${total.toLocaleString('en-US')})` : ` — ${cast.toLocaleString('en-US')} voting power cast`}.${asOf ? ` <span style="color:#6b7280">${esc(asOf)}</span>` : ''}</div>
      ${total ? `<div class="ac-bar" role="img" aria-label="${esc(kinds.map(k => `${MV_LABEL[k]} ${f(by[k].p / total * 100)} of power`).join(', '))}">${kinds.map(k => `<i style="width:${(by[k].p / total * 100).toFixed(2)}%;background:${MV_COL[k]}" title="${MV_LABEL[k]} — ${by[k].n}, ${f(by[k].p / total * 100)} of power"></i>`).join('')}</div>` : ''}
      <div class="ac-chips">${kinds.map(k => `<span style="color:${MV_COL[k]}">${MV_LABEL[k]} <b>${by[k].n}</b>${total ? ` · ${f(by[k].p / total * 100)}` : ''}</span>`).join('')}</div>
      <table class="ac-t"><thead><tr><th>Member</th><th>Vote</th><th class="n">Power</th>${total ? '<th class="n">of total</th>' : ''}</tr></thead><tbody>${list.map(v => `<tr><td style="font-family:inherit">${who(v)}</td><td>${pill(v.vote)}</td><td class="n">${v.power.toLocaleString('en-US')}</td>${total ? `<td class="n">${f(v.power / total * 100)}</td>` : ''}</tr>`).join('')}</tbody></table>
      <div style="font-size:12px;color:#6b7280;margin-top:6px">Members who have not voted are not listed${c.votersTruncated ? ' · the capture kept only the first ' + list.length + ' voters' : ''}. Power is the member's voting power as the DAO counted it for this proposal.</div>`;
  }
  let MV_LOADER = null; const MV_CARDS = new Map(); let MV_WIRED = null;
  function mvBlock(c, opts) {
    const hasKept = Array.isArray(c.voters), canLive = !!(opts && typeof opts.memberVotes === 'function' && c.live && (c.proposalModule || c.daoAddr));
    if (c.kind === 'x-gov' || (!hasKept && !canLive)) return '';
    const key = String(c.dao) + '#' + String(c.id); MV_CARDS.set(key, c); if (canLive) MV_LOADER = opts.memberVotes;
    const kept = hasKept ? membersHtml(c, c.voters, opts, c.live ? 'As last captured — reading the chain…' : (c.capturedAt ? 'As captured ' + String(c.capturedAt).slice(0, 16).replace('T', ' ') + ' UTC.' : '')) : '<span style="color:#9ca3af;font-size:13px">Reading the votes from the chain…</span>';
    return `<details class="ac-more ac-mv" data-mv-key="${esc(key)}" data-live="${canLive ? '1' : ''}"><summary>Members — who has voted, and how${hasKept ? ` <span style="color:#9ca3af;font-weight:400">(${c.voters.length} so far)</span>` : ''}</summary><div class="ac-mvbody">${kept}</div></details>`;
  }
  function mvWire(doc) { if (!doc || MV_WIRED === doc) return; MV_WIRED = doc;
    doc.addEventListener('toggle', (ev) => { const dt = ev.target; if (!dt || !dt.classList || !dt.classList.contains('ac-mv') || !dt.open || dt.dataset.loaded || !dt.dataset.live) return; const c = MV_CARDS.get(dt.dataset.mvKey), body = dt.querySelector('.ac-mvbody'); if (!c || !body || !MV_LOADER) return; dt.dataset.loaded = '1';
      const fail = () => { if (Array.isArray(c.voters)) body.innerHTML = membersHtml(c, c.voters, MV_OPTS, 'The live read failed — as last captured.'); else body.innerHTML = '<span style="color:#fde68a;font-size:13px">The votes could not be read from the chain right now. Close and open this section to try again.</span>'; delete dt.dataset.loaded; };
      try { Promise.resolve(MV_LOADER(c)).then((list) => { if (!Array.isArray(list)) return fail(); c.voters = list; body.innerHTML = membersHtml(c, list, MV_OPTS, 'Read from the chain just now.'); }).catch(fail); } catch (e) { fail(); } }, true); }
  let MV_OPTS = null;
  // 2.7.0: the forum threads that discuss this proposal (opts.forumFor(card) → { site, threads:[{title,url,posts,last}], searchUrl })
  function forumBlock(c, opts) { if (!opts || typeof opts.forumFor !== 'function') return ''; let f = null; try { f = opts.forumFor(c); } catch (e) { f = null; } if (!f || (!(f.threads && f.threads.length) && !f.searchUrl)) return '';
    const th = (f.threads || []).map(t => `<li><a href="${esc(t.url)}" target="_blank" rel="noopener" style="color:#e5e7eb;font-weight:600;text-decoration:none">${esc(t.title)}</a> <span style="color:#6b7280">· ${num(t.posts) != null ? esc(String(t.posts)) + (Number(t.posts) === 1 ? ' post' : ' posts') : ''}${t.last ? ' · last ' + esc(String(t.last).slice(0, 10)) : ''}${t.category ? ' · ' + esc(t.category) : ''}</span></li>`).join('');
    return `<details class="ac-more ac-forum" open><summary>Discussion on ${esc(f.site || 'the forum')}${f.threads && f.threads.length ? ` <span style="color:#9ca3af;font-weight:400">(${f.threads.length} thread${f.threads.length === 1 ? '' : 's'})</span>` : ''}</summary>${th ? `<ul style="margin:0 0 6px;padding-left:18px;font-size:13px;line-height:1.6">${th}</ul>` : `<div style="font-size:13px;color:#9ca3af;margin-bottom:6px">${f.loading ? 'Reading the forum index…' : 'No thread on the forum mentions this proposal yet'}${f.indexedAt ? ' (forum last read ' + esc(String(f.indexedAt).slice(0, 16).replace('T', ' ')) + ' UTC)' : ''}.</div>`}${f.searchUrl ? `<div class="act">${linkBtn(f.searchUrl, 'search the forum for this proposal')}${f.newUrl ? linkBtn(f.newUrl, 'all proposal threads') : ''}</div>` : ''}</details>`; }
  function propCard(r, now, opts) {
    const c = r.data && r.data.card; if (!c) return genericCard(r, now);
    MV_OPTS = opts || MV_OPTS;
    const extra = vvBlock(c, opts) + mvBlock(c, opts) + forumBlock(c, opts) + (r.data.full ? `<details class="ac-more"><summary>Full description</summary><div class="ac-long">${paras(r.data.full)}</div></details>` : '') +
      (r.data.actions && r.data.actions.length ? `<details class="ac-more"><summary>Messages (${r.data.actions.length}) — decoded</summary><pre class="ac-pre">${esc(JSON.stringify(r.data.actions, null, 1))}</pre></details>` : (r.data.rawMsgs && r.data.rawMsgs.length ? `<details class="ac-more"><summary>Messages (${r.data.rawMsgs.length}) — decoded here <span style="color:#6b7280;font-weight:400">(amounts in raw units)</span></summary><pre class="ac-pre">${esc(JSON.stringify(decodeMsgs(r.data.rawMsgs, opts), null, 1))}</pre></details>` : ''));
    if (opts.propHtml) { try { const h = opts.propHtml(c); if (h) return `<div class="ac-card ${r.mine ? 'mine' : ''}">${h}${voteState(c, now)}${extra}${whyLine(r)}</div>`; } catch (e) { } }
    const yes = num(c.yesPct) || 0, no = num(c.noPct) || 0, ab = Math.max(0, 100 - yes - no);
    const st = c.live ? '<span class="ac-pill amber">voting</span>' : c.pending ? '<span class="ac-pill cyan">veto lock</span>' : `<span class="ac-pill gray">${esc(c.outcome || c.status || '')}</span>`;
    return `<div class="ac-card ${r.mine ? 'mine' : ''}"><div class="h"><div class="ttl">${sevPill(r)}${st}${esc(c.dao)} · #${esc(c.id)} — ${esc(c.title || '')}</div><div class="meta">${c.daysLeft != null ? esc(Number(c.daysLeft).toFixed(1)) + 'd left' : ''}${c.endIso ? ' · ends ' + esc(String(c.endIso).slice(0, 16).replace('T', ' ')) : ''}${c.vetoUntil ? ' · veto until ' + esc(String(c.vetoUntil).slice(0, 10)) : ''}</div></div>
      ${c.desc ? `<div class="body">${esc(c.desc)}${String(c.desc).length >= 220 ? '…' : ''}</div>` : ''}
      ${voteState(c, now)}${(c.movesFunds || (c.risk && c.risk.review)) ? `<dl class="ac-kv">${c.movesFunds ? '<dt>Treasury</dt><dd>moves funds</dd>' : ''}${c.risk && c.risk.review ? '<dt>Review</dt><dd>' + esc(c.risk.reason || 'flagged') + '</dd>' : ''}</dl>` : ''}
      ${extra}<div class="act">${linkBtn(c.link, 'vote / read on the governance site')}</div>${whyLine(r)}</div>`;
  }
  function assetCard(r, now) {
    const a = r.data && r.data.entry; if (!a) return genericCard(r, now);
    const pools = (r.data.pools || []), tot = r.data.totalVp || 0;
    const dates = Object.entries(a.dates || {}).map(([k, v]) => ({ k, v, t: Date.parse(v) })).filter(x => isFinite(x.t)).sort((x, y) => x.t - y.t);
    const nextI = dates.findIndex(x => x.t > now);
    return `<div class="ac-card"><div class="h"><div class="ttl"><span class="ac-pill amber">${esc(a.status)}</span>${esc(a.headline)}</div><div class="meta">${a.deadline ? 'act by ' + esc(a.deadline) : ''}</div></div>
      ${a.action ? `<div class="body"><b>What to do:</b> ${esc(a.action)}</div>` : ''}
      ${dates.length ? `<ul class="ac-tl">${dates.map((x, i) => `<li class="${x.t <= now ? 'past' : ''} ${i === nextI ? 'next' : ''}"><b>${esc(x.v)}</b>${esc(x.k.replace(/_/g, ' '))}</li>`).join('')}</ul>` : ''}
      ${a.replacement ? `<dl class="ac-kv"><dt>Replacement</dt><dd>${esc(a.replacement.symbol || '')}${a.replacement.note ? ' — ' + esc(a.replacement.note) : ''}</dd></dl>` : ''}
      ${pools.length ? `<table class="ac-t"><thead><tr><th>TLA gauge holding ${esc(a.symbol || 'the asset')}</th><th>bucket</th><th>dex</th><th>grade</th><th class="n">VP share</th><th class="n">staked</th></tr></thead><tbody>${pools.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.bucket || '')}</td><td>${esc(p.dex || '')}</td><td>${esc((p.v2 && p.v2.letter) || p.grade || '–')}</td><td class="n">${tot ? ((num(p.vp) || 0) / tot * 100).toFixed(1) + '%' : ''}</td><td class="n">${fmtUsd(num(p.staked_usd))}</td></tr>`).join('')}<tr><td colspan="4"><b>${pools.length} gauges</b></td><td class="n"><b>${tot ? (pools.reduce((s2, p) => s2 + (num(p.vp) || 0), 0) / tot * 100).toFixed(1) + '%' : ''}</b></td><td class="n"><b>${fmtUsd(pools.reduce((s2, p) => s2 + (num(p.staked_usd) || 0), 0))}</b></td></tr></tbody></table>` : '<div class="body">No TLA gauge holds this asset today.</div>'}
      ${bodyBlock(a, 'Read the full announcement')}<div class="act">${linkBtn(a.source_url, a.source_label || 'source')}</div>${whyLine(r)}</div>`;
  }
  function forumCard(r, now) {
    const a = r.data && r.data.entry; if (!a) return genericCard(r, now);
    const pools = r.data.pools || [];
    return `<div class="ac-card"><div class="h"><div class="ttl"><span class="ac-pill cyan">${esc(a.status)}</span>${esc(a.headline)}</div><div class="meta">${esc(a.project || '')}${a.dates && a.dates.opened ? ' · opened ' + esc(a.dates.opened) : ''}</div></div>
      ${a.summary ? `<div class="body">${esc(a.summary)}</div>` : ''}${a.action ? `<div class="body"><b>${esc(a.action)}</b></div>` : ''}
      ${a.affects && a.affects.pool_names ? `<div class="ac-chips">${a.affects.pool_names.map(n => { const p = pools.find(x => String(x.name).toLowerCase() === String(n).toLowerCase()); return `<span>${esc(n)}${p ? ` · ${esc((p.v2 && p.v2.letter) || p.grade || '')} · ${fmtUsd(num(p.staked_usd))} staked` : ''}</span>`; }).join('')}</div>` : ''}
      ${a.affects && a.affects.note ? `<div class="body" style="color:#fbbf24">${esc(a.affects.note)}</div>` : ''}
      ${bodyBlock(a, 'Read the full post')}<div class="act">${linkBtn(a.source_url, 'read / reply on the forum')}</div>${whyLine(r)}</div>`;
  }
  // NFT card (1.3.0): thumbnail · headline · token status · price then/now · both parties with holdings · links
  function partyBlock(role, addr, opts) {
    if (!addr) return '';
    const name = opts.nameOf ? opts.nameOf(addr) : null, h = opts.holdingsOf ? opts.holdingsOf(addr) : null;
    const short = addr.slice(0, 10) + '…' + addr.slice(-4);
    const hold = h ? (h.total ? `${h.total} NFT${h.total === 1 ? '' : 's'} · listed ${h.listed} · liquid ${h.liquid} · staked ${h.staked} · broken ${h.broken}` : 'holds no aDAO NFTs now') : '';
    return `<div class="ac-party"><span class="ac-role">${esc(role)}</span><a href="https://chainsco.pe/terra2/address/${esc(addr)}" target="_blank" rel="noopener" title="${esc(addr)}">${name ? esc(name) + ' <span class="ac-addr">' + esc(short) + '</span>' : esc(short)}</a>${hold ? `<span class="ac-hold">${esc(hold)}</span>` : ''}</div>`;
  }
  function nftCard(r, now, opts) {
    const x = r.data && r.data.item, l = r.data && r.data.listing, tok = x ? x.token : l ? l.tokenId : (r.raw && r.raw.token);
    const img = opts.nftImage && tok != null ? opts.nftImage(tok) : null;
    const tokens = r.data && r.data.tokens;
    const info = opts.tokenInfo && tok != null ? opts.tokenInfo(tok) : null;
    const status = info ? `<span class="ac-pill ${info.broken ? 'red' : 'green'}">${info.broken ? 'broken' : 'unbroken'}</span>${info.listed ? `<span class="ac-pill cyan">listed · ${esc(info.venue || '')}</span>` : info.staked ? `<span class="ac-pill gray">staked · ${esc(info.where || '')}</span>` : info.where === 'wallet' ? '<span class="ac-pill gray">liquid</span>' : ''}` : '';
    // price then / now
    const amt = x ? num(x.amt) : l ? num(l.price) : null, sym = x ? x.sym : l ? (l.priceToken || 'bLUNA') : null;
    let priceLine = '';
    if (amt != null && sym) {
      const then = x && x.usd != null ? x.usd : (opts.usdAt ? opts.usdAt(sym, amt, r.ts) : null), nowUsd = opts.usdNow ? opts.usdNow(sym, amt) : null;
      const spread = then && nowUsd ? (nowUsd - then) / then * 100 : null;
      priceLine = `<div class="ac-price"><b>${amt.toLocaleString()} ${esc(sym)}</b>${then != null ? ` · ${fmtUsd(then)} at the time` : ''}${nowUsd != null ? ` · ${fmtUsd(nowUsd)} now` : ''}${spread != null ? ` <span class="${spread < 0 ? 'ac-neg' : 'ac-pos'}">(${spread >= 0 ? '+' : ''}${spread.toFixed(1)}%)</span>` : ''}${info && info.listed && info.listing_usd != null && x && x.kind !== 'listing' ? ` · listed now at ${fmtUsd(info.listing_usd)}` : ''}</div>`;
    }
    // parties by event kind
    const k = x ? x.kind : (l ? 'chain_only' : '');
    const parties = x ? (k === 'sale' ? partyBlock('Seller', x.seller || x.from, opts) + partyBlock('Buyer', x.buyer || x.to, opts)
      : k === 'listing' || k === 'delisting' ? partyBlock(k === 'listing' ? 'Lister' : 'Delisted by', x.seller || x.from || x.to || (info && info.owner), opts)
      : k === 'bid' ? partyBlock('Bidder', x.bidder || x.from, opts) + (info ? partyBlock('Owner', info.owner, opts) : '')
      : k === 'staked' ? partyBlock('Staker', x.from, opts) : k === 'unstaked' ? partyBlock('Unstaker', x.to || x.from, opts)
      : k === 'claimed' ? partyBlock('Claimed by', x.to, opts) : k === 'break' ? (info ? partyBlock('Owner', info.owner, opts) : '')
      : k === 'transferred' ? partyBlock('From', x.from, opts) + partyBlock('To', x.to, opts) : (info ? partyBlock('Owner', info.owner, opts) : ''))
      : (l ? partyBlock('Seller', l.seller, opts) : '');
    return `<div class="ac-card ${r.mine ? 'mine' : ''}"><div class="ac-nft">${img ? `<img src="${esc(img)}" alt="#${esc(tok)}" loading="lazy" onerror="this.style.visibility='hidden'">` : '<div></div>'}<div>
      <div class="h"><div class="ttl">${r.isNew ? '<span class="ac-pill cyan">new</span>' : ''}${r.mine ? '<span class="ac-pill red">yours</span>' : ''}${r.severity === 'alert' ? '<span class="ac-pill amber">needs a look</span>' : '<span class="ac-pill gray">activity</span>'}${esc(r.label)}</div><div class="meta">${r.ts ? esc(ago(r.ts, now)) : ''}</div></div>
      ${status ? `<div class="ac-status">${status}${x && x.sub ? `<span class="ac-venue">${esc(x.sub)}</span>` : ''}</div>` : (r.value ? `<div class="body">${esc(r.value)}</div>` : '')}
      ${priceLine}${parties ? `<div class="ac-parties">${parties}</div>` : ''}
      ${tokens && tokens.length ? `<div class="ac-chips">${tokens.slice(0, 60).map(t => `<span>#${esc(t)}</span>`).join('')}${tokens.length > 60 ? `<span>+${tokens.length - 60}</span>` : ''}</div>` : ''}
      <div class="act">${linkBtn(r.link, r.linkLabel)}${x && x.tx && r.link && !/tx\//.test(r.link) ? linkBtn('https://chainsco.pe/terra2/tx/' + x.tx, 'tx') : ''}${tok != null && opts.explorerUrl ? linkBtn(opts.explorerUrl, 'explorer') : ''}</div></div></div>${whyLine(r)}</div>`;
  }
  function genericCard(r, now) { return `<div class="ac-card ${r.mine ? 'mine' : ''}"><div class="h"><div class="ttl">${esc(r.label)}</div><div class="meta">${r.ts ? esc(ago(r.ts, now)) : ''}</div></div>${r.value ? `<div class="body">${esc(r.value)}</div>` : ''}${r.note ? `<div class="body">${esc(r.note)}</div>` : ''}<div class="act">${linkBtn(r.link, r.linkLabel)}</div>${whyLine(r)}</div>`; }
  function tlaCard(r, now) { const t = r.data && r.data.tla; const kv = t && t.raw && typeof t.raw === 'object' ? Object.entries(t.raw).filter(([k, v]) => v != null && typeof v !== 'object').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(typeof v === 'number' ? (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : Math.round(v * 100) / 100) : v)}</dd>`).join('') : '';
    return `<div class="ac-card"><div class="h"><div class="ttl">${sevPill(r)}<span class="ac-pill ${r.severity === 'alert' ? 'amber' : 'gray'}">${esc(t ? t.rule.replace(/_/g, ' ') : 'tla')}</span>${esc(r.label)}</div><div class="meta">${r.ts ? esc(ago(r.ts, now)) : ''}${t && t.bucket ? ' · ' + esc(t.bucket) : ''}</div></div>${r.value ? `<div class="body">${esc(r.value)}</div>` : ''}${kv ? `<dl class="ac-kv">${kv}</dl>` : ''}${t && t.raw && t.raw.buckets ? `<table class="ac-t"><thead><tr><th>bucket</th><th class="n">from</th><th class="n">to</th><th class="n">Δ</th></tr></thead><tbody>${t.raw.buckets.map(b => `<tr><td>${esc(b.bucket)}</td><td class="n">${(b.from / 1e6).toFixed(2)}M</td><td class="n">${(b.to / 1e6).toFixed(2)}M</td><td class="n">${b.pct == null ? '' : (b.pct >= 0 ? '+' : '') + b.pct.toFixed(1) + '%'}</td></tr>`).join('')}</tbody></table>` : ''}<div class="act">${linkBtn(r.link, r.linkLabel)}</div>${whyLine(r)}</div>`; }
  function cardFor(r, now, opts) { const k = String(r.rule || ''); if (k.startsWith('tla:')) return tlaCard(r, now); if (k.startsWith('prop:')) return propCard(r, now, opts); if (k.startsWith('asset:')) return assetCard(r, now); if (k.startsWith('forum:')) return forumCard(r, now); if (k.startsWith('nft:')) return nftCard(r, now, opts); return genericCard(r, now); }

  // ---- the full-page window ----
  // opts: { openTile, openCounter, onWindow(ms), onClose(now), propHtml(card), nftImage(token), explorerUrl }
  function openFull(result, opts) {
    opts = opts || {}; const doc = opts.document || document; injectCss(doc); vvWire(doc); mvWire(doc);
    const now = result.meta.now, tiles = result.tiles;
    let old = doc.getElementById('ac-full'); let inherited = null; if (old) { inherited = old.dataset.prevOverflow != null ? old.dataset.prevOverflow : null; old.remove(); }
    const st = { tile: opts.openTile || (tiles.find(t => t.total > 0) || tiles[0]).key, counter: opts.openCounter || null };
    const el = doc.createElement('div'); el.className = 'ac-full'; el.id = 'ac-full'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    const busy = tiles.filter(t => t.kind !== 'directory').reduce((s2, t) => s2 + (t.alerts || 0), 0), winMs = result.meta.windowMs;   // 2.2.0: the directory repeats open props — not counted twice
    const newN = tiles.reduce((s2, t) => s2 + (t.newCount || 0), 0);
    const sinceTxt = (winMs >= RULES.WINDOW_LONG_MS ? 'last 30 days' : 'last 7 days') + (result.meta.since ? ` · ${newN} new since you last looked (${ago(result.meta.since, now)})` : '');
    const propsOnly = tiles.every(t => t.key === 'props' || t.key === 'executed' || t.key === 'daos' || t.key === 'vp');   // 2.0.0: the record tile carries both spans — no 7d/30d switch
    el.innerHTML = `<div class="ac-full-head"><div><div class="t"><i class="fas ${propsOnly ? 'fa-scroll' : 'fa-bell'}" style="color:#fbbf24"></i>${propsOnly ? 'Props · every DAO we watch' : 'Ecosystem Alerts'} <span class="s" style="font-weight:400">· ${busy ? busy + (propsOnly ? ' open' : ' thing' + (busy === 1 ? '' : 's') + ' need' + (busy === 1 ? 's' : '') + ' a look') : (propsOnly ? 'nothing open right now' : 'nothing needs your attention')}${propsOnly ? '' : ' · ' + esc(sinceTxt)}</span></div><div class="s">${propsOnly ? 'every card shows where its vote stands — the split of votes cast, turnout against quorum, the pass line and time left — and says which product it came from' : 'amber = needs a look · grey = activity, for the record · red = about your wallet · every card says which rule fired, from which product, with the raw value'}</div></div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${propsOnly ? '' : `<button class="ac-tab ${winMs < RULES.WINDOW_LONG_MS ? 'active' : ''}" data-win="${RULES.WINDOW_DEFAULT_MS}">7d</button><button class="ac-tab ${winMs >= RULES.WINDOW_LONG_MS ? 'active' : ''}" data-win="${RULES.WINDOW_LONG_MS}">30d</button>`}${opts.popup && opts.openKeys ? '<button class="ac-mute" id="ac-full-mute" title="This browser will not open the window on load again for these props; a new prop brings it back">Don’t pop up again until a new prop opens</button>' : ''}<button class="ac-tab" id="ac-full-close" style="margin-left:8px;color:#fff;border-color:rgba(255,255,255,.4)">Close · mark as seen ✕</button></div></div>
      <div class="ac-full-body"><nav class="ac-rail" id="ac-rail"></nav><main class="ac-main" id="ac-main"></main></div>`;
    const prevOverflow = inherited != null ? inherited : doc.body.style.overflow;   // replacing an open window keeps the ORIGINAL body overflow to restore
    el.dataset.prevOverflow = prevOverflow; doc.body.appendChild(el); doc.body.style.overflow = 'hidden';
    const rail = el.querySelector('#ac-rail'), main = el.querySelector('#ac-main');
    function drawRail() {
      const dirN = (t, c) => { if (c.key === 'overview') return t.directory.length; const x = t.directory[Number(c.key.slice(3))]; const h = x && HIST[x.dao.name]; const n = h && h.cards ? new Set([...x.cards, ...h.cards].map(pidNum)).size : c.n; return n + (x && x.dao.history !== 'corpus' && !(h && h.state === 'done') ? '+' : ''); };
      rail.innerHTML = tiles.map(t => `<div class="ac-rt" data-state="${t.state}"><div class="n"><span class="ac-dot"></span>${esc(t.title)}</div>${t.counters.map(c => `<button class="ac-rc ${t.key === st.tile && c.key === st.counter ? 'active' : ''} ${c.n === 0 && t.kind !== 'directory' ? 'zero' : ''}" data-tile="${t.key}" data-counter="${c.key}">${esc(c.label)}<span>${t.kind === 'directory' ? `<b class="ac-n-info">${dirN(t, c)}</b>` : t.kind === 'record' ? `<b class="ac-n-info">${c.n}</b>` : `<b class="${c.alerts ? 'ac-n-alert' : 'ac-n-info'}">${c.alerts || 0}</b>${c.n - c.alerts ? `<i class="ac-n-more">+${c.n - c.alerts}</i>` : ''}`}</span></button>`).join('')}</div>`).join('');
      if (opts.tla) rail.innerHTML += `<div class="ac-rt" data-state="none"><div class="n">⚙ Thresholds</div><button class="ac-rc ${st.tile === '__config' ? 'active' : ''}" data-tile="__config" data-counter="config">Rules &amp; config<b>${opts.tlaAlerts && opts.tlaAlerts.config ? '✓' : '–'}</b></button></div>`;
      rail.querySelectorAll('.ac-rc').forEach(b => b.addEventListener('click', () => { st.tile = b.dataset.tile; st.counter = b.dataset.counter; drawRail(); drawMain(); }));
    }
    // ⚙ the config as the cron sees it: every rule with its numbers, fire rates at 0.5×/1×/2×, editable, downloadable
    function drawConfig() {
      const TA = opts.tlaAlerts, cfg = TA && TA.config; if (!cfg) { main.innerHTML = '<h2>Thresholds</h2><div class="ac-gap">member-data/tla-alerts has not been published yet — the config lives at tla-core/docs/curated/alert-thresholds.json.</div>'; return; }
      const stats = TA.stats || {}, mults = TA.multipliers || [0.5, 1, 2];
      const rulesHtml = Object.entries(cfg.tla || {}).map(([k, v]) => { const st2 = stats[k] || {}; return `<div class="ac-card ac-rule" data-rule="${esc(k)}"><div class="h"><div class="ttl"><label><input type="checkbox" data-en="${esc(k)}" ${v.enabled !== false ? 'checked' : ''}> ${esc(k)}</label></div><div class="meta">fired ${st2.fired_30d ?? '–'} in 30d · ${st2.fired_90d ?? '–'} in ${TA.history ? TA.history.days : 90}d</div></div>
        <div class="body">${esc(v.description || '')}</div>
        <div class="ac-params">${Object.entries(v.params || {}).map(([pk, pv]) => `<label><span>${esc(pk)}</span><input type="number" step="any" data-rule="${esc(k)}" data-param="${esc(pk)}" value="${esc(pv)}"></label>`).join('') || '<span class="ac-il-hold">no numbers — fires on the event itself</span>'}</div>
        <div class="ac-rates">${mults.map(m => `<span class="${m === 1 ? 'cur' : ''}">at ${m}× → <b>${st2.per_month_at ? (st2.per_month_at[String(m)] ?? '–') : '–'}</b>/month</span>`).join('')}</div></div>`; }).join('');
      const nftHtml = `<div class="ac-card"><div class="h"><div class="ttl">NFT rules (index + app)</div></div><div class="ac-params">${Object.entries(cfg.nft || {}).map(([pk, pv]) => `<label><span>${esc(pk)}</span><input type="number" step="any" data-nft="${esc(pk)}" value="${esc(pv)}"></label>`).join('')}</div></div>`;
      main.innerHTML = `<h2>Thresholds · config ${esc(TA.config.sha || '')} · updated ${esc(cfg.updatedAt || TA.config.updatedAt || '')}</h2>
        <div class="ac-gap" style="margin-bottom:12px"><b>How to change a threshold.</b> Edit the numbers below (the rates show how often each rule fired over the last ${TA.history ? TA.history.days : 90} days at half, current and double thresholds — the replay the cron already did). Then <b>Download</b>: it produces a new <code>alert-thresholds.json</code>. Upload it here: <a href="https://github.com/thealliancedao/tla-core/edit/main/docs/curated/alert-thresholds.json" target="_blank" rel="noopener">github.com/thealliancedao/tla-core → docs/curated/alert-thresholds.json (edit)</a> — replace the file's content with the download, Commit changes. The member-data cron re-evaluates after 23:00 UTC (or run it once with <code>TLA_ALERTS=1</code>); the site reads the new product on its next load. Nothing changes until the file is on GitHub.</div>
        ${rulesHtml}${nftHtml}
        <div class="act" style="margin-top:6px"><button class="ac-tab" id="ac-cfg-download">⬇ Download alert-thresholds.json</button><button class="ac-tab" id="ac-cfg-copy">Copy JSON</button><span class="ac-il-hold" id="ac-cfg-msg"></span></div>`;
      const build = () => { const out = JSON.parse(JSON.stringify({ schemaVersion: cfg.schemaVersion || 1, updatedAt: new Date().toISOString().slice(0, 10), readme: cfg.readme || '', tla: cfg.tla, nft: cfg.nft, sensitivity: cfg.sensitivity }));
        main.querySelectorAll('input[data-en]').forEach(i => { out.tla[i.dataset.en].enabled = i.checked; });
        main.querySelectorAll('input[data-param]').forEach(i => { const v = Number(i.value); if (isFinite(v)) out.tla[i.dataset.rule].params[i.dataset.param] = v; });
        main.querySelectorAll('input[data-nft]').forEach(i => { const v = Number(i.value); if (isFinite(v)) out.nft[i.dataset.nft] = v; });
        out.edited_on_site = { at: new Date().toISOString(), previous_sha: TA.config.sha || null }; return JSON.stringify(out, null, 2); };
      main.querySelector('#ac-cfg-download').addEventListener('click', () => { const txt = build(); try { const a = doc.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(txt); a.download = 'alert-thresholds.json'; doc.body.appendChild(a); a.click(); a.remove(); main.querySelector('#ac-cfg-msg').textContent = 'downloaded — now upload it at the GitHub link above'; } catch (e) { main.querySelector('#ac-cfg-msg').textContent = 'download blocked — use Copy JSON'; } });
      main.querySelector('#ac-cfg-copy').addEventListener('click', () => { const txt = build(); try { (root.navigator && navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { main.querySelector('#ac-cfg-msg').textContent = 'copied — paste it into the GitHub editor'; }, () => { main.querySelector('#ac-cfg-msg').textContent = txt.slice(0, 80) + '…'; }); } catch (e) { } });
      main.scrollTop = 0;
    }
    // 2.2.0 — the DAOs we watch: the table of every governance, or one DAO's whole record (rows expand to the full card)
    const fmtPct = (v) => v == null ? '—' : (v < 1 ? v.toFixed(2) : v.toFixed(v < 10 ? 1 : 0)) + '%';
    const day = (iso) => iso ? String(iso).slice(0, 10) : '—';
    const pill = (k) => { const u = CLASS_UI[k] || CLASS_UI.other; return `<span class="ac-pill ${u[1]}">${esc(u[0])}</span>`; };
    const daoLink = (d, cs) => d.link || (d.kind === 'daodao' && d.addr ? `https://daodao.zone/dao/${d.addr}/proposals` : (cs[0] && cs[0].link) || null);
    function mergedCards(x) { const h = HIST[x.dao.name]; if (!h || !h.cards) return x.cards; const m = new Map(); for (const c of h.cards) m.set(pidNum(c), c); for (const c of x.cards) m.set(pidNum(c), c); return [...m.values()].sort((a, b) => pidNum(b) - pidNum(a)); }
    function drawDirectory(t, c) {
      if (c.key === 'overview') {
        const tot = t.directory.reduce((a, x) => a + mergedCards(x).length, 0), openN = t.directory.reduce((a, x) => a + (x.stats.by.open || 0), 0);
        main.innerHTML = `<h2>DAOs we watch · ${t.directory.length} governances · ${tot} props on record · ${openN} open now</h2>
          <div class="ac-gap" style="margin-bottom:10px">Every governance the alert panel reads. <b>Full history</b> comes from the daily governance capture (dao-originations); the others are read from the chain — their latest props, and the latest 25 when you open the DAO. Click a row for every prop that DAO has had.</div>
          <table class="ac-t ac-dir"><thead><tr><th>DAO</th><th>type</th><th>history</th><th class="n">props</th><th class="n">passed</th><th class="n">not passed</th><th class="n">open</th><th>last prop</th><th class="n">median turnout</th></tr></thead><tbody>
          ${t.directory.map((x, i) => { const cs = mergedCards(x); const S = cs === x.cards ? x.stats : daoStats(cs); const L = S.last; const partial = x.dao.history !== 'corpus' && !(HIST[x.dao.name] && HIST[x.dao.name].state === 'done');
            return `<tr data-dao="${i}"><td><b style="color:#fff">${esc(x.dao.name)}</b></td><td>${esc(KIND_UI[x.dao.kind] || x.dao.kind || '—')}</td><td style="color:#9ca3af">${esc(HIST_UI[x.dao.history] || '—')}</td><td class="n">${S.n}${partial ? '+' : ''}</td><td class="n">${S.by.passed || 0}</td><td class="n">${S.notPassed}</td><td class="n">${S.by.open ? `<b style="color:#f59e0b">${S.by.open}</b>` : 0}</td><td>${L ? `#${esc(pidNum(L))} ${esc(String(L.title || '').slice(0, 48))} <span style="color:#6b7280">· ${esc(day(L.endIso))}</span> ${pill(propClass(L))}` : '<span style="color:#6b7280">none read yet</span>'}</td><td class="n">${fmtPct(S.turnoutMedian)}</td></tr>`; }).join('')}
          </tbody></table>`;
        main.querySelectorAll('tr[data-dao]').forEach(tr => tr.addEventListener('click', () => { st.counter = 'dao' + tr.dataset.dao; drawRail(); drawMain(); }));
        return;
      }
      const x = t.directory[Number(c.key.slice(3))]; if (!x) return;
      const name = x.dao.name;
      if (x.dao.history !== 'corpus' && opts.loadHistory && !HIST[name]) {
        HIST[name] = { state: 'loading' };
        Promise.resolve().then(() => opts.loadHistory(name)).then((cs) => { HIST[name] = { state: 'done', cards: Array.isArray(cs) ? cs : [] }; }, () => { HIST[name] = { state: 'failed' }; })
          .then(() => { if (doc.body.contains(el) && st.tile === t.key && st.counter === c.key) { drawRail(); drawMain(); } else if (doc.body.contains(el)) drawRail(); });
      }
      const h = HIST[name]; const cs = mergedCards(x); const S = daoStats(cs); const link = daoLink(x.dao, cs);
      main.innerHTML = `<h2>${esc(name)} · ${S.n} prop${S.n === 1 ? '' : 's'} on record · newest first</h2>
        <div class="ac-dhead"><div><b>${S.n}</b><span>props</span></div><div><b>${S.by.passed || 0}</b><span>passed</span></div><div><b>${S.notPassed}</b><span>not passed</span></div><div><b>${S.by.open || 0}</b><span>open now</span></div><div><b>${fmtPct(S.turnoutMedian)}</b><span>median turnout</span></div><div><b>${S.movesFunds}</b><span>moved funds</span></div><div><b style="font-size:13px">${esc(day(S.first))}</b><span>first vote ended</span></div><div><b style="font-size:13px">${esc(day(S.lastEnd))}</b><span>latest vote end</span></div></div>
        <div class="ac-gap" style="margin-bottom:8px">${esc(KIND_UI[x.dao.kind] || '')}${x.dao.kind ? ' · ' : ''}${esc(HIST_UI[x.dao.history] || '')}${h && h.state === 'loading' ? ' · <b>reading the latest 25 from the chain…</b>' : h && h.state === 'failed' ? ' · the chain read failed — showing what the page already has' : ''}${(S.by.exec_failed ? ` · ${S.by.exec_failed} passed but failed to execute` : '')}${(S.by.vetoed ? ` · ${S.by.vetoed} vetoed` : '')}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener">governance site ↗</a>` : ''}</div>
        ${cs.length ? `<div class="ac-plist">${cs.map((p, i) => `<details data-i="${i}"><summary><span>${pill(propClass(p))}</span><span class="id">#${esc(pidNum(p))}</span><span class="tt">${esc(p.title || '(no title)')}</span><span class="mt">${p.live && p.endIso ? 'closes ' + esc(day(p.endIso)) : esc(day(p.endIso))}${p.yesPct != null ? ' · Y ' + Math.round(p.yesPct) + '%' : ''}${p.turnoutPct != null ? ' · turnout ' + fmtPct(Number(p.turnoutPct)) : ''}</span></summary><div class="ac-pbody"></div></details>`).join('')}</div>` : `<div class="ac-empty">${h && h.state === 'loading' ? 'Reading…' : 'No props read for this DAO yet.'}</div>`}`;
      main.querySelectorAll('.ac-plist details').forEach(dt => dt.addEventListener('toggle', () => { const b = dt.querySelector('.ac-pbody'); if (dt.open && !b.innerHTML) { const p = cs[Number(dt.dataset.i)]; b.innerHTML = cardFor(propRow(p, openOf(p) ? 'prop:open' : 'prop:history', openOf(p) ? 'alert' : 'info'), now, opts); } }));
    }
    function drawMain() {
      if (st.tile === '__config') { drawConfig(); rail.querySelectorAll('.ac-rc').forEach(b => b.classList.toggle('active', b.dataset.tile === '__config')); return; }
      const t = tiles.find(x => x.key === st.tile) || tiles[0];
      if (t.kind === 'directory') { const c0 = t.counters.find(x => x.key === st.counter) || t.counters[0]; st.counter = c0.key; drawDirectory(t, c0); main.scrollTop = 0; rail.querySelectorAll('.ac-rc').forEach(b => b.classList.toggle('active', b.dataset.tile === st.tile && b.dataset.counter === st.counter)); return; }
      const c = t.counters.find(x => x.key === st.counter) || t.counters.find(x => x.alerts > 0) || t.counters.find(x => x.n > 0) || t.counters[0]; st.counter = c.key;
      main.innerHTML = (t.kind === 'record' ? `<h2>${esc(t.title)} · ${esc(c.label)} · ${c.n} prop${c.n === 1 ? '' : 's'} across every DAO we watch · newest first</h2>` : `<h2>${esc(t.title)} · ${esc(c.label)} · ${c.alerts} need${c.alerts === 1 ? 's' : ''} a look · ${c.n - c.alerts} activity</h2>`) + (c.rows.length ? c.rows.map(r => cardFor(r, now, opts)).join('') : c.gap ? `<div class="ac-gap"><b>0 — not measured, not assumed.</b> ${esc(c.gap)}.</div>` : '<div class="ac-empty">Nothing in the window. Widen it to 7d, or come back later.</div>');
      main.scrollTop = 0; rail.querySelectorAll('.ac-rc').forEach(b => b.classList.toggle('active', b.dataset.tile === st.tile && b.dataset.counter === st.counter));
    }
    const close = (markSeen) => { doc.body.style.overflow = prevOverflow; el.remove(); doc.removeEventListener('keydown', onKey); if (markSeen) marker.set(now); if (opts.onClose) opts.onClose(now, markSeen); };
    const onKey = (e) => { if (e.key === 'Escape') close(true); };
    doc.addEventListener('keydown', onKey);
    el.querySelector('#ac-full-close').addEventListener('click', () => close(true));
    { const m = el.querySelector('#ac-full-mute'); if (m) m.addEventListener('click', () => { popMute.add(opts.openKeys || []); close(true); }); }   // 2.2.0
    el.querySelectorAll('[data-win]').forEach(b => b.addEventListener('click', () => { if (opts.onWindow) { close(false); opts.onWindow(Number(b.dataset.win), { openTile: st.tile, openCounter: st.counter }); } }));
    drawRail(); drawMain();
    cdStart(doc);   // 2.6.0: keep every countdown in the window current; the timer stops itself once the window is closed
    return { el, state: st, close };
  }

  // the grid on the page: tiles only; a tile opens the full window
  // opts: { onWindow(ms), onClose(), onOpen(tileKey) }
  function render(container, result, opts) {
    opts = opts || {}; const doc = container.ownerDocument; injectCss(doc); vvWire(doc); mvWire(doc);
    const now = result.meta.now, tiles = result.tiles;
    const alertsN = tiles.reduce((s2, t) => s2 + (t.alerts || 0), 0), activityN = tiles.reduce((s2, t) => s2 + (t.total || 0), 0) - alertsN, busy = tiles.filter(t => t.alerts > 0).length;
    const winMs = result.meta.windowMs, newN = tiles.reduce((s2, t) => s2 + (t.newCount || 0), 0);
    const sinceTxt = (winMs >= RULES.WINDOW_LONG_MS ? 'last 30 days' : 'last 7 days') + (result.meta.since ? ` · ${newN} new since you last looked (${ago(result.meta.since, now)})` : '');
    const openFor = (tile, counter) => { if (opts.onOpen) opts.onOpen(tile, counter); else openFull(result, Object.assign({}, opts, { openTile: tile, openCounter: counter, document: doc })); };
    const pt = tiles.find(t => t.key === 'props'), et = tiles.find(t => t.key === 'executed'), dt = tiles.find(t => t.key === 'daos'), vt = tiles.find(t => t.key === 'vp');
    const rest = tiles.filter(t => t.key !== 'props' && t.key !== 'executed' && t.key !== 'daos' && t.key !== 'vp');
    if (pt) {
      // 2.3.0 (owner 2026-10-05: "very ununiform … doesn't look good"): one row of four equal tiles (Live · Executed early · Veto lock ·
      // Recently executed) and one uniform grid of DAO cells — same sizes, same rhythm, nothing hanging off the side
      const SUB = { live: 'voting now', early: 'ran before its vote closed', veto: 'passed · in the veto window' };
      const openN = pt.counters.reduce((a, c) => a + c.n, 0);
      const d7 = et && et.counters.find(c => c.key === 'd7'), d30 = et && et.counters.find(c => c.key === 'd30');
      const tile = (k, label, n, sub, attrs) => `<button type="button" class="ac-big" data-k="${k}" data-on="${n && k !== 'exec' ? 1 : 0}" ${attrs} aria-label="${esc(label)}: ${n}"><div class="k"><span class="ac-dot"></span>${esc(label)}</div><div class="v">${n}</div><div class="d">${sub}</div></button>`;
      container.innerHTML = `<div class="ac-ph"><span class="t">${openN ? `${openN} prop${openN === 1 ? '' : 's'} open` : 'Nothing open right now'}${dt ? ` <span class="s" style="font-weight:400">· ${dt.directory.length} DAOs watched</span>` : ''}</span><span class="s">click any tile for every card — votes, quorum, time left, Quick audit</span></div>
        <div class="ac-row4">${pt.counters.map(c => tile(c.key, c.label, c.n, c.n ? esc(SUB[c.key] || '') : 'none right now', `data-tile="props" data-counter="${c.key}"`)).join('')}${et ? tile('exec', 'Recently executed', d7 ? d7.n : 0, `past 7 days · <b>${d30 ? d30.n : 0}</b> in 30 days`, `data-tile="executed" data-counter="d7"`) : ''}</div>
        ${dt ? `<div class="ac-dwrap"><div class="ac-dhd"><span class="k"><i class="fas fa-landmark"></i>DAOs we watch</span><button type="button" class="ac-dall" data-tile="daos" data-counter="overview">All DAOs &amp; history ›</button></div>
          <div class="ac-dgrid">${dt.directory.map((x, i) => { const part = x.dao.history !== 'corpus'; const o = x.stats.by.open || 0; return `<button type="button" class="ac-dcell" data-on="${o ? 1 : 0}" data-tile="daos" data-counter="dao${i}" title="${esc(x.dao.name)} — ${x.stats.n}${part ? '+' : ''} props read · ${esc(HIST_UI[x.dao.history] || '')} · click for every prop"><span class="nm">${esc(x.dao.name)}</span><span class="ct">${o ? `<i>${o} open</i> · ` : ''}${x.stats.n === 0 && part ? 'tap to read' : `${x.stats.n}${part ? '+' : ''} prop${x.stats.n === 1 && !part ? '' : 's'}`}</span></button>`; }).join('')}</div></div>` : ''}
        ${vt ? (() => { const C = Object.fromEntries(vt.counters.map(c => [c.key, c])); const v = vt.vp; const ch7 = v.total7 != null ? v.total - v.total7 : null;
            const cell = (k, label, val, sub, on) => `<button type="button" class="ac-dcell ac-vcell" data-on="${on ? 1 : 0}" data-tile="vp" data-counter="${k}"><span class="ct">${esc(label)}</span><span class="nm">${val}</span><span class="ct">${sub}</span></button>`;
            return `<div class="ac-dwrap"><div class="ac-dhd"><span class="k"><i class="fas fa-scale-balanced"></i>Voting power · aDAO</span><button type="button" class="ac-dall" data-tile="vp" data-counter="${(vt.counters.find(c => c.alerts) || C.top).key}">Details ›</button></div><div class="ac-vgrid">
              ${cell('top', 'Biggest wallet', ((v.top1 / v.total) * 100).toFixed(1) + '%', esc(v.top1Label.split(' staked')[0]).slice(0, 34), false)}
              ${cell('top', 'Top 3 combined', ((v.top3 / v.total) * 100).toFixed(1) + '%', v.top3 + ' of ' + v.total.toLocaleString() + ' staked', false)}
              ${cell('surge', 'Staked total', v.total.toLocaleString(), ch7 != null ? `${ch7 >= 0 ? '+' : ''}${ch7} this week` : '—', false)}
              ${cell('surge', 'Stake surges', String(C.surge.n), C.surge.n ? 'one wallet staking fast' : 'none this week', C.surge.n > 0)}
              ${cell('cross', 'Crossed 5% / 10%', String(C.cross.n), C.cross.n ? 'a wallet grew past a line' : 'none this week', C.cross.n > 0)}
              ${cell('piles', 'Could stake', String(C.piles.n), C.piles.n ? `wallets with ${RULES.VP_PILE}+ unstaked` : 'no big unstaked piles', false)}
            </div></div>`; })() : ''}
        ${rest.length ? `<div class="ac-grid" style="margin-top:12px">${rest.map(t => `<div class="ac-tile" data-tile="${t.key}" data-state="${t.state}" role="button" tabindex="0"><div class="ac-title"><span class="ac-dot"></span>${esc(t.title)}</div><div class="ac-counters">${t.counters.map(c => `<span>${esc(c.label)} = <b class="${c.alerts ? 'ac-n-alert' : 'ac-n-info'}">${c.alerts ? c.alerts : c.n}</b></span>`).join('')}</div></div>`).join('')}</div>` : ''}`;
      container.querySelectorAll('[data-tile]').forEach(b => b.addEventListener('click', () => openFor(b.dataset.tile, b.dataset.counter || null)));
    } else {
    container.innerHTML = `
      <div class="ac-head">
        <div>${alertsN ? `<span class="ac-busy"><i class="fas fa-triangle-exclamation mr-1"></i>${alertsN} thing${alertsN === 1 ? '' : 's'} need${alertsN === 1 ? 's' : ''} a look</span>` : `<span class="ac-quiet"><i class="fas fa-circle-check mr-1"></i>Nothing needs your attention across Terra right now</span>`}<span class="text-[11px] text-gray-500 ml-2">· ${activityN} activity item${activityN === 1 ? '' : 's'} (grey — for the record, not for action)</span>
          <span class="text-[10px] text-gray-500 ml-2">${esc(sinceTxt)} · amber = needs a look · grey = activity · red = about your wallet · click a tile for the full view</span></div>
        <div class="ac-win"><button class="ac-tab ${winMs < RULES.WINDOW_LONG_MS ? 'active' : ''}" data-win="${RULES.WINDOW_DEFAULT_MS}">7d</button><button class="ac-tab ${winMs >= RULES.WINDOW_LONG_MS ? 'active' : ''}" data-win="${RULES.WINDOW_LONG_MS}">30d</button></div>
      </div>
      <div class="ac-grid">${tiles.map(t => `<div class="ac-tile" data-tile="${t.key}" data-state="${t.state}" role="button" tabindex="0" aria-label="${esc(t.title)}: ${t.total} in window — open the full view">
          <div class="ac-title"><span class="ac-dot"></span>${esc(t.title)}</div>
          <div class="ac-counters">${t.counters.map(c => `<span data-counter="${c.key}" title="${esc(c.gap || (c.alerts ? c.alerts + ' need a look' : c.n ? 'activity only' : ''))}">${esc(c.label)} = <b class="${c.alerts ? 'ac-n-alert' : 'ac-n-info'}">${c.alerts ? c.alerts : c.n}</b>${c.alerts && c.n > c.alerts ? `<i class="ac-n-more">+${c.n - c.alerts}</i>` : ''}</span>`).join('')}</div>
        </div>`).join('')}</div>`;
    container.querySelectorAll('.ac-tile').forEach(el => { const open = () => { if (opts.onOpen) opts.onOpen(el.dataset.tile); else openFull(result, Object.assign({}, opts, { openTile: el.dataset.tile, document: doc })); }; el.addEventListener('click', open); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); });
    container.querySelectorAll('[data-win]').forEach(b => b.addEventListener('click', () => { if (opts.onWindow) opts.onWindow(Number(b.dataset.win)); }));
    }
    // 1.10.0 (owner): the popup is back — BOTH. The banner stays; on page load the full view opens by itself.
    // 2.2.0 (owner 2026-10-04): with the props home it opens at the START OF EVERY VISIT while anything is open (once per browser
    // session — sessionStorage), not once per browser forever; it opens again in the same visit only for a prop it has not shown.
    // "Don't pop up again until a new prop opens" mutes the props it showed in this browser. opts.popupReady === false holds it
    // until the page's slow live read has landed, so the window does not open twice as cards arrive.
    let popped = false;
    if (opts.popup !== false && pt) {
      const openRows = pt.counters.flatMap(c => c.rows); const keys = openRows.map(propKey);
      const sess = popSession.get(), mute = popMute.get(); const fresh = keys.filter(k => !sess.has(k) && !mute.has(k));
      if (fresh.length && opts.popupReady !== false && !doc.getElementById('ac-full')) { popSession.add(keys); popped = true;
        const firstC = pt.counters.find(c => c.rows.some(r => fresh.includes(propKey(r))));
        openFull(result, Object.assign({}, opts, { document: doc, openTile: 'props', openCounter: firstC ? firstC.key : null, popup: true, openKeys: keys })); }
    } else if (opts.popup !== false) {
      // "new" for the popup = an alert whose key was never marked seen (a live vote's ts is its END, so time cannot say "new").
      // Every close of the full view (X, Escape, mark-seen) marks what it showed as seen, so the popup returns only for something new.
      const keyOf = (r) => (r.rule || '') + '|' + (r.label || ''); const seen = seenSet.get(); const alerts = tiles.flatMap(t => t.counters.flatMap(c => c.rows.filter(r => r.severity === 'alert')));
      const fresh = alerts.filter(r => !seen.has(keyOf(r)));
      if (fresh.length && !doc.getElementById('ac-full')) { const firstTile = tiles.find(t => t.counters.some(c => c.rows.some(r => r.severity === 'alert' && !seen.has(keyOf(r))))); popped = true;
        openFull(result, Object.assign({}, opts, { document: doc, openTile: firstTile ? firstTile.key : undefined, popup: true, onClose: (n, markSeen) => { seenSet.add(alerts.map(keyOf)); if (opts.onClose) opts.onClose(n, markSeen); } })); } }
    return { popped };
  }

  // 1.4.0 — one Live Activity item → the same card the full window shows (index reuses it under each feed row)
  function itemCard(x, opts) {
    const r = row({ ts: x.ts, label: `#${x.token != null ? x.token : '?'} ${x.label}`, value: x.sub || '', link: x.tx ? `https://chainsco.pe/terra2/tx/${x.tx}` : null, linkLabel: x.tx ? 'tx' : null, rule: 'live-activity:' + x.kind, source: x.tx ? 'ledger / transfers' : 'flows', raw: { token: x.token, tx: x.tx }, mine: !!(opts && opts.myTokens && x.token != null && opts.myTokens.has(String(x.token))), data: { item: x } });
    return nftCard(r, (opts && opts.now) || Date.now(), opts || {});
  }
  // 1.5.0 — the same facts as itemCard, laid flat for the right-hand side of a feed row (desktop). Pieces are the card's own
  // helpers (partyBlock / usdAt / tokenInfo), so nothing is computed twice or differently.
  function itemInline(x, opts) {
    opts = opts || {}; const tok = x.token; const info = opts.tokenInfo && tok != null ? opts.tokenInfo(tok) : null;
    const amt = num(x.amt), sym = x.sym; let price = '';
    if (amt != null && sym) { const then = x.usd != null ? x.usd : (opts.usdAt ? opts.usdAt(sym, amt, x.ts) : null), nowUsd = opts.usdNow ? opts.usdNow(sym, amt) : null; const spread = then && nowUsd ? (nowUsd - then) / then * 100 : null;
      price = `${then != null ? fmtUsd(then) + ' then' : ''}${nowUsd != null ? ` · ${fmtUsd(nowUsd)} now` : ''}${spread != null ? ` <span class="${spread < 0 ? 'ac-neg' : 'ac-pos'}">${spread >= 0 ? '+' : ''}${spread.toFixed(1)}%</span>` : ''}`; }
    const status = info ? `<span class="ac-pill ${info.broken ? 'red' : 'green'}">${info.broken ? 'broken' : 'unbroken'}</span>${info.listed ? `<span class="ac-pill cyan">listed · ${esc(info.venue || '')}</span>` : info.staked ? `<span class="ac-pill gray">staked · ${esc(info.where || '')}</span>` : info.where === 'wallet' ? '<span class="ac-pill gray">liquid</span>' : ''}` : '';
    const k = x.kind;
    const own = info && info.owner;   // the inventory's real_owner: for a listing that IS the lister, for a delist the wallet that took it back
    const pairs = k === 'sale' ? [['Seller', x.seller || x.from], ['Buyer', x.buyer || x.to]] : k === 'listing' ? [['Lister', x.seller || x.from || own]] : k === 'delisting' ? [['Delisted by', x.seller || x.from || x.to || own]] : k === 'bid' ? [['Bidder', x.bidder || x.from], ['Owner', info && info.owner]] : k === 'staked' ? [['Staker', x.from]] : k === 'unstaked' ? [['Unstaker', x.to || x.from]] : k === 'claimed' ? [['Claimed by', x.to]] : k === 'transferred' ? [['From', x.from], ['To', x.to]] : [['Owner', info && info.owner]];
    const parties = pairs.filter(p => p[1]).map(([role, a]) => { const name = opts.nameOf ? opts.nameOf(a) : null, h = opts.holdingsOf ? opts.holdingsOf(a) : null; const hold = h ? (h.total ? `${h.total} NFT${h.total === 1 ? '' : 's'} · L${h.listed} · Q${h.liquid} · S${h.staked} · B${h.broken}` : 'no aDAO NFTs') : '';
      return `<span class="ac-il-party"><span class="ac-role">${esc(role)}</span><a href="https://chainsco.pe/terra2/address/${esc(a)}" target="_blank" rel="noopener" title="${esc(a)}${hold ? ' — ' + esc(hold.replace(/L(\d+) · Q(\d+) · S(\d+) · B(\d+)/, 'listed $1 · liquid $2 · staked $3 · broken $4')) : ''}">${name ? esc(name) : esc(a.slice(0, 10) + '…' + a.slice(-4))}</a>${hold ? `<span class="ac-il-hold">${esc(hold)}</span>` : ''}</span>`; }).join('');
    return `<div class="ac-inline">${price ? `<div class="ac-il-price">${price}</div>` : ''}${status ? `<div class="ac-il-status">${status}</div>` : ''}${parties ? `<div class="ac-il-parties">${parties}</div>` : ''}</div>`;
  }
  root.AlertCenter = { VERSION, RULES, build, render, openFull, itemCard, itemInline, marker, decodeMsgs, _ago: ago, countdown: { row: cdRow, tick: cdTick, start: cdStart, parts: cdParts, now: null } };   // 2.6.0: countdown.now = a clock to use instead of Date.now (gates)
})(typeof window !== 'undefined' ? window : globalThis);
