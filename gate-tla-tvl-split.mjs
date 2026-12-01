#!/usr/bin/env node
// gate-tla-tvl-split.mjs — tla-stats.html T8.18: the TVL history popup says WHY the TVL moved (epoch-history rollup 1.2.0).
// The real page in jsdom on committed products (TLA_CORE_DIR), with the per-epoch file given apart (EPOCH_HISTORY) so the
// checks run on the published file. Every expected figure is recounted from that file.
// Usage: TLA_CORE_DIR=<tla-core> EPOCH_HISTORY=<member-data/tla-snapshot/epoch-history.json> node gate-tla-tvl-split.mjs
import { JSDOM } from 'jsdom'; import fs from 'fs'; import path from 'path'; import { realHeader } from './gate-header.mjs';
const CORE = process.env.TLA_CORE_DIR, EHF = process.env.EPOCH_HISTORY; if (!CORE || !EHF) { console.error('TLA_CORE_DIR and EPOCH_HISTORY required'); process.exit(1); }
const here = path.dirname(new URL(import.meta.url).pathname); let PASS = 0, FAIL = 0; const check = (n, ok, x) => { if (ok) { PASS++; console.log('  ✓ ' + n); } else { FAIL++; console.log('  ✗ ' + n + (x !== undefined ? '  ← ' + JSON.stringify(x).slice(0, 500) : '')); } };
const EH = JSON.parse(fs.readFileSync(EHF, 'utf8')); const html = fs.readFileSync(path.join(here, 'tla-stats.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
async function page(ehDoc, o = {}) { let ehAsked = 0; const read = (rel) => { if (rel === 'member-data/tla-snapshot/epoch-history.json') return Buffer.from(JSON.stringify(ehDoc)); const p = path.join(CORE, rel); return fs.existsSync(p) ? fs.readFileSync(p) : null; }; const errs = [];
  const dom = new JSDOM(html, { url: 'https://theadao.com/tla-stats.html', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    w.SiteHeader = { mount() {}, subnav() { return { querySelectorAll: () => [] }; }, tlaTabs: realHeader().tlaTabs }; w.SiteFooter = { mount() {} }; w.AddressPicker = undefined;
    w.Chart = class { constructor(ctx, cfg) { this.data = cfg.data; this.options = cfg.options; w.__chart = this; } update() {} destroy() {} }; w.HTMLCanvasElement.prototype.getContext = () => ({ canvas: {}, createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, clearRect() {}, measureText: () => ({ width: 0 }) });
    w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); w.scrollTo = () => {}; w.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }; w.console.log = () => {}; w.console.warn = () => {}; w.console.error = () => {}; w.addEventListener('error', (e) => errs.push(String(e.message)));
    w.fetch = async (u) => { const clean = String(u).split('?')[0]; const m = /tla-core\/main\/(.+)$/.exec(clean); const nope = { ok: false, status: 404, json: async () => { throw new Error('404'); }, text: async () => '' }; if (m) { if (m[1] === 'member-data/tla-snapshot/epoch-history.json') { ehAsked++; if (o.delay) await new Promise((r) => setTimeout(r, o.delay)); if (o.failFirst && ehAsked <= o.failFirst) return nope; } const b = read(m[1]); if (b == null) return nope; const t = b.toString('utf8'); return { ok: true, status: 200, json: async () => JSON.parse(t), text: async () => t, arrayBuffer: async () => b }; } return nope; }; } });
  const w = dom.window; for (let i = 0; i < 600; i++) { await new Promise((r) => setTimeout(r, 50)); try { if (w.eval(o.early ? 'typeof store !== "undefined" && !!store.data' : 'typeof store !== "undefined" && store.data && Array.isArray(store.epochHistory) && store.epochHistory.length > 0')) break; } catch (e) { /* not yet */ } }
  return { w, d: w.document, errs, ev: (s) => w.eval(s), asked: () => ehAsked }; }
const usd = (v) => (v < 0 ? '−' : '+') + '$' + Math.abs(Math.round(v)).toLocaleString('en-US'); const pct = (p) => (p > 0 ? '+' : '') + p.toFixed(1) + '%';

console.log('— A the file: the parts add up —');
const E = EH.epochs; { const withS = E.filter((e) => e.tvl_split);
  check(`the published file is rollup ${EH.version} and carries a split for ${withS.length} of ${E.length} epochs (the first has none)`, /^1\.[2-9]/.test(EH.version) && withS.length === E.length - 1 && E[0].tvl_split === null && E[0].price_index === 100);
  check('in every epoch prices + deposits & withdrawals + newly priced + price lost + not split = the change of the TVL, and that change is the difference of the two TVL figures', withS.every((e) => { const s = e.tvl_split, prev = E.find((x) => x.epoch === s.vs_epoch); return Math.abs(s.prices_usd + s.flows_usd + s.newly_valued_usd + s.lost_value_usd + s.other_usd - s.change_usd) < 0.1 && Math.abs((e.tla_tvl_usd - prev.tla_tvl_usd) - s.change_usd) < 1; }));
  check('the price index is the price part chained week on week from 100', (() => { let i = 100; return E.every((e) => { if (!e.tvl_split) return true; const prev = E.find((x) => x.epoch === e.tvl_split.vs_epoch); i *= 1 + e.tvl_split.prices_usd / prev.tla_tvl_usd; return Math.abs(i - e.price_index) < 0.01; }); })()); }

console.log('— B the popup —');
const P = await page(EH); const T = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
{ check('the page boots on the committed products and reads the per-epoch file', P.ev('store.epochHistory.length') === E.length && P.errs.length === 0, P.errs.slice(0, 2));
  P.ev("showHistoryModal('tla-tvl')"); const cols = [...P.d.querySelectorAll('#history-modal thead th')].filter((t) => !t.classList.contains('hidden')).map(T);
  check('the TVL history has two more columns: From prices · From deposits & withdrawals', cols.join(' | ') === 'Epoch | Date | Value | Change | From prices | From deposits & withdrawals | LUNA Price', cols);
  const rows = [...P.d.querySelectorAll('#history-table-body tr[data-epoch]')]; const rowOf = (ep) => rows.find((r) => Number(r.dataset.epoch) === ep);
  const shown = E.filter((e) => e.tvl_split && rowOf(e.epoch));
  check(`each epoch's row gives the two parts as shares of the TVL the week before (${shown.length} rows), with the dollars on hover`, shown.length >= E.length - 2 && shown.every((e) => { const r = rowOf(e.epoch), a = r.querySelector('[data-hs="prices"] span'), b = r.querySelector('[data-hs="flows"] span'); return a && b && T(a) === pct(e.tvl_split.prices_pct) && T(b) === pct(e.tvl_split.flows_pct) && a.title.includes(usd(e.tvl_split.prices_usd)) && b.title.includes(usd(e.tvl_split.flows_usd)); }), shown.filter((e) => T(rowOf(e.epoch).querySelector('[data-hs="prices"] span')) !== pct(e.tvl_split.prices_pct)).map((e) => e.epoch));
  check('one epoch has no row twice', new Set(rows.map((r) => r.dataset.epoch)).size === rows.length, rows.map((r) => r.dataset.epoch));
  const nv = E.filter((e) => e.tvl_split && Math.abs(e.tvl_split.newly_valued_usd) >= 1);
  check(`a week when staked pools only GOT a price says so apart from deposits (${nv.map((e) => 'E' + e.epoch + ' ' + usd(e.tvl_split.newly_valued_usd)).join(', ')}) and names the pools`, nv.length > 0 && nv.every((e) => { const n = rowOf(e.epoch) && rowOf(e.epoch).querySelector('[data-hs="newly"]'); return n && T(n) === usd(e.tvl_split.newly_valued_usd) + ' newly priced' && e.tvl_split.newly_valued.every((x) => n.title.includes(x)) && /not a deposit/.test(n.title); }));
  const un = E.filter((e) => e.unvalued_staked && e.unvalued_staked.later_valued);
  check(`weeks when staked pools had no price are marked understated, with the estimate and the pools (E${un[0].epoch}–E${un[un.length - 1].epoch}, ${un.length} weeks) — and no other week is`, un.length > 0 && rows.every((r) => { const e = E.find((x) => x.epoch === Number(r.dataset.epoch)), m = r.querySelector('[data-hs="understated"]'), lv = e && e.unvalued_staked && e.unvalued_staked.later_valued; return lv ? m && T(m).includes('$' + lv.est_usd_at_first_price.toLocaleString('en-US')) && lv.names.every((x) => m.title.includes(x)) && /estimate/.test(m.title) : !m; }));
  const C = P.w.__chart, labels = C.data.labels, ds = C.data.datasets; const first = E[0];
  check('the chart has three lines on ONE dollar axis: TVL · prices only · TVL + pools that had no price (dashed)', ds.length === 3 && /Prices only/.test(ds[1].label) && /estimate/.test(ds[2].label) && Array.isArray(ds[2].borderDash) && Object.keys(C.options.scales).sort().join() === 'x,y' && C.options.plugins.legend.display === true, ds.map((x) => x.label));
  check(`"prices only" is E${first.epoch}'s TVL carried by the index — at each epoch TVL₀ × index ÷ 100`, labels.every((l, i) => { const e = E.find((x) => 'E' + x.epoch === l); return !e || Math.abs(ds[1].data[i] - first.tla_tvl_usd * e.price_index / 100) < 1; }), labels.slice(0, 3));
  check('the dashed line is drawn only over the understated weeks (and joined to the TVL at each end): TVL + the estimate', labels.every((l, i) => { const e = E.find((x) => 'E' + x.epoch === l), lv = e && e.unvalued_staked && e.unvalued_staked.later_valued; if (lv) return Math.abs(ds[2].data[i] - (ds[0].data[i] + lv.est_usd_at_first_price)) < 1; const near = [labels[i - 1], labels[i + 1]].some((x) => { const y = E.find((z) => 'E' + z.epoch === x); return y && y.unvalued_staked && y.unvalued_staked.later_valued; }); return near ? ds[2].data[i] === ds[0].data[i] : ds[2].data[i] == null; }));
  const note = T(P.d.getElementById('history-split-note')), last = E[E.length - 1];
  check(`the note says what the second line is, that prices are never averaged, and the figure: on prices alone ${((last.price_index / 100 - 1) * 100).toFixed(1)}% since E${first.epoch}`, /never averaged/.test(note) && note.includes(((last.price_index / 100 - 1) * 100).toFixed(1) + '%') && note.includes('E' + first.epoch) && /understated/.test(note) && /an estimate/.test(note) && !P.d.getElementById('history-split-note').classList.contains('hidden'), note.slice(0, 200));
  const tip = C.options.plugins.tooltip.callbacks.afterBody([{ dataIndex: labels.indexOf('E' + nv[nv.length - 1].epoch) }]); check('hovering a point gives the week\'s split in words', tip.length >= 2 && /prices/.test(tip[0]) && /deposits & withdrawals/.test(tip[0]) && /newly priced/.test(tip[1]), tip);
  P.ev("showHistoryModal('epoch-rewards')"); const c2 = [...P.d.querySelectorAll('#history-modal thead th')].filter((t) => !t.classList.contains('hidden')).map(T);
  check('every other popup keeps its five columns, one line, and no note', c2.length === 5 && P.w.__chart.data.datasets.length === 1 && P.d.getElementById('history-split-note').classList.contains('hidden') && P.w.__chart.options.plugins.legend.display === false, c2); }

console.log('— C an older file —');
{ const old = JSON.parse(JSON.stringify(EH)); for (const e of old.epochs) { delete e.tvl_split; delete e.price_index; delete e.unvalued_staked; } const O = await page(old); O.ev("showHistoryModal('tla-tvl')"); const cols = [...O.d.querySelectorAll('#history-modal thead th')].filter((t) => !t.classList.contains('hidden'));
  check('on a per-epoch file without the split the TVL popup is as it was: five columns, one line, no error', cols.length === 5 && O.w.__chart.data.datasets.length === 1 && O.errs.length === 0 && O.d.querySelectorAll('#history-table-body tr').length >= E.length - 1, [cols.length, O.errs.slice(0, 1)]); }

console.log('— E T8.19: the popup waits for the past epochs —');
{ const rowsOf = (X) => X.d.querySelectorAll('#history-table-body tr').length, lead = (X) => T(X.d.getElementById('history-foot-lead')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = await page(EH, { delay: 2500, early: true });   // the per-epoch file arrives 2.5 s after it is asked for; the popup is opened before that
  check('the page is up before the per-epoch file is in', L.ev('!Array.isArray(store.epochHistory) || store.epochHistory.length === 0') === true);
  L.ev("showHistoryModal('tla-tvl')"); await wait(4000);
  check(`opened early, the popup still shows every past epoch (${rowsOf(L)} rows) and the usual footnote`, rowsOf(L) >= E.length - 1 && lead(L) === 'More history will appear as epochs are tracked' && L.errs.length === 0, [rowsOf(L), lead(L), L.errs.slice(0, 1)]);
  const F = await page(EH, { failFirst: 1, early: true }); await wait(400);   // the first request for the file fails
  check('a failed first load leaves the page with no past epochs', F.ev('Array.isArray(store.epochHistory) && store.epochHistory.length === 0') === true && F.asked() === 1, F.asked());
  F.ev("showHistoryModal('tla-tvl')"); await wait(1200);
  check(`opening the popup asks for the file once more and shows the history (${rowsOf(F)} rows)`, F.asked() === 2 && rowsOf(F) >= E.length - 1 && lead(F) === 'More history will appear as epochs are tracked', [F.asked(), rowsOf(F), lead(F)]);
  { const V = await page(EH); V.ev('store.epochHistory = undefined; store.bandHistory = undefined; store._ehP = null; store._bandP = null; store._distP = null;');   // T8.20: a visit on which nothing else ever asked for the history
    const before = V.asked(); V.ev("showHistoryModal('tla-tvl')"); await wait(1200);
    check(`T8.20: on a visit where nothing else asked for the history, the popup asks for it itself (${rowsOf(V)} rows)`, V.asked() === before + 1 && rowsOf(V) >= E.length - 1 && lead(V) === 'More history will appear as epochs are tracked' && V.ev('typeof loadEpochHistory') === 'function', [V.asked() - before, rowsOf(V), lead(V)]); }
  const N = await page(EH, { failFirst: 99, early: true }); await wait(400); N.ev("showHistoryModal('tla-tvl')"); await wait(1200);
  check('when the file cannot be had, the popup says so — it does not pass one live row off as "more history will appear"', /^Some past epochs could not be loaded just now\./.test(lead(N)) && rowsOf(N) < E.length - 1 && N.errs.length === 0, [lead(N), rowsOf(N)]);
}

console.log(`\n=== GATE tla-tvl-split: ${PASS} passed, ${FAIL} failed ===`); process.exit(FAIL ? 1 : 0);
