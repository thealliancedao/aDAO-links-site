#!/usr/bin/env node
// gate-astro-staking.mjs — astro-staking.html against a REAL read (YASTRO = tla-core yastro/current.json, HISTORY = yastro/history.json,
// PRICES = network-and-prices/current.json). Every expected figure is taken from those files, never typed.
// Usage: NODE_PATH=… YASTRO=<current.json> HISTORY=<history.json> PRICES=<current.json> node gate-astro-staking.mjs
import { JSDOM } from 'jsdom'; import fs from 'fs'; import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname); const { YASTRO, HISTORY, PRICES } = process.env; if (!YASTRO || !HISTORY || !PRICES) { console.error('YASTRO, HISTORY and PRICES required'); process.exit(1); }
const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8')); const DOC = J(YASTRO), HIST = J(HISTORY), PX = J(PRICES); const html = fs.readFileSync(path.join(here, 'astro-staking.html'), 'utf8');
let PASS = 0, FAIL = 0; const check = (n, ok, x) => { if (ok) { PASS++; console.log('  ✓ ' + n); } else { FAIL++; console.log('  ✗ ' + n + (x !== undefined ? '  ← ' + JSON.stringify(x).slice(0, 400) : '')); } };
const u6 = (x) => Number(BigInt(x)) / 1e6, short = (a) => (a.length > 16 ? a.slice(0, 9) + '…' + a.slice(-5) : a);
const fnum = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
async function page(o = {}) { const asked = []; const files = { 'yastro/current.json': o.doc === undefined ? DOC : o.doc, 'yastro/history.json': o.hist === undefined ? HIST : o.hist, 'network-and-prices/current.json': o.px === undefined ? PX : o.px };
  const fetchStub = async (u) => { const url = String(u).split('?')[0]; asked.push(url); const k = Object.keys(files).find((f) => url.endsWith('/tla-core/main/' + f)); const v = k ? files[k] : null; return v ? { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(v)) } : { ok: false, status: 404, json: async () => null }; };
  const dom = new JSDOM(html.replace(/<script[^>]*src=[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, ''), { url: 'https://theadao.com/astro-staking.html', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    w.SiteHeader = { mount(x) { w.__header = x; } }; w.SiteFooter = { mount(x) { w.__footer = x; } }; w.fetch = fetchStub; w.__errors = []; w.addEventListener('error', (e) => w.__errors.push(String(e.message))); } });
  const w = dom.window; for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 10));
  const d = w.document, text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
  return { w, d, text, asked, $: (id) => d.getElementById(id), all: (s) => [...d.querySelectorAll(s)], click: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
const price = PX.token_prices?.ASTRO?.final_price_usd, staked = u6(DOC.totals.total_staked);   // the price file's FINAL price, never one feed read directly

console.log('— A the page and its sources —');
const A = await page();
check('no page error; it reads the staking record, its history and the price file from tla-core, nothing else', A.w.__errors.length === 0 && A.asked.length === 3 && A.asked.every((u) => /raw\.githubusercontent\.com\/thealliancedao\/tla-core\/main\//.test(u)), [A.w.__errors, A.asked]);
check('header before the header script; footer carries the rev and the changelog key', /<div id="site-header"><\/div>\s*<script src="\/lib\/site-header\.js/.test(html) && A.w.__footer.rev === A.w.__astro.REV && A.w.__footer.page === 'astro-staking' && A.w.__header.page === 'astro-staking');
check('it says when the chain was read', A.text(A.$('as-lead')).includes(DOC.capturedAt.slice(0, 16).replace('T', ' ')));
console.log('— B totals, from the record —');
{ const t = A.text(A.$('as-tiles')), rw = DOC.rewards[0], perDay = Number(rw.rate) * 86400 / 1e6;
  check('staked ASTRO and its value at the price file\'s ASTRO price', t.includes('ASTRO') && t.includes('$' + fnum(staked * price, 0)), t);
  check('holders with a balance, accounts listed, top-10 share', t.includes(fnum(DOC.holders.with_balance)) && t.includes(fnum(DOC.holders.n) + ' accounts listed') && t.includes(fnum(DOC.holders.top10_pct, 1) + '%'));
  check('the unstake wait is the contract\'s own setting', t.includes(fnum(DOC.config.unbonding_period / 86400, 1) + '-day wait'));
  check('what it pays a day is the record\'s rate × 86,400 ÷ 10^6; the yearly rate is that × 365 ÷ the staked value', t.includes(fnum(perDay, 2) + ' USDC.inj') && t.includes(fnum(perDay * 365 / (staked * price) * 100, 1) + '% a year'), t);
}
{ const flagged = JSON.parse(JSON.stringify(PX)); flagged.token_prices.ASTRO.prices = { astroport: { price_usd: price * 3 } }; const F = await page({ px: flagged });
  check('a feed that disagrees with the final price changes nothing: the page uses the final price and names its source', F.text(F.$('as-tiles')).includes('$' + fnum(staked * price, 0)) && (!PX.token_prices.ASTRO.final_source || F.text(F.$('as-tiles')).includes(PX.token_prices.ASTRO.final_source))); }
console.log('— C every holder in the record, largest first —');
{ const rows = A.all('#as-rows details.row');
  check(`one row per holder in the record (${DOC.top.length}), in the record's order`, rows.length === DOC.top.length && rows.every((r, i) => A.text(r.querySelector('summary')).includes(short(DOC.top[i].a))), rows.length);
  check('balances fall down the list', DOC.top.every((h, i) => !i || BigInt(h.yastro) <= BigInt(DOC.top[i - 1].yastro)));
  const asked = DOC.top.findIndex((h) => h.pending_rewards !== undefined), notAsked = DOC.top.findIndex((h) => h.pending_rewards === undefined);
  check('a holder that was not asked says "not asked" — never "none" or zero', notAsked < 0 || /not asked/.test(A.text(rows[notAsked].querySelector('summary'))), notAsked);
  const unb = DOC.top.findIndex((h) => Array.isArray(h.unbondings) && h.unbondings.length);
  check('an unstake in progress shows its amount, and its release day in the detail', unb < 0 || (A.text(rows[unb].querySelector('summary')).includes('ASTRO') && A.text(rows[unb]).includes(new Date(DOC.top[unb].unbondings[0].release_at * 1000).toISOString().slice(0, 10))), unb);
  check('no account is named: only an address, or a contract with the chain\'s label', rows.every((r, i) => DOC.top[i].kind === 'contract' || !r.querySelector('.tag.con')));
  A.click(A.d.querySelector('[data-sort="unb"]')); const n = DOC.top.filter((h) => Array.isArray(h.unbondings) && h.unbondings.some((u) => BigInt(u.amount) > 0n)).length;
  check(`"Unstaking" lists only the holders unstaking (${n})`, A.all('#as-rows details.row').length === n || (n === 0 && /Nobody/.test(A.text(A.$('as-rows')))), A.all('#as-rows details.row').length);
}
console.log('— D honest when something is missing —');
{ const one = await page({ hist: { rows: HIST.rows.slice(0, 1) } }); check('one day of history: says when the record starts instead of drawing a line', /record starts on/.test(one.text(one.$('as-hist'))) && !one.d.querySelector('svg.hist'));
  const two = await page({ hist: { rows: [HIST.rows[0], ['2099-01-01', ...HIST.rows[0].slice(1)]] } }); check('two days: the line draws', !!two.d.querySelector('svg.hist path'));
  const noPx = await page({ px: null }); check('no price file: amounts stay, dollar values and the yearly rate show as missing — nothing invented', !/\$\d/.test(noPx.text(noPx.$('as-tiles')).replace(/USDC/g, '')) && /no ASTRO price/.test(noPx.text(noPx.$('as-tiles'))) && noPx.all('#as-rows details.row').length === DOC.top.length);
  const none = await page({ doc: null }); check('no record: a plain message, no rows, no stale numbers', /could not be read/.test(none.text(none.$('as-rows'))) && none.all('.tile').length === 0);
}
console.log(`\n${FAIL ? 'FAIL' : 'PASS'} ${PASS}/${PASS + FAIL}`); process.exit(FAIL ? 1 : 0);
