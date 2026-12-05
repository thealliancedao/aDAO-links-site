/* lib/tla-player.js — 1.0.0 (2026-12-05)
   The TLA video player: one viewing window (the selected clip, fullscreen-able), a playlist beside it, and when a clip ends the next
   one is offered ("Up next … 5 s", play now / stay) so the series can be watched through without hunting for the next tile.
   Owner: "a view window where the selected video is played and you're able to make full screen, then after the video is over you
   can move to the next video easily. Also where will we have an epoch video?" — the epoch recap is the FIRST item of the playlist.

   Mount:   TlaPlayer.mount(document.getElementById('x'), { start: 'what', hash: false })   // hash: false on a page that owns the hash itself
   Playlist: tries tla-core/tla-clips/index.json (written weekly by the clips cron once it exists; see PLAN-tla-clips-weekly) and
   falls back to the built-in list (assets/video/tla/, today's cut). Nothing downloads until the first play.
   No dependencies; styles injected once. Keyboard: → next, ← previous, space play/pause, f fullscreen.
*/
(function () {
  'use strict';
  const VERSION = '1.0.0';
  const LOCAL = 'assets/video/tla/';
  const INDEX_URL = 'https://raw.githubusercontent.com/thealliancedao/tla-core/main/tla-clips/index.json';
  const FALLBACK = [
    { id: 'week', kind: 'recap', title: 'This week in TLA · epoch 214', sub: 'emissions, liquidity in and out, vote and APR movers, whales, bribes, governance', src: LOCAL + 'tla-week-214.mp4', poster: LOCAL + 'tla-week-214.jpg', secs: 163, asOf: '5 Dec 2026' },
    { id: 'what', n: 1, title: 'What TLA is — and what it is for', src: LOCAL + 'tla-1-what.mp4', poster: LOCAL + 'tla-1-what.jpg', secs: 98 },
    { id: 'yield', n: 2, title: 'Where the yield comes from', src: LOCAL + 'tla-2-yield.mp4', poster: LOCAL + 'tla-2-yield.jpg', secs: 73 },
    { id: 'amp', n: 3, title: 'Amplified vs non-amplified', src: LOCAL + 'tla-3-amp.mp4', poster: LOCAL + 'tla-3-amp.jpg', secs: 70 },
    { id: 'take', n: 4, title: 'The take rate', src: LOCAL + 'tla-4-take.mp4', poster: LOCAL + 'tla-4-take.jpg', secs: 66 },
    { id: 'risk', n: 5, title: 'The risks, plainly', src: LOCAL + 'tla-5-risk.mp4', poster: LOCAL + 'tla-5-risk.jpg', secs: 95 },
    { id: 'lock', n: 6, title: 'TLA locks', src: LOCAL + 'tla-6-lock.mp4', poster: LOCAL + 'tla-6-lock.jpg', secs: 75 },
    { id: 'bribe', n: 7, title: 'Bribes', src: LOCAL + 'tla-7-bribe.mp4', poster: LOCAL + 'tla-7-bribe.jpg', secs: 90 },
    { id: 'eco', n: 8, title: 'The projects around TLA', src: LOCAL + 'tla-8-eco.mp4', poster: LOCAL + 'tla-8-eco.jpg', secs: 73 },
  ];
  const CSS = `
  .tlp{display:grid;grid-template-columns:1fr;gap:14px;color:#EAEAEA;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif}
  @media(min-width:900px){.tlp{grid-template-columns:minmax(0,420px) minmax(0,1fr);align-items:start}}
  .tlp-stage{position:relative;background:#000;border:1px solid #262626;border-radius:16px;overflow:hidden;aspect-ratio:9/16;max-height:78vh;width:100%;margin:0 auto}
  @media(min-width:900px){.tlp-stage{max-height:none}}
  .tlp-stage video{width:100%;height:100%;display:block;object-fit:contain;background:#000}
  .tlp-poster{position:absolute;inset:0;border:0;cursor:pointer;background:#000 center/cover no-repeat;display:grid;place-items:center;color:#fff;font:inherit}
  .tlp-poster span{display:inline-flex;align-items:center;gap:8px;background:rgba(13,13,13,.8);border:1px solid rgba(255,255,255,.3);border-radius:9999px;padding:10px 18px;font-weight:800;font-size:15px}
  .tlp-poster span b{color:#22d3ee}
  .tlp-next{position:absolute;left:12px;right:12px;bottom:64px;background:rgba(13,13,13,.92);border:1px solid #22d3ee55;border-radius:14px;padding:12px 14px;display:none;gap:10px;align-items:center;justify-content:space-between;font-size:14px}
  .tlp-next.on{display:flex}
  .tlp-next b{color:#fff;display:block}.tlp-next small{color:#9ca3af}
  .tlp-next button{font:inherit;font-weight:800;border-radius:9999px;padding:8px 14px;border:1px solid #262626;background:#141414;color:#fff;cursor:pointer}
  .tlp-next button.go{background:#22d3ee;color:#0D0D0D;border-color:#22d3ee}
  .tlp-side{min-width:0}
  .tlp-now{display:flex;justify-content:space-between;gap:10px;align-items:baseline;margin:0 0 8px}
  .tlp-now h3{margin:0;font-size:18px;font-weight:800;color:#fff}.tlp-now .k{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:#22d3ee;font-weight:700}
  .tlp-tools{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
  .tlp-tools button{font:inherit;font-size:13px;font-weight:700;border-radius:9999px;padding:7px 12px;border:1px solid #262626;background:#141414;color:#e5e7eb;cursor:pointer}
  .tlp-tools button:hover{border-color:#22d3ee}
  .tlp-list{display:grid;gap:6px;margin:0;padding:0;list-style:none}
  .tlp-item{display:grid;grid-template-columns:54px 1fr auto;gap:12px;align-items:center;background:#141414;border:1px solid #262626;border-radius:12px;padding:8px 10px;cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%}
  .tlp-item:hover{border-color:#3a3a3a}.tlp-item.on{border-color:#22d3ee;background:rgba(34,211,238,.06)}
  .tlp-item .th{width:54px;height:72px;border-radius:8px;background:#000 center/cover no-repeat;border:1px solid #262626;position:relative}
  .tlp-item .th i{position:absolute;left:4px;top:4px;font-size:10px;font-weight:800;color:#22d3ee;background:rgba(13,13,13,.85);border-radius:999px;padding:1px 6px;font-style:normal}
  .tlp-item .t{font-size:14px;font-weight:700;color:#fff;line-height:1.25}.tlp-item .s{font-size:12px;color:#9ca3af;margin-top:2px;line-height:1.3}
  .tlp-item .d{font-size:12px;color:#6b7280;font-variant-numeric:tabular-nums;white-space:nowrap}
  .tlp-item.recap{border-color:#fbbf2455}.tlp-item.recap .th i{color:#fbbf24}.tlp-item.recap.on{border-color:#fbbf24;background:rgba(251,191,36,.06)}
  .tlp-sep{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:#6b7280;font-weight:700;margin:8px 0 2px}
  .tlp-foot{font-size:11.5px;color:#6b7280;margin-top:10px;line-height:1.4}`;
  let cssDone = false;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = (s) => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '';

  function mount(root, opts) {
    opts = opts || {};
    if (!cssDone) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); cssDone = true; }
    const state = { list: FALLBACK.slice(), i: 0, auto: true, timer: null, played: false };
    root.innerHTML = `<div class="tlp"><div class="tlp-stage" tabindex="0" aria-label="TLA video player"><video playsinline preload="none" controls></video><button type="button" class="tlp-poster"><span><b>▶</b> Play</span></button>
        <div class="tlp-next"><div><small>Up next · <span class="c"></span> s</small><b class="t"></b></div><div style="display:flex;gap:6px"><button type="button" class="stay">Stay</button><button type="button" class="go">Play now ›</button></div></div></div>
      <div class="tlp-side"><div class="tlp-now"><div><div class="k">Now playing</div><h3></h3></div></div>
        <div class="tlp-tools"><button type="button" data-act="prev">‹ Previous</button><button type="button" data-act="next">Next ›</button><button type="button" data-act="full">⛶ Fullscreen</button><button type="button" data-act="auto">Auto-play next: on</button></div>
        <ol class="tlp-list"></ol><div class="tlp-foot"></div></div></div>`;
    const stage = root.querySelector('.tlp-stage'), video = root.querySelector('video'), poster = root.querySelector('.tlp-poster'), nxt = root.querySelector('.tlp-next'), list = root.querySelector('.tlp-list'), nowH = root.querySelector('.tlp-now h3'), foot = root.querySelector('.tlp-foot');
    const cur = () => state.list[state.i];
    const drawList = () => {
      list.innerHTML = state.list.map((c, i) => `${i === 1 && state.list[0].kind === 'recap' ? '<div class="tlp-sep">TLA in eight steps</div>' : ''}${i === 0 && c.kind === 'recap' ? '<div class="tlp-sep">This week</div>' : ''}<li><button type="button" class="tlp-item ${c.kind === 'recap' ? 'recap' : ''} ${i === state.i ? 'on' : ''}" data-i="${i}"><span class="th" style="background-image:url('${esc(c.poster)}')"><i>${c.kind === 'recap' ? 'NEW' : c.n}</i></span><span><div class="t">${esc(c.title)}</div>${c.sub ? `<div class="s">${esc(c.sub)}</div>` : ''}</span><span class="d">${mmss(c.secs)}</span></button></li>`).join('');
      nowH.textContent = cur().title;
      const asOf = cur().asOf || state.asOf; foot.textContent = `${state.list.length} clips · ${mmss(state.list.reduce((t, c) => t + (c.secs || 0), 0))} in all` + (asOf ? ` · the figures in the clips are as of ${asOf}` : '') + ' · nothing downloads until you press play · fullscreen from the ⛶ button or the player\'s own control.';
    };
    const load = (i, play) => { state.i = Math.max(0, Math.min(state.list.length - 1, i)); const c = cur(); clearTimeout(state.timer); nxt.classList.remove('on');
      if (play || video.getAttribute('src')) video.src = c.src; else video.removeAttribute('src'); video.poster = c.poster || ''; poster.style.backgroundImage = `url('${c.poster}')`; poster.style.display = play ? 'none' : ''; drawList();
      if (opts.hash !== false) { try { history.replaceState(null, '', '#' + (c.kind === 'recap' ? 'week' : c.id)); } catch (e) { } }
      if (play) { state.played = true; const p = video.play(); if (p && p.catch) p.catch(() => { poster.style.display = ''; }); } };
    const offerNext = () => { if (state.i >= state.list.length - 1) return; const n = state.list[state.i + 1]; nxt.querySelector('.t').textContent = n.title; let c = 5; nxt.querySelector('.c').textContent = c; nxt.classList.add('on');
      if (!state.auto) { nxt.querySelector('small').textContent = 'Up next'; return; }
      clearTimeout(state.timer); const tick = () => { c--; nxt.querySelector('.c').textContent = c; if (c <= 0) load(state.i + 1, true); else state.timer = setTimeout(tick, 1000); }; state.timer = setTimeout(tick, 1000); };
    const full = () => { const el = stage; const v = video; try { if (document.fullscreenElement) return document.exitFullscreen(); if (el.requestFullscreen) return el.requestFullscreen(); if (v.webkitEnterFullscreen) return v.webkitEnterFullscreen(); } catch (e) { } };
    poster.addEventListener('click', () => load(state.i, true));
    video.addEventListener('ended', offerNext);
    video.addEventListener('play', () => { poster.style.display = 'none'; nxt.classList.remove('on'); clearTimeout(state.timer); });
    nxt.querySelector('.go').addEventListener('click', () => load(state.i + 1, true));
    nxt.querySelector('.stay').addEventListener('click', () => { clearTimeout(state.timer); nxt.classList.remove('on'); });
    list.addEventListener('click', (ev) => { const b = ev.target.closest('.tlp-item'); if (b) load(Number(b.dataset.i), true); });
    root.querySelector('.tlp-tools').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.act;
      if (a === 'prev') load(state.i - 1, state.played); if (a === 'next') load(state.i + 1, state.played); if (a === 'full') full();
      if (a === 'auto') { state.auto = !state.auto; b.textContent = 'Auto-play next: ' + (state.auto ? 'on' : 'off'); } });
    stage.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'ArrowRight') load(state.i + 1, true); else if (ev.key === 'ArrowLeft') load(state.i - 1, true); else if (ev.key === ' ') { ev.preventDefault(); video.paused ? video.play() : video.pause(); } else if (ev.key === 'f') full(); });
    // the weekly index, when it exists: replaces the list (recap first), keeps the same ids
    const start = () => { const want = (opts.start || (location.hash || '').replace('#', '')).trim(); const i = state.list.findIndex((c) => c.id === want || (want === 'week' && c.kind === 'recap')); load(i >= 0 ? i : 0, false); };
    start();
    if (opts.index !== false) fetch(INDEX_URL + '?t=' + Math.floor(Date.now() / 3.6e6)).then((r) => r.ok ? r.json() : null).then((idx) => { if (!idx || !Array.isArray(idx.clips) || !idx.clips.length) return; const keep = cur().id; state.list = idx.clips; state.asOf = idx.as_of_label || null; const i = state.list.findIndex((c) => c.id === keep); if (!state.played) load(i >= 0 ? i : 0, false); else drawList(); }).catch(() => { });
    return { load, next: () => load(state.i + 1, true), list: () => state.list.slice(), VERSION };
  }
  window.TlaPlayer = { mount, VERSION, FALLBACK };
})();
