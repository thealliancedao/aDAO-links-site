#!/usr/bin/env node
// gate-prop-countdown.mjs — lib/alert-center.js 2.6.0 alone (jsdom): the countdown on a live proposal card.
//  A the row as drawn (Terra #4858's own numbers and end time, the clock set to 30 Nov 2026 14:09:00 UTC → 2 – 05:23:43)
//  B the tick: a second later · the last 24 hours (amber) · the last hour (red) · the end (zeros, "Closed") · never negative
//  C an ESTIMATED end (a block height turned into a time): no seconds, says it is an estimate
//  D cards that are not a live vote keep what they had: "vote ended", "veto window closes" — no countdown
//  E a live vote with no numbers yet still counts down
//  F the timer: one per page, it moves the digits by itself and stops once the window is closed
//  G the reader's own time is written beside UTC when they are not on UTC
//  H (CORPUS=<dao-originations/terra/governance/proposals.json>) every live prop of the real capture: the digits add up to the
//    seconds left to the capture's own end time
// Run from the repo root: node gate-prop-countdown.mjs      (LIB=<file> runs it on another copy of the lib — planted faults)
process.env.TZ = 'UTC';
import { JSDOM } from 'jsdom'; import fs from 'fs';
let pass = 0, fail = 0; const ok = (m, c, x) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (x !== undefined ? ' → ' + JSON.stringify(x).slice(0, 500) : '')); } };
const LIB = fs.readFileSync(process.env.LIB || 'lib/alert-center.js', 'utf8');
const mk = () => { const dom = new JSDOM('<!doctype html><html><head></head><body><div id="ac"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://thealliancedao.com/' }); const w = dom.window; w.eval(LIB); return { w, d: w.document }; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const T0 = Date.parse('2026-11-30T14:09:00.000Z'), S = 1000, M = 60 * S, HR = 60 * M, DAY = 24 * HR;
const END = '2026-12-02T19:32:43.278Z', endMs = Date.parse(END);   // Terra #4858's voting end, from the governance capture
const cards = [
  { dao: 'Terra (LUNA)', id: 4858, kind: 'x-gov', title: 'Suspend Terra Alliance Rewards', status: 'Open', live: true, pending: false, endIso: END, yesPct: 4.89949548514179, noPct: 49.43492543396192, abstainPct: 45.62436097663515, turnoutPct: 21.229140469526307, quorumPct: 30, thresholdPct: 50, link: '#' },
  { dao: 'Capapult', id: 77, kind: 'anchor-gov', title: 'An anchor poll with an estimated end', status: 'Open', live: true, pending: false, daysLeft: 1.5, daysLeftEstimated: true, endIso: new Date(T0 + 1.5 * DAY).toISOString(), yesPct: 60, noPct: 10, turnoutPct: 12, quorumPct: 10, thresholdPct: 50, link: '#' },
  { dao: 'aDAO', id: 901, title: 'A live vote with no numbers yet', status: 'Open', live: true, pending: false, endIso: new Date(T0 + 3 * DAY + 4 * HR + 5 * M + 6 * S).toISOString(), link: '#' },
  { dao: 'aDAO', id: 902, title: 'Passed and in its veto window', status: 'Passed', live: false, pending: true, vetoUntil: new Date(T0 + 2 * DAY).toISOString(), endIso: new Date(T0 - 1 * DAY).toISOString(), yesPct: 90, noPct: 5, turnoutPct: 40, quorumPct: 20, thresholdPct: 50, link: '#' },
  { dao: 'aDAO', id: 903, title: 'Closed two days ago', status: 'Executed', live: false, pending: false, endIso: new Date(T0 - 2 * DAY).toISOString(), yesPct: 80, noPct: 10, turnoutPct: 35, quorumPct: 20, thresholdPct: 50, link: '#' },
];
const open = (counter, cs, tile) => { const { w, d } = mk(); const clock = { t: T0 }; w.AlertCenter.countdown.now = () => clock.t;
  const R = w.AlertCenter.build({ now: T0, alertsDoc: { alerts: [] }, lpPools: [], props: { cards: cs || cards, isOpen: (c) => !!(c.live || c.pending) }, items: [] }, {});
  const win = w.AlertCenter.openFull(R, { document: d, openTile: tile || 'props', openCounter: counter }); return { w, d, clock, win, R }; };
const cardOf = (d, re) => [...d.querySelectorAll('#ac-full .ac-card')].find(c => re.test(c.textContent));
const digits = (el) => ['d', 'h', 'm', 's'].map(k => { const b = el.querySelector(`b[data-u="${k}"]`); return b ? b.textContent : null; });
const txt = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();

console.log('— A · the row as drawn');
{ const { w, d } = open('live');
  ok('lib 2.6.0', w.AlertCenter.VERSION === '2.6.0', w.AlertCenter.VERSION);
  const page = fs.readFileSync('index.html', 'utf8'); ok('index.html loads this version of the lib', page.includes(`/lib/alert-center.js?v=${w.AlertCenter.VERSION}"`), (page.match(/alert-center\.js\?v=[\d.]+/) || [])[0]);
  const c = cardOf(d, /Suspend Terra Alliance Rewards/), cd = c && c.querySelector('.ac-cd'), row = cd && cd.closest('.row');
  ok('the Terra #4858 card has one countdown, in a row of its own labelled "Closes in"', !!cd && c.querySelectorAll('.ac-cd').length === 1 && txt(row.querySelector('.lab')) === 'Closes in', c && txt(c).slice(0, 200));
  ok('at 30 Nov 14:09:00 UTC it reads 2 – 05 : 23 : 43', cd && digits(cd).join('|') === '2|05|23|43', cd && digits(cd));
  { const html = w.AlertCenter.countdown.row(cards[0]); ok('the row is right as first drawn, before any tick (no flash of 5 for 05)', ['<b data-u="d">2</b>', '<b data-u="h">05</b>', '<b data-u="m">23</b>', '<b data-u="s">43</b>'].every(x => html.includes(x)) && w.AlertCenter.countdown.row(cards[4]) === '' && w.AlertCenter.countdown.row(null) === '', html.slice(0, 400)); }
  ok('the units are named: days · hrs · min · sec, and the separators are – : :', cd && [...cd.querySelectorAll('.u i')].map(i => i.textContent).join(' ') === 'days hrs min sec' && [...cd.querySelectorAll('em')].map(e => e.textContent).join('') === '–::', cd && cd.innerHTML.slice(0, 300));
  ok('it says when: "ends Wed 2 Dec · 19:32 UTC" (no "your time" on a UTC clock)', txt(row.querySelector('.ac-cdn')) === 'ends Wed 2 Dec · 19:32 UTC', txt(row && row.querySelector('.ac-cdn')));
  ok('it carries the end itself and is a timer for a screen reader', cd && cd.dataset.end === END && cd.getAttribute('role') === 'timer' && /vote closes/.test(cd.getAttribute('aria-label') || ''), cd && cd.outerHTML.slice(0, 200));
  ok('more than a day left: no amber, no red', cd && !cd.classList.contains('soon') && !cd.classList.contains('last') && !cd.classList.contains('done'), cd && cd.className);
  ok('the old "closes in 2d 5h" pill is gone; the other pills stay (short of quorum · yes below the line · if it closed now)', c && ![...c.querySelectorAll('.ac-pill')].some(p => /closes in/i.test(p.textContent)) && /short of quorum/i.test(txt(c)) && /yes below the 50% line/i.test(txt(c)) && /if it closed now: fails — no quorum/.test(txt(c)), c && [...c.querySelectorAll('.ac-pill')].map(p => p.textContent));
  ok('the row sits after Turnout and before the pills', (() => { const kids = [...c.querySelector('.ac-vs').children].map(k => k.classList.contains('verdict') ? 'verdict' : txt(k.querySelector('.lab'))); return kids.join(' > ') === 'Yes vs No > Turnout > Closes in > verdict'; })(), [...c.querySelector('.ac-vs').children].map(k => k.className));
}

console.log('— B · the tick');
{ const { w, d, clock } = open('live'); const cd = cardOf(d, /Suspend Terra/).querySelector('.ac-cd'), row = cd.closest('.row'); const tick = (t) => { clock.t = t; return w.AlertCenter.countdown.tick(d); };
  ok('tick() answers how many countdowns are on the page (3 live votes)', tick(T0) === 3, tick(T0));
  tick(T0 + S); ok('one second later: 2 – 05 : 23 : 42', digits(cd).join('|') === '2|05|23|42', digits(cd));
  tick(T0 + 44 * S); ok('44 s later the minute turns: 2 – 05 : 22 : 59', digits(cd).join('|') === '2|05|22|59', digits(cd));
  tick(endMs - DAY); ok('exactly 24 h left: 1 – 00 : 00 : 00, still cyan', digits(cd).join('|') === '1|00|00|00' && cd.className === 'ac-cd', [digits(cd), cd.className]);
  tick(endMs - DAY + S); ok('23:59:59 left: 0 – 23 : 59 : 59, amber', digits(cd).join('|') === '0|23|59|59' && cd.classList.contains('soon') && !cd.classList.contains('last'), [digits(cd), cd.className]);
  tick(endMs - HR + S); ok('59:59 left: 0 – 00 : 59 : 59, red (and no longer amber)', digits(cd).join('|') === '0|00|59|59' && cd.classList.contains('last') && !cd.classList.contains('soon'), [digits(cd), cd.className]);
  tick(endMs - 400); ok('under a second left: 0 – 00 : 00 : 00 but not closed yet', digits(cd).join('|') === '0|00|00|00' && !cd.classList.contains('done') && txt(row.querySelector('.lab')) === 'Closes in', [digits(cd), cd.className]);
  tick(endMs); ok('at the end: zeros, grey, the label reads "Closed" and the note says the result follows', digits(cd).join('|') === '0|00|00|00' && cd.classList.contains('done') && !cd.classList.contains('last') && txt(row.querySelector('.lab')) === 'Closed' && /^Voting has closed\. The result shows the next time this page reads the chain\.$/.test(txt(row.querySelector('.ac-cdn'))), [digits(cd), cd.className, txt(row)]);
  tick(endMs + 3 * HR); ok('three hours past the end: still zeros — never a negative number', digits(cd).join('|') === '0|00|00|00' && !/-/.test(digits(cd).join('')), digits(cd));
  tick(T0); ok('a clock set right again un-closes it: digits, the "Closes in" label and the end note all come back', digits(cd).join('|') === '2|05|23|43' && cd.className === 'ac-cd' && txt(row.querySelector('.lab')) === 'Closes in' && txt(row.querySelector('.ac-cdn')) === 'ends Wed 2 Dec · 19:32 UTC', [digits(cd), cd.className, txt(row)]);
}

console.log('— C · an estimated end');
{ const { w, d, clock } = open('live'); const c = cardOf(d, /anchor poll/), cd = c.querySelector('.ac-cd'), row = cd.closest('.row');
  ok('days – hours : minutes, and no seconds box', digits(cd).join('|') === '1|12|00|' && !cd.querySelector('b[data-u="s"]') && [...cd.querySelectorAll('.u i')].map(i => i.textContent).join(' ') === 'days hrs min', digits(cd));
  ok('it says "ends about … UTC · estimated from the block height"', /^ends about Wed 2 Dec · 02:09 UTC · estimated from the block height$/.test(txt(row.querySelector('.ac-cdn'))), txt(row.querySelector('.ac-cdn')));
  clock.t = Date.parse(cd.dataset.end) + 60 * S; w.AlertCenter.countdown.tick(d);
  ok('past the estimate it does not claim the vote is closed', txt(row.querySelector('.lab')) === 'Est. end passed' && /^The estimated end has passed\./.test(txt(row.querySelector('.ac-cdn'))) && !/Voting has closed/.test(txt(row)), txt(row));
}

console.log('— D · cards that are not a live vote');
{ const a = open('veto'); const v = cardOf(a.d, /veto window/);
  ok('a prop in its veto window: no countdown, the veto pill as before', !!v && !v.querySelector('.ac-cd') && /veto window closes 2026-12-02 14:09 UTC/.test(txt(v)), v && txt(v).slice(0, 300));
  const b = open('d7', null, 'executed'); const x = cardOf(b.d, /Closed two days ago/);
  ok('a closed vote: no countdown, "vote ended 2026-11-28" as before', !!x && !x.querySelector('.ac-cd') && /vote ended 2026-11-28/.test(txt(x)), x && txt(x).slice(0, 300));
}

console.log('— E · a live vote with no numbers yet');
{ const { d } = open('live'); const c = cardOf(d, /no numbers yet/), cd = c && c.querySelector('.ac-cd');
  ok('it still counts down: 3 – 04 : 05 : 06, with no vote bars invented', !!cd && digits(cd).join('|') === '3|04|05|06' && !c.querySelector('.track'), cd && digits(cd));
}

console.log('— F · the timer');
{ const { w, d, clock, win } = open('live'); const cd = cardOf(d, /Suspend Terra/).querySelector('.ac-cd');
  ok('opening the window starts one timer', d.__acCdTimer != null);
  w.AlertCenter.countdown.start(d); w.AlertCenter.countdown.start(d);   // asked twice more: still one timer
  let reads = 0; w.AlertCenter.countdown.now = () => { reads++; return clock.t; };   // the timer reads the clock once each time it fires
  clock.t = T0 + 7 * S; await sleep(2200);
  ok('left alone, the page moves the digits itself (2 – 05 : 23 : 36)', digits(cd).join('|') === '2|05|23|36', digits(cd));
  ok(`it fires once a second — ${reads} reads of the clock in 2.2 s (two timers would make 4 or more)`, reads >= 2 && reads <= 3, reads);
  win.close(false); await sleep(2150);
  ok('closing the window stops the timer', d.__acCdTimer === null && !d.querySelector('.ac-cd'), d.__acCdTimer);
  reads = 0; await sleep(1200); ok('and nothing fires after that', reads === 0, reads);
}

console.log('— G · the reader\'s own time');
{ process.env.TZ = 'Asia/Tokyo'; const { d } = open('live'); const note = txt(cardOf(d, /Suspend Terra/).querySelector('.ac-cdn'));   // nine hours ahead: the reader's day is already Thursday
  ok('on a Tokyo clock the note adds the local time, with its own weekday: "… Wed 2 Dec · 19:32 UTC · Thu 4:32 AM your time"', /^ends Wed 2 Dec · 19:32 UTC · Thu,? 4:32\s?AM your time$/.test(note), note);
  process.env.TZ = 'UTC'; }

if (process.env.CORPUS) {
  console.log('— H · the real governance capture');
  const doc = JSON.parse(fs.readFileSync(process.env.CORPUS, 'utf8')); const all = Array.isArray(doc.proposals) ? doc.proposals : Object.values(doc.proposals || {});
  const at = Date.parse(doc.exportedAt), live = all.filter(p => p && p.live && p.expiration && p.expiration.at_time_iso && Date.parse(p.expiration.at_time_iso) > at);
  ok(`the capture (${doc.exportedAt}) has at least one live prop with an end time`, live.length > 0 && isFinite(at), live.length);
  const cs = live.map(p => ({ dao: doc.daoName || 'Terra (LUNA)', id: Number(String(p.id).replace(/\D/g, '')), kind: p.governanceKind || doc.governanceKind, title: p.title, status: p.status, live: true, pending: false, endIso: p.expiration.at_time_iso, yesPct: p.voting && p.voting.yesPercent, noPct: p.voting && p.voting.noPercent, abstainPct: p.voting && p.voting.abstainPercent, turnoutPct: p.voting && p.voting.turnout, quorumPct: p.voting && p.voting.quorumThreshold, thresholdPct: p.voting && p.voting.passThreshold, link: '#' }));
  const { w, d } = mk(); w.AlertCenter.countdown.now = () => at;
  const R = w.AlertCenter.build({ now: at, alertsDoc: { alerts: [] }, lpPools: [], props: { cards: cs, isOpen: (c) => !!(c.live || c.pending) }, items: [] }, {}); w.AlertCenter.openFull(R, { document: d, openTile: 'props', openCounter: 'live' });
  for (const c of cs) { const el = [...d.querySelectorAll('#ac-full .ac-card')].find(x => x.textContent.includes(c.title)), cd = el && el.querySelector('.ac-cd'); const g = cd ? digits(cd).map(Number) : []; const secs = g[0] * 86400 + g[1] * 3600 + g[2] * 60 + g[3], want = Math.floor((Date.parse(c.endIso) - at) / 1000);
    ok(`#${c.id}: ${cd ? digits(cd).join(' ') : '—'} adds up to the ${want} seconds between the capture and its end (${c.endIso})`, !!cd && secs === want && cd.dataset.end === new Date(c.endIso).toISOString(), [g, secs, want]); }
} else console.log('(H skipped: set CORPUS=<dao-originations/terra/governance/proposals.json> to check the real capture)');

console.log(`\n=== GATE prop-countdown: ${pass} passed, ${fail} failed ===`); process.exit(fail ? 1 : 0);
