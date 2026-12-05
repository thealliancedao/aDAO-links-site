#!/usr/bin/env node
// gate-tla-explained.mjs — tla-explained.html against a REAL read of the two products it shows (APR = tla-core dex-data/eris-apr/current.json,
// SNAP = member-data/tla-snapshot/current.json). Every expected figure is computed from those files, never typed. Also: the eight steps are
// all there in order, every internal link points at a file in this repo, the cover, Back/Next and the hash route work, and the page never
// uses the words the site bans (safe / legit / genuine / approved) or gives advice.
// Usage: APR=<eris-apr current.json> SNAP=<tla-snapshot current.json> node gate-tla-explained.mjs
import { JSDOM } from 'jsdom'; import fs from 'fs'; import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname); const { APR, SNAP, RUNWAY, PRICES } = process.env; if (!APR || !SNAP) { console.error('APR and SNAP required (RUNWAY, PRICES optional)'); process.exit(1); }
const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8')); const A = J(APR), S = J(SNAP), RW = RUNWAY ? J(RUNWAY) : null, PX = PRICES ? J(PRICES) : null; const html = fs.readFileSync(path.join(here, 'tla-explained.html'), 'utf8');
let PASS = 0, FAIL = 0; const check = (n, ok, x) => { if (ok) { PASS++; console.log('  ✓ ' + n); } else { FAIL++; console.log('  ✗ ' + n + (x !== undefined ? '  ← ' + JSON.stringify(x).slice(0, 300) : '')); } };
const fnum = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
async function page(o = {}) { const asked = []; const files = { 'dex-data/eris-apr/current.json': o.apr === undefined ? A : o.apr, 'member-data/tla-snapshot/current.json': o.snap === undefined ? S : o.snap, 'tla-voting/bribe-state/runway.json': o.run === undefined ? RW : o.run, 'network-and-prices/current.json': o.px === undefined ? PX : o.px };
  const fetchStub = async (u) => { const url = String(u).split('?')[0]; asked.push(url); const k = Object.keys(files).find((f) => url.endsWith('/tla-core/main/' + f)); const v = k ? files[k] : null; return v ? { ok: true, json: async () => v } : { ok: false, json: async () => null }; };
  const dom = new JSDOM(html.replace(/<script[^>]*src=[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, ''), { url: 'https://theadao.com/tla-explained.html' + (o.hash || ''), runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) { w.SiteHeader = { mount(x) { w.__header = x; } }; w.SiteFooter = { mount(x) { w.__footer = x; } }; w.fetch = fetchStub; w.__errors = []; w.addEventListener('error', (e) => w.__errors.push(String(e.message))); w.HTMLElement.prototype.scrollTo = function () {}; w.scrollTo = () => {}; w.HTMLMediaElement.prototype.play = function () { this.__played = true; return Promise.resolve(); }; w.HTMLMediaElement.prototype.pause = function () {}; w.eval(fs.readFileSync(path.join(here, 'lib/tla-player.js'), 'utf8')); } });
  const w = dom.window; for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 10));
  const d = w.document, text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
  return { w, d, text, asked, $: (id) => d.getElementById(id), all: (s) => [...d.querySelectorAll(s)], click: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) }; }

console.log('— A the page, its steps, its sources —');
const P = await page(); const X = P.w.__tlaExplained;
check('no page error; it reads eris-apr, tla-snapshot, the bribe runway, the price file and the weekly clip index from tla-core and nothing else', P.w.__errors.length === 0 && P.asked.length === 5 && P.asked.every((u) => /raw\.githubusercontent\.com\/thealliancedao\/tla-core\/main\//.test(u)) && P.asked.some((u) => u.endsWith('tla-clips/index.json')), [P.w.__errors, P.asked]);
check('footer carries the rev and the TLA changelog key', P.w.__footer && P.w.__footer.rev === X.REV && P.w.__footer.page === 'tla-explained');
const want = ['what', 'yield', 'amp', 'take', 'risk', 'lock', 'bribe', 'eco'];
check('eight steps in the owner\'s order: what · yield · amplified · take rate · risks · locks · bribes · the projects', X.STEPS.map((s) => s.id).join(',') === want.join(','), X.STEPS.map((s) => s.id));
check('every step has a title, a lead and either points, risks or the project list', X.STEPS.every((s) => s.title && s.lead && ((s.pts && s.pts.length >= 3) || (s.risks && s.risks.length >= 5) || (s.eco && s.eco.length >= 6))));
check('the cover lists all eight; the deck holds cover + 8', P.all('.toc button').length === 8 && P.all('.step').length === 9);
const risks = X.STEPS.find((s) => s.id === 'risk').risks.map((r) => r[0].toLowerCase());
check('risks cover IL, votes moving, take rate, liquidation, contract/upgrade, LST/bridge', ['impermanent', 'votes moving', 'take rate', 'liquidation', 'upgrade', 'bridge'].every((k) => risks.some((r) => r.includes(k))), risks);
const eco = X.STEPS.find((s) => s.id === 'eco').eco.map((e) => e[0]);
check('the projects step names Eris, Votion, Phoenix Directive, Boost, Atrium, Credia and this site', ['Eris', 'Votion', 'Phoenix Directive', 'Boost', 'Atrium', 'Credia', 'TLA Stats'].every((k) => eco.some((e) => e.includes(k))), eco);
const internal = P.all('a[href]').map((a) => a.getAttribute('href')).filter((h) => !/^(https?:|#|mailto:)/.test(h)).map((h) => h.split('#')[0]);
const missing = [...new Set(internal)].filter((h) => !fs.existsSync(path.join(here, h)));
check('every internal link points at a file in this repo', missing.length === 0, missing);
const imgs = P.all('.eco img').map((i) => i.getAttribute('src')); const missImg = imgs.filter((s) => !fs.existsSync(path.join(here, decodeURIComponent(s))));
check('every project logo exists', missImg.length === 0, missImg);
const body = P.text(P.d.body).toLowerCase();
check('no banned words, no advice', !/\b(safe|legit|genuine|approved|guaranteed|risk-free|should buy|you should)\b/.test(body), body.match(/\b(safe|legit|genuine|approved|guaranteed|risk-free|should buy|you should)\b/g));

{ const vids = P.all('.watch'); const srcs = vids.map((w) => w.getAttribute('data-src')); const posters = P.all('.watch button').map((b) => (b.getAttribute('style').match(/url\('([^']+)'\)/) || [])[1]);
  check('a clip per step; every clip and poster file exists in the repo', vids.length === 8 && [...srcs, ...posters].every((f) => f && fs.existsSync(path.join(here, f))), [...srcs, ...posters].filter((f) => !f || !fs.existsSync(path.join(here, f))));
  const pl = P.d.querySelector('#tla-player'), items = P.all('#tla-player .tlp-item'), pv = pl && pl.querySelector('video');
  check('the cover carries the player: the epoch recap first, then the eight steps in order', items.length === 9 && items[0].classList.contains('recap') && items.slice(1).map((b) => P.text(b.querySelector('.t'))).join('|') === X.STEPS.map((s) => s.title).join('|'), items.map((b) => P.text(b.querySelector('.t'))));
  const files = P.w.TlaPlayer.FALLBACK.flatMap((c) => [c.src, c.poster]);
  check('every file the player lists exists in the repo (recap mp4 + poster included)', files.every((f) => fs.existsSync(path.join(here, f))), files.filter((f) => !fs.existsSync(path.join(here, f))));
  check('nothing downloads on load: the player\'s video has preload=none and no src; the step clips are posters only', pv && pv.preload === 'none' && !pv.getAttribute('src') && P.all('video').length === 1 && vids.every((w) => !w.querySelector('video')));
  P.click(items[2]); await new Promise((r) => setTimeout(r, 30));
  check('picking a clip from the list plays it in the window (src set, play called, the item marked)', pv.getAttribute('src') === P.w.TlaPlayer.FALLBACK[2].src && pv.__played && items[2].classList.contains('on') === false && P.d.querySelector('#tla-player .tlp-item.on').dataset.i === '2' && P.text(P.d.querySelector('.tlp-now h3')) === X.STEPS[1].title);
  pv.dispatchEvent(new P.w.Event('ended')); await new Promise((r) => setTimeout(r, 10));
  check('when a clip ends the next one is offered (up-next card names it) and plays after the countdown', P.d.querySelector('.tlp-next').classList.contains('on') && P.text(P.d.querySelector('.tlp-next .t')) === X.STEPS[2].title);
  await new Promise((r) => setTimeout(r, 5300));
  check('…auto-advanced to the next clip after 5 s', pv.getAttribute('src') === P.w.TlaPlayer.FALLBACK[3].src && P.d.querySelector('#tla-player .tlp-item.on').dataset.i === '3');
  check('the player on the cover does not touch the page\'s hash (the deck owns it)', P.w.location.hash === '');
  P.click(vids[1].querySelector('button')); await new Promise((r) => setTimeout(r, 30));
  check('tapping a step\'s poster still plays that step inline, with controls', vids[1].querySelector('video') && vids[1].querySelector('video').getAttribute('src') === srcs[1] && vids[1].querySelector('video').hasAttribute('playsinline') && vids[1].querySelector('video').controls);
  const script = JSON.parse(fs.readFileSync(path.join(here, 'assets/video/tla/script.json'), 'utf8'));
  check('the narration script in the repo has the same eight steps in the same order as the page', script.clips.map((c) => c.id).join(',') === X.STEPS.map((s) => s.id).join(','));
  const nums = JSON.parse(fs.readFileSync(path.join(here, 'assets/video/tla/numbers-in-the-clips.json'), 'utf8'));
  check('the recap\'s numbers are published beside the clips (numbers-in-the-clips.json → recap, epoch named)', nums.recap && nums.recap.epoch === 214 && nums.recap.as_of, nums.recap); }
console.log('— B today\'s numbers, computed from the two files —');
const g = A.alliance.per_gauge, w = Object.values(g).reduce((t, x) => t + Number(x.reward_weight), 0), share = w / A.meta.total_reward_weight * 100, lunaYear = Object.values(g).reduce((t, x) => t + Number(x.rewards_per_year_luna), 0) / 1e6;
const chip = (id) => P.text(P.d.querySelector(`[data-chip="${id}"]`));
check('TLA\'s share of staking rewards = sum of the four gauge weights ÷ the chain\'s total reward weight', chip('tla_share').includes(fnum(share, 1) + '%'), chip('tla_share'));
check('LUNA to pools per year = the four gauges\' rewards per year', chip('tla_luna_year').includes(fnum(lunaYear, 1) + 'M LUNA'), chip('tla_luna_year'));
check('staked in TLA and the active pool count from the snapshot', chip('tvl').includes('$' + fnum(S.totals.tla_tvl_usd, 0)) && chip('tvl').includes(S.totals.active_pools_count + ' pools'), chip('tvl'));
const best = A.pools.filter((p) => p.eris_apr_pct != null).sort((a, b) => b.eris_apr_pct - a.eris_apr_pct)[0];
check('best pool = the highest Eris APR in the file, shown as emissions + fees − take', chip('top_pool').includes(best.pool_name) && chip('top_pool').includes(fnum(best.eris_apr_pct, 0) + '% APR') && chip('top_pool').includes('− ' + fnum(best.yearly_take_rate_pct, 0) + ' take'), chip('top_pool'));
check('take rate and Eris cut are the file\'s, not typed', chip('take_rate').includes(fnum(A.pools[0].yearly_take_rate_pct, 1) + '% a year') && chip('eris_cut').includes(fnum(A.pools[0].eris_cut_pct, 0) + '%'));
check('total voting power = the lock contract\'s total (fixed + boost), in millions', chip('total_vp').includes(fnum(S.totals.system_voting_power.vp_human / 1e6, 1) + 'M'), chip('total_vp'));
check('pools off the reward list = pools with votes − pools on the list', chip('inactive').includes(`${S.totals.voted_pools_count - S.totals.active_pools_count} of ${S.totals.voted_pools_count}`), chip('inactive'));
check('the epoch chip names the epoch', chip('epoch').includes('#' + S.epoch.currentEpoch), chip('epoch'));
const wk = Object.values(g).reduce((t, x) => t + Number(x.rewards_per_epoch_luna), 0), lp = A.meta.luna_price_used_usd;
check('to pools this week = the gauges\' rewards per epoch, with its USD at the file\'s LUNA price', chip('tla_luna_epoch').includes(fnum(wk / 1e3, 0) + 'k LUNA') && chip('tla_luna_epoch').includes('$' + fnum(wk * lp, 0)), chip('tla_luna_epoch'));
if (RW && PX) { const byDenom = {}; for (const v of Object.values(PX.token_prices || {})) if (v && v.denom && v.final_price_usd) byDenom[v.denom] = v.final_price_usd; const per = String(RW.current_period); let usd = 0; for (const p of RW.pools) for (const [den, b] of Object.entries(p.by_denom)) { const amt = b.per_period[per]; const price = byDenom[den.split(':').slice(1).join(':')]; if (amt && price != null) usd += Number(amt) / 1e6 * price; }
  check('bribes this round = the runway\'s pots for the current period, priced from the price file, naming the round', chip('bribes_round').includes('$' + fnum(usd, 0)) && chip('bribes_round').includes('round ' + per), chip('bribes_round')); }

console.log('— C blank beats phantom —');
const Q = await page({ apr: null, snap: null, run: null, px: null });
check('with nothing readable every chip reads — and the page still shows all eight steps', Q.all('[data-chip]').every((e) => e.textContent.includes('—')) && Q.all('.step').length === 9 && Q.w.__errors.length === 0);
const R = await page({ apr: { meta: {}, pools: [] } });
check('a product with no gauges leaves those chips blank, not NaN', !/NaN|undefined|Infinity/.test(R.text(R.d.body)) && R.text(R.d.querySelector('[data-chip="tla_share"]')).includes('—'));

console.log('— D moving through it —');
const H = await page({ hash: '#lock' });
check('#lock opens on the locks step', H.text(H.$('pos')) === '6 / 8' && H.w.__tlaExplained.STEPS[5].id === 'lock', H.text(H.$('pos')));
H.click(H.$('next')); await new Promise((r) => setTimeout(r, 30)); check('Next moves to 7 / 8 and the hash follows', H.text(H.$('pos')) === '7 / 8' && H.w.location.hash === '#bribe', [H.text(H.$('pos')), H.w.location.hash]);
H.click(H.$('prev')); H.click(H.$('prev')); await new Promise((r) => setTimeout(r, 30)); check('Back twice lands on 5 / 8', H.text(H.$('pos')) === '5 / 8');
check('on the cover Back is disabled and the button says Start', (() => { const c = P.$('prev'); return c.disabled && P.text(P.$('next')).startsWith('Start'); })());
H.click(H.all('.prog i')[8]); await new Promise((r) => setTimeout(r, 30)); check('the progress bar jumps; on the last step Next says Back to start', H.text(H.$('pos')) === '8 / 8' && H.text(H.$('next')).includes('Back to start'));

console.log(`\n${FAIL ? '❌' : '✅'} gate-tla-explained: ${PASS} passed, ${FAIL} failed`); process.exit(FAIL ? 1 : 0);
