/* =============================================================================
 * lib/site-header.js — ONE header for every page (2026-08-21, SPEC-unified-header §3)
 * 2026-08-26: "New here?" is two pulsing pills next to the globe — aDAO (blue, new-here.html) · TLA (orange, new-here-tla.html).
 * -----------------------------------------------------------------------------
 * Renders the index.html header (logo · Home · NFT Explorer · TLA Stats ·
 * aDAO Lore · DAO · Terra globe) in the TLA Stats theme (deep #0a0b0f base,
 * cyan accent, Outfit) on any page — including pages that load no Tailwind
 * (transparency-hub). All styles are namespaced `sh-*` and injected once, so a
 * host page's CSS cannot fight it and it cannot fight the host.
 *
 * Mobile: ONE pattern everywhere — the lib renders the fixed bottom tab bar
 * (the index.html design) on every page and retires any page-level
 * .mobile-bottom-nav. No top icon row. The help bubble is lifted above the bar.
 *
 * Under the tab row sits a centered ADDRESS ROW: a label ("Viewing") and the
 * `#sh-picker` slot where lib/address-picker.js mounts the global picker. It
 * is the one place on every page to choose whose data you're looking at. The
 * row is hidden until a picker mounts into it (pages without one lose nothing).
 *
 * TICKER (uniform-chrome, 2026-08-21): every page gets the same CoinGecko price
 * marquee under the address row (the one index.html had). The widget script is
 * loaded once. LOAD-SPEED LAW (owner 2026-08-22): the marquee renders ONLY on the
 * pages in TICKER_PAGES (Home, TLA Stats) unless a page passes `ticker:true`;
 * `ticker:false` always wins. Pages don't change — the lib decides.
 *
 * SUB-NAV: pages with in-page tabs render them via SiteHeader.subnav(items) so
 * they sit in the same spot, same style (the TLA Stats tab look), on every page.
 *
 * USAGE:
 *   <div id="site-header"></div>
 *   <script src="/lib/site-header.js"></script>
 *   <script>SiteHeader.mount({ page: 'transparency-hub' });</script>
 * Options: page (data-page of the active tab; sub-pages map via PAGE_GROUP),
 *          mobileTabs (default true), container (default '#site-header').
 * ============================================================================= */
(function (root, doc) {
  'use strict';

  var TICKER_PAGES = ['index', 'tla-stats'];   // marquee renders here only (load speed)
  // lib 1.4.0 (2026-08-22): site-wide width law + Outfit + bigger brand marks (see CSS)
  // lib 1.17.0 (2026-12-19, owner, 18 Dec: "take the opportunity to see how we can update and help users with where we are at today"): THE
  //   WIND-DOWN NOTICE — under the TLA tab bar, on every page that shows it, one line from the chain's own record (tla-core
  //   contract-watch/tla-status.json → wind_down): the day incentives were switched off, the day the vote locks were opened, and a link
  //   to tla-wind-down.html. No record, or neither has happened → no line. The dates are read, not typed. windNotice(doc) is the pure part.
  // lib 1.16.0 (2026-12-13, owner: "maybe this should be a page in TLA stats, another tab maybe Take Rate"): Take Rate is the ninth tab
  //   (tla-take-rate.html — what the take rate collected and where it is). It sits last; the eight before it keep their order.
  // lib 1.15.0 (2026-11-27, owner, on the bar of seven: "I don't see the tab in the tab bar, can we add it here please"): Whales is the
  //   eighth tab (tla-whales.html — who holds each pool's liquidity). It sits last; the seven before it keep their order.
  // lib 1.14.0 (2026-11-25, owner): THE TLA TAB BAR is one list, here — Overview · Member Portfolio · Slippage Simulator · Vote Simulator ·
  //   LP Grades · Contract Watch · PD Watch — and every TLA page shows the same bar from it (SiteHeader.tlaTabs('<its tab>')). Before, each
  //   page carried its own copy and the copies had drifted apart. Pools is off the bar (its section still opens at tla-stats.html#pools);
  //   Docs is off the bar (the docs hub is in every page's footer and on Tools); the tab row closes up when seven tabs meet a narrow tile.
  // lib 1.13.1 (2026-09-27): vote-market (the Vote Market planner) lights the TLA tab.
  // lib 1.13.0 (2026-09-25, owner): (a) the ally theme also sets --t-accent/--t-accent2, so the address picker, the Help bubble and every lib keyed
  //   on --t-accent wear the ally's colour (Lion DAO yellow); (b) no yellow frame/shadow round the sub-tab bar (a quiet border); (c) the Home tabs
  //   and the logo go straight to the selected ally's home (cached with its paint), and index.html opened on such a device leaves before painting.
  // lib 1.12.0 (2026-09-21): TENANT HOMES — an ally's home page is its own folder (liondao/index.html; tenants.json `home`, default /<slug>/, the default
  //   tenant's is /). The logo links to the selected ally's home; on a home page (mount({ page:'index', home:'<slug>' }) — index.html counts as the
  //   default ally's) choosing another ally in the dropdown goes to THAT ally's home, and a home page opened while a different ally is selected
  //   sends you to the selected ally's home. Nothing else changes for the default tenant.
  // lib 1.11.5 (2026-09-19): status/display toggles legible on tenant pages (brighter labels, lit switches and sliders).
  // lib 1.11.4 (2026-09-19, fourth look): dark tenant pages take the tenant's surfaces/borders (no translucent tiles), the pixel style paints yellow rules/frames/chips/buttons.
  // lib 1.11.3 (2026-09-19): the light page actually shows — the theme's page colour now outranks this lib's own html,body #0a0b0f!important.
  // lib 1.11.2 (2026-09-19): page-level text rule no longer reaches into tiles (leaderboard addresses vanished); theme.style "pixel" (8-bit look).
  // lib 1.11.1 (2026-09-19): light-page themes (yellow/white page, black + gray tiles) — see applyTenantTheme.
  // lib 1.11.0 (2026-09-19, E3): THE TENANT THEME — for a non-default tenant, tenants.json's theme (accent · accent2 · bg · font)
  //   is injected as CSS variables + overrides on every page (the site morphs with the ally: accent where the site uses cyan, the
  //   background, the display font); the default tenant (aDAO) gets no injection, so its rendering is byte-identical. The page's
  //   <html> carries data-tenant=<slug> from the header on, so page CSS can key on it too.
  // lib 1.10.0 (2026-09-19, owner: Lion DAO): THE TENANT DROPDOWN under the logo — aDAO · Lion DAO from tla-core/docs/curated/tenants.json
  //   (lib/collection-context.js, loaded by this lib if the page did not), remembered per device (ally:prefs.tenant), /<slug> sets it; the
  //   logo swaps to the tenant's mark. Renders aDAO first, always; the dropdown appears when the registry answers.
  // lib 1.9.0 (2026-09-11): the app is real — inside the installed app the phone bar's Home returns to app.html; install.html groups under Home.
  // lib 1.8.1 (2026-09-11): one-time phone notice (mobile in development; desktop preferred).
  // lib 1.8.0 (2026-09-10): wallet chip = registered name or …last4; New-here pills off phones → dismissible Home card + ⚙ sheet links.
  // lib 1.7.1 (2026-09-10): horizontal overflow locked on phones.
  // lib 1.7.0 (2026-09-10): phone header compacted (ticker/globe/VIEWING row hidden, small mark), Change opens the full-screen finder, 16px inputs (no iOS zoom).
  // lib 1.6.1 (2026-09-10): wallet bar rendered only on phone viewports (desktop stray fixed).
  // lib 1.6.0 (2026-09-10): device prefs (badge DAO · NFT/TLA default views · marketplace collection), phone wallet bar (change/clear), settings sheet, proposal badge (Badging API + tab bar dot).
  // lib 1.5.0 (2026-09-10, owner: "app look and feel"): the phone bar is Home · NFT · TLA · DAO · Help (Lore moves
  // off the bar — it stays in the desktop nav and one tap from Home); the help bubble hides on phones since Help is
  // a tab; and the APP LAYER — each page declares a web-app manifest (per-tab manifests so the home-screen label reads
  // the page: Home / NFT / TLA / DAO / Help; every other page installs as "Ally"), Apple/Android head tags, the
  // network-first service worker (/sw.js — no data caching, by doctrine), and standalone-mode polish (safe areas, no
  // rubber-band overscroll behind the bar). Install = the browser's "Add to Home Screen"; the address the visitor picks
  // is already kept in localStorage by lib/address-picker.js, so an installed app reopens on their wallet.
  var MOBILE_TABS = [
    { href: 'index.html',              page: 'index',              short: 'Home', icon: 'fa-house',      app: 'home' },
    { href: 'nft-explorer-index.html', page: 'nft-explorer-index', short: 'NFT',  icon: 'fa-images',     app: 'nft'  },
    { href: 'tla-stats.html',          page: 'tla-stats',          short: 'TLA',  icon: 'fa-chart-line', app: 'tla'  },
    { href: 'dao.html',                page: 'dao',                short: 'DAO',  icon: 'fa-landmark',   app: 'dao'  },
    { href: 'help.html',               page: 'help',               short: 'Help', icon: 'fa-circle-question', app: 'help' },
  ];
  var TABS = [
    { href: 'index.html',              page: 'index',              label: 'Home',         short: 'Home', icon: 'fa-house' },
    { href: 'nft-explorer-index.html', page: 'nft-explorer-index', label: 'NFT Explorer', short: 'NFTs', icon: 'fa-images' },
    { href: 'tla-stats.html',          page: 'tla-stats',          label: 'TLA Stats',    short: 'TLA',  icon: 'fa-chart-line' },
    { href: 'adao-lore.html',          page: 'adao-lore',          label: 'aDAO Lore',    short: 'Lore', icon: 'fa-globe' },
    { href: 'dao.html',                page: 'dao',                label: 'DAO',          short: 'DAO',  icon: 'fa-landmark' },
  ];
  // Sub-pages light the tab of the section they belong to.
  var PAGE_GROUP = {
    'new-here': 'index', 'new-here-tla': 'index', 'supporters': 'index', 'member-portfolio': 'tla-stats', 'slippage': 'tla-stats', 'tla-docs': 'tla-stats', 'contract-watch': 'tla-stats', 'optimizer-watch': 'tla-stats', 'tla-take-rate': 'tla-stats', 'tla-whales': 'tla-stats', 'tla-wind-down': 'tla-stats',
    'tla-catalog': 'tla-stats', 'tla-chain-queries': 'tla-stats', 'vote-market': 'tla-stats',
    'dao_treasury': 'dao', 'dao_tla_deposits': 'dao', 'dao_governance_tool': 'dao',
    'transparency-hub': 'index', 'help': 'index', 'tools': 'index', 'tutorials': 'index',
    'links': 'index', 'alliances': 'index', 'release-history': 'index', 'rarity-explained': 'nft-explorer-index',
    'address-catalog': 'index',   // 1.3.0 trust product page
    'verify': 'index',            // 2026-08-24 verify.html — contracts, code, audits, data
  };

  // THE TLA TAB BAR (1.14.0) — the one list. `page` marks a tab that is a section of tla-stats.html: on that page it is a button
  // (the page switches the section itself), on every other page it is a link to it.
  var TLA_TABS = [
    { id: 'overview',  label: 'Overview',           icon: 'fa-chart-pie',              href: 'tla-stats.html#overview', page: 'tla-stats' },
    { id: 'portfolio', label: 'Member Portfolio',   icon: 'fa-user-astronaut',         href: 'member-portfolio.html' },
    { id: 'slippage',  label: 'Slippage Simulator', icon: 'fa-arrows-turn-to-dots',    href: 'slippage.html' },
    { id: 'votesim',   label: 'Vote Simulator',     icon: 'fa-check-to-slot',          href: 'vote-market.html' },
    { id: 'grades',    label: 'LP Grades',          icon: 'fa-graduation-cap',         href: 'tla-stats.html#grades',   page: 'tla-stats' },
    { id: 'watch',     label: 'Contract Watch',     icon: 'fa-binoculars',             href: 'contract-watch.html' },
    { id: 'pdwatch',   label: 'PD Watch',           icon: 'fa-magnifying-glass-chart', href: 'tla-stats.html#pdwatch',  page: 'tla-stats' },
    { id: 'whales',    label: 'Whales',             icon: 'fa-fish-fins',              href: 'tla-whales.html' },   // 1.15.0
    { id: 'takerate',  label: 'Take Rate',          icon: 'fa-scale-unbalanced',       href: 'tla-take-rate.html' },   // 1.16.0
  ];
  /** The TLA tab bar for a page: tlaTabs('watch') on Contract Watch, tlaTabs('overview', { inPage: 'tla-stats' }) on TLA Stats itself
   *  (its own sections become buttons). Returns fresh items for subnav(). */
  function tlaTabs(active, opts) {
    opts = opts || {};
    var items = TLA_TABS.map(function (t) {
      var it = { id: t.id, label: t.label, icon: t.icon };
      if (!(opts.inPage && t.page === opts.inPage)) it.href = t.href;
      if (t.id === active) it.active = true;
      return it;
    });
    items.tla = true;   // 1.17.0: the bar that carries the wind-down notice
    return items;
  }

  // THE WIND-DOWN NOTICE (1.17.0). windNotice(statusDoc) → { text, href, link } or null — pure, from tla-status.json's own fields.
  var WIND_URL = 'https://raw.githubusercontent.com/thealliancedao/tla-core/main/contract-watch/tla-status.json';
  var WIND_PAGE = 'tla-wind-down.html';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function utcDay(iso, withYear) { var d = new Date(iso); if (isNaN(d)) return null; return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + (withYear ? ' ' + d.getUTCFullYear() : ''); }
  function windNotice(st) {
    var w = st && st.wind_down; if (!w) return null;
    var inc = w.incentives_off && utcDay(w.incentives_off.at, true);
    var locksOpen = !!(st.vote_locks && st.vote_locks.decommissioned === true);
    var lock = locksOpen && w.locks_opened && utcDay(w.locks_opened.at, !inc);
    if (!inc && !lock) return null;
    var text = inc && lock ? 'TLA incentives were switched off on ' + inc + ' and the vote locks were opened on ' + lock + '.'
      : inc ? 'TLA incentives were switched off on ' + inc + '.' : 'The TLA vote locks were opened on ' + lock + '.';
    return { text: text + ' The figures on these pages show a wind-down.', href: WIND_PAGE, link: 'What this means for what you hold' };
  }
  function windMount(host) {
    if (!root.fetch) return;
    var here = (root.location && root.location.pathname || '').split('/').pop().replace(/\.html$/, '');
    try {
      root.fetch(WIND_URL + '?t=' + Math.floor(Date.now() / 3e5), { cache: 'no-cache' }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (st) {
        var n = windNotice(st); if (!n || !host.isConnected) return;
        var el = host.querySelector('.sh-wind') || doc.createElement('div'); el.className = 'sh-wind'; el.id = 'sh-wind'; el.setAttribute('role', 'note');
        el.innerHTML = '<i class="fas fa-circle-info" aria-hidden="true"></i><span>' + esc(n.text) + '</span>' + (here === WIND_PAGE.replace(/\.html$/, '') ? '' : '<a href="' + esc(n.href) + '">' + esc(n.link) + ' <span aria-hidden="true">\u2192</span></a>');
        host.appendChild(el);
      }).catch(function () {});
    } catch (e) {}
  }

  var CSS = [
    '#site-header,#site-subnav{font-size:16px;line-height:1.4}',
    '#site-header{font-family:Outfit,system-ui,sans-serif;position:relative;z-index:40}',
    // 1.4.0 (owner 2026-08-22): ticker rides ABOVE the bar and scrolls away; the bar (logo · tabs ·
    // globe · picker) is sticky. Bar content is capped to the same width law as page content.
    '.sh-sticky{position:sticky;top:0;z-index:40;background:rgba(10,11,15,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(255,255,255,.06)}',
    '.sh-ticker{border-bottom:1px solid rgba(255,255,255,.06);background:rgba(10,11,15,.85)}',
    '.sh-wrap{max-width:1400px;margin:0 auto;padding:.85em 1em;display:flex;align-items:center;justify-content:space-between;gap:.75em}',
    '@media(min-width:1600px){.sh-wrap,.sh-pickrow{max-width:1550px}}',
    '@media(min-width:1920px){.sh-wrap,.sh-pickrow{max-width:1750px}}',
    '@media(min-width:2200px){.sh-wrap,.sh-pickrow{max-width:2000px}}',
    '@media(min-width:1024px){.sh-wrap{padding:1em 2em}}',
    '.sh-logo{flex:0 0 auto;display:flex;align-items:center}',
    '.sh-brand{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:.2em}',
    '.sh-tenant{display:none;font:600 .72em/1 Outfit,Inter,sans-serif;color:#9ca3af;background:#0f1117;border:1px solid rgba(148,163,184,.35);border-radius:.45em;padding:.25em 1.5em .25em .5em;appearance:none;-webkit-appearance:none;cursor:pointer;max-width:9em;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27%3E%3Cpath d=%27M0 0l5 6 5-6z%27 fill=%27%239ca3af%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right .5em center}',
    '.sh-tenant.sh-on{display:block}.sh-tenant:focus{outline:none;border-color:var(--t-accent,#22d3ee)}',
    // 1.4.0 (owner 2026-08-22): bigger brand marks — fill the title bar instead of sitting in it
    '.sh-logo img{height:3.6em;width:auto;display:block}',
    '@media(min-width:768px){.sh-logo img{height:4.5em}}',
    // 1.4.0 SITE-WIDE LAYOUT LAW (lib-first): Home and NFT Explorer rendered narrower (Tailwind
    // max-w-7xl = 1280px) and in Inter, while TLA Stats and DAO override .max-w-7xl to
    // 1400/1550/1750px and use Outfit. The lib now carries both rules, so every page that
    // mounts the header matches; page-level copies of these rules become redundant, not wrong.
    '.max-w-7xl{max-width:1400px!important}',
    '@media(min-width:1600px){.max-w-7xl{max-width:1550px!important}}',
    '@media(min-width:1920px){.max-w-7xl{max-width:1750px!important}}',
    '@media(min-width:2200px){.max-w-7xl{max-width:2000px!important}}',
    'body{font-family:Outfit,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}',
    '.sh-nav{display:none;flex:1;justify-content:center;align-items:center;gap:.5em}',
    '@media(min-width:768px){.sh-nav{display:flex}}',
    '.sh-tab{min-width:140px;height:3.25em;display:inline-flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;color:#fff;font-weight:700;font-size:1em;padding:0 1em;border-radius:.5em;background:rgba(31,41,55,.5);border:1px solid #374151;box-shadow:0 10px 15px -3px rgba(0,0,0,.3);transition:transform .15s,background .15s;white-space:nowrap}',
    '.sh-tab:hover{background:rgba(55,65,81,.8);transform:scale(1.05)}',
    '.sh-tab.active{background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 15%,transparent);color:var(--t-accent,#67e8f9);border-color:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 60%,transparent)}',
    '.sh-tab.active:hover{background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 20%,transparent)}',
    '.sh-tab:focus-visible{outline:2px solid var(--t-accent,#67e8f9);outline-offset:2px}',
    '.sh-right{flex:0 0 auto;display:flex;align-items:center;gap:.75em}',
    '.sh-newhere{font-size:.72em;font-weight:700;letter-spacing:.04em;color:#fbbf24;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.4);border-radius:9999px;padding:.35em .8em;text-decoration:none;white-space:nowrap}',
    '.sh-newhere:hover{background:rgba(251,191,36,.22)}',
    '.sh-nh-wrap{display:inline-flex;gap:.35em;align-items:center}.sh-nh-k{opacity:.75;font-weight:600;margin-right:.25em}',
    '.sh-nh-adao{color:#7dd3fc;background:rgba(56,189,248,.12);border-color:rgba(56,189,248,.5);animation:shNhPulseBlue 2.2s ease-in-out infinite}',
    '.sh-nh-adao:hover{background:rgba(56,189,248,.24)}',
    '.sh-nh-tla{color:#fdba74;background:rgba(251,146,60,.12);border-color:rgba(251,146,60,.55);animation:shNhPulseOrange 2.2s ease-in-out infinite;animation-delay:1.1s}',
    '.sh-nh-tla:hover{background:rgba(251,146,60,.24)}',
    '.sh-nh-here,.sh-nh-here:hover{animation:none;background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.35);color:#f3f4f6}',
    '@keyframes shNhPulseBlue{0%,100%{box-shadow:0 0 0 0 rgba(56,189,248,.55)}50%{box-shadow:0 0 0 .45em rgba(56,189,248,0)}}',
    '@keyframes shNhPulseOrange{0%,100%{box-shadow:0 0 0 0 rgba(251,146,60,.6)}50%{box-shadow:0 0 0 .45em rgba(251,146,60,0)}}',
    '@media(prefers-reduced-motion:reduce){.sh-nh-adao,.sh-nh-tla{animation:none}}',
    '@media(max-width:767px){.sh-nh-k{display:none}.sh-nh-wrap{gap:.25em}}',
    '@media(max-width:767px){.sh-newhere{font-size:.66em;padding:.3em .6em}}',
    '.sh-pickrow{display:none;justify-content:center;align-items:center;gap:.75em;padding:.15em 1em .8em;flex-wrap:wrap;max-width:1400px;margin:0 auto}',
    '.sh-pickrow.has{display:flex}',
    '.sh-pickrow .sh-plabel{font-size:.72em;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--t-accent,#67e8f9);display:inline-flex;align-items:center;gap:.4em;white-space:nowrap}',
    '.sh-pickrow .sh-plabel i{font-size:.7em;opacity:.8}',
    '.sh-pickrow .sh-phint{font-size:.7em;color:#64748b;white-space:nowrap}',
    // 2026-08-23 owner spec: the slot must fit the FULL address (name + terra1…) so
    // members learn the first/last characters. #sh-picker sized to content before,
    // so the pill never grew past its 22em minimum and the address truncated.
    '.sh-pickrow #sh-picker{flex:0 1 auto;width:min(42em,100%)}',
    '.sh-pickrow .ap{width:100%}',
    '.sh-pickrow .ap-pill{width:100%;min-width:0;max-width:none;height:2.7em}',
    '@media(max-width:767px){.sh-pickrow{padding:.1em .75em .7em}.sh-pickrow .sh-phint{display:none}.sh-pickrow #sh-picker{width:100%}}',
    '.sh-globe img{height:3.6em;width:auto;display:block}',
    '@media(min-width:768px){.sh-globe img{height:4.5em}}',
    '.sh-bottom{display:none}',
    '@media(max-width:767px){.sh-bottom{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;bottom:0;left:0;right:0;z-index:50;background:rgba(10,11,15,.92);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-top:1px solid color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 20%,transparent);padding:.4em .25em calc(.4em + env(safe-area-inset-bottom)) .25em;gap:.15em;font-size:16px}',
    '.sh-btab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15em;padding:.4em .2em;color:#9ca3af;text-decoration:none;font-size:.65em;font-weight:600;line-height:1;border-radius:.5em;min-height:48px}',
    '.sh-btab i{font-size:1.7em;color:#6b7280}',
    '.sh-btab.active{color:var(--t-accent,#22d3ee);background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 8%,transparent)}.sh-btab.active i{color:var(--t-accent,#22d3ee)}',
    '.mobile-bottom-nav{display:none!important}',
    '@media(max-width:767px){#help-bubble{display:none!important}}',   // 1.5.0: Help is a phone tab
    // 1.7.0 PHONE HEADER (owner 2026-09-10: "looks like desktop"): one compact row — small mark · New-here pills · gear
    // lives in the wallet bar; the ticker, the globe and the "VIEWING" search row are hidden (the wallet chip + full-screen
    // finder replace the row). Inputs are 16px on phones so iOS never zooms the page on focus.
    // 1.7.1: an app never pans sideways — lock horizontal overflow on phones, every page (a single overflowing row was
    // letting iOS scroll the whole page left/right)
    '@media(max-width:767px){html,body{overflow-x:hidden!important;max-width:100vw}body>*{max-width:100vw}}',
    '@media(max-width:767px){.sh-ticker{display:none!important}.sh-globe{display:none!important}.sh-pickrow{display:none!important}',
    '.sh-wrap{padding:.45em .75em}.sh-logo img{height:2.4em!important}.sh-nh-wrap{display:none!important}',   // 1.8.0: the pills confused on phones — replaced by the New-here card (Home, first visits) + the ⚙ sheet row
    '.sh-nhcard{display:none}@media(max-width:767px){.sh-nhcard{display:flex;align-items:center;gap:.6em;margin:.35em .75em .5em;padding:.6em .8em;border-radius:.8em;background:linear-gradient(90deg,color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 10%,transparent),rgba(249,115,22,.10));border:1px solid rgba(255,255,255,.1);font-size:13px;color:#e5e7eb}}',
    '.sh-nhcard b{flex:1}.sh-nhcard a{padding:.35em .7em;border-radius:9999px;font-weight:700;text-decoration:none;font-size:12px}.sh-nhcard a.a{background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 18%,transparent);color:var(--t-accent,#67e8f9)}.sh-nhcard a.t{background:rgba(249,115,22,.18);color:#fdba74}.sh-nhcard button{background:none;border:0;color:#6b7280;font-size:16px;padding:0 .2em}',
    '.sh-sheet-links{display:flex;gap:.5em;flex-wrap:wrap}.sh-sheet-links a{flex:1;text-align:center;padding:.55em .6em;border-radius:.6em;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:#e5e7eb;text-decoration:none;font-size:13px}',
    '.ap-in,.ap-ov .ap-in,#sh-picker input{font-size:16px!important}}',
    '.sh-walletbar{display:none}',
    '@media(max-width:767px){.sh-walletbar{display:flex;align-items:center;justify-content:center;gap:.4em;flex-wrap:nowrap;padding:.3em .6em .45em;font-size:13px}.sh-wchip{flex:1;justify-content:center}}',
    '.sh-wchip{display:inline-flex;align-items:center;gap:.4em;padding:.35em .7em;border-radius:9999px;background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 8%,transparent);border:1px solid color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 25%,transparent);color:#a5f3fc;font-family:ui-monospace,monospace;max-width:60vw;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.sh-wbtn{display:inline-flex;align-items:center;gap:.3em;padding:.35em .6em;border-radius:9999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);color:#d1d5db;font:inherit;font-size:12px;cursor:pointer}.sh-wbtn[hidden]{display:none}',
    '.sh-wgear{padding:.35em .55em}',
    '.sh-badge{position:absolute;top:2px;right:calc(50% - 1.6em);min-width:1.4em;height:1.4em;padding:0 .3em;border-radius:9999px;background:#ef4444;color:#fff;font-size:.6em;font-weight:800;line-height:1.4em;text-align:center;box-shadow:0 0 0 2px #0a0b0f}.sh-badge[hidden]{display:none}.sh-btab{position:relative}',
    '.sh-sheet{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}',
    '.sh-sheet-card{width:100%;max-width:520px;background:#0f1117;border:1px solid color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 25%,transparent);border-radius:1.2em 1.2em 0 0;padding:1em 1em calc(1em + env(safe-area-inset-bottom));color:#e5e7eb;font-size:14px;display:flex;flex-direction:column;gap:.8em}',
    '.sh-sheet-head{display:flex;align-items:center;gap:.6em}.sh-sheet-head b{font-size:16px}.sh-sheet-sub{color:#6b7280;font-size:11px;flex:1}',
    '.sh-sheet-card label{display:flex;flex-direction:column;gap:.3em;font-size:12px;color:#9ca3af}.sh-sheet-card select{font:inherit;font-size:14px;color:#fff;background:#151923;border:1px solid rgba(255,255,255,.12);border-radius:.6em;padding:.5em .7em}',
    '.sh-sheet-note{font-size:11px;color:#6b7280;line-height:1.4}',
    '@media(display-mode:standalone){html{overscroll-behavior-y:none}body{-webkit-tap-highlight-color:transparent}.sh-sticky{padding-top:env(safe-area-inset-top)}}',
    'body{padding-bottom:calc(76px + env(safe-area-inset-bottom))!important}',
    '#help-bubble{bottom:calc(78px + env(safe-area-inset-bottom))!important}',
    '.sh-subnav.empty{display:none}}',
    '.sh-ticker{border-top:0;padding:.35em 0;min-height:44px;--gecko-widget-height:36px}',
    '.sh-ticker gecko-coin-price-marquee-widget::part(card){padding:.25em .5em!important}',
    '@media(max-width:767px){.sh-ticker{min-height:36px;--gecko-widget-height:30px}}',
    'html,body{background-color:#0a0b0f!important}',
    // 1.4.0: the animated mesh behind TLA Stats / DAO / Home is now lib-rendered on every page
    // that mounts the header (pages that already ship a .bg-mesh div keep theirs; the lib adds
    // one only when none exists), so NFT Explorer and Lore share the same backdrop.
    '.bg-mesh{position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse 80% 50% at 20% 40%,rgba(6,182,212,.12),transparent),radial-gradient(ellipse 60% 40% at 80% 60%,rgba(168,85,247,.08),transparent),radial-gradient(ellipse 50% 30% at 50% 80%,rgba(16,185,129,.06),transparent);animation:shMeshMove 25s ease-in-out infinite}',
    '@keyframes shMeshMove{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-2%,1%) scale(1.03)}}',
    '.sh-subnav{max-width:80em;margin:1.25em auto 0;padding:0 1em}',
    '.sh-subnav.attached{max-width:none;margin:0;padding:0}',
    '.sh-subnav.attached .sh-subwrap{background:transparent;border:0;border-bottom:1px solid rgba(255,255,255,.07);border-radius:0;padding:.2em .4em .45em;margin:0 0 .9em;backdrop-filter:none}',
    '.sh-tilewrap{background:rgba(15,17,23,.8);border:1px solid rgba(255,255,255,.08);border-radius:1em;padding:.75em;backdrop-filter:blur(10px)}',
    '.sh-tilewrap>.sh-subnav.attached .sh-subwrap{margin-bottom:.75em}',
    '.sh-subwrap{background:rgba(15,17,23,.8);border:1px solid rgba(255,255,255,.08);border-radius:1em;padding:.35em .6em;display:flex;align-items:center;gap:.25em;overflow-x:auto;scrollbar-width:none;backdrop-filter:blur(10px)}',
    '.sh-subwrap::-webkit-scrollbar{display:none}',
    '.sh-wind{display:flex;flex-wrap:wrap;align-items:baseline;gap:.3em .7em;margin:.6em 0 0;padding:.6em .9em;border:1px solid rgba(251,191,36,.35);background:rgba(251,191,36,.08);border-radius:.75em;color:#fde68a;font-family:Outfit,system-ui,sans-serif;font-size:1em;line-height:1.4}',
    '.sh-wind i{color:#fbbf24}.sh-wind span{flex:1 1 18em}.sh-wind a{color:#67e8f9;font-weight:600;text-decoration:none;white-space:nowrap}.sh-wind a:hover{text-decoration:underline}',
    '.sh-subnav.attached .sh-wind{margin:-.3em 0 .9em}',
    '.sh-subtab{display:inline-flex;align-items:center;gap:.5em;padding:.7em 1.1em;font-size:1em;font-weight:600;color:#94a3b8;text-decoration:none;border:0;background:transparent;cursor:pointer;font-family:inherit;white-space:nowrap;border-bottom:2px solid transparent;border-radius:.6em;transition:color .15s,background .15s}',
    '.sh-subtab i{font-size:.95em;opacity:.85}',
    '.sh-subtab:hover{color:#e2e8f0;background:rgba(255,255,255,.04)}',
    '.sh-subtab.active{color:var(--t-accent,#67e8f9);background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 12%,transparent);border-bottom-color:transparent;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 35%,transparent)}',
    '.sh-subtab .sh-badge{font-size:.55em;font-weight:700;letter-spacing:.06em;padding:.1em .4em;border-radius:999px;background:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 15%,transparent);color:var(--t-accent,#67e8f9)}',
    '.sh-subright{margin-left:auto;display:flex;align-items:center;gap:.8em;padding:.4em .4em .4em 1em;color:#94a3b8;font-size:.8em;font-family:"JetBrains Mono",ui-monospace,Menlo,monospace;white-space:nowrap}',
    '.sh-subright .text-xs{font-size:.72em!important;color:#64748b!important;text-transform:uppercase;letter-spacing:.06em;line-height:1.1}',
    '.sh-subright .text-lg,.sh-subright .text-sm,.sh-subright .text-base{font-size:1em!important;line-height:1.2}',
    '.sh-subright .text-center{text-align:left;display:flex;flex-direction:column;align-items:flex-start}',
    '.sh-subtab.sh-disabled{color:#4b5563;cursor:not-allowed}.sh-subtab.sh-disabled .sh-badge{background:rgba(148,163,184,.15);color:#94a3b8}',
    '@media(max-width:767px){.sh-subnav{margin-top:.75em;padding:0 .75em}.sh-subtab{padding:.6em .8em;font-size:.85em}.sh-subright{display:none}}',
    // 1.14.0: a bar of seven tabs or more (the TLA bar) sits closer so every tab shows on a desktop screen, and on a desktop the row wraps
    // before it would hide one (it used to scroll sideways with no scrollbar — the last tab simply was not there). Phones keep the sideways row.
    '.sh-subnav.sh-many .sh-subtab{padding:.62em .68em;font-size:.94em;gap:.4em}',
    '@media(min-width:768px){.sh-subnav.sh-many .sh-subwrap{flex-wrap:wrap;overflow-x:visible;row-gap:.15em}}',
    '@media(max-width:767px){.sh-subnav.sh-many .sh-subtab{padding:.6em .8em;font-size:.85em}}',
    '@media(prefers-reduced-motion:reduce){.sh-tab{transition:none}.sh-tab:hover{transform:none}}',
  ].join('\n');

  var TICKER_COINS = 'terra-luna-2,eris-amplified-luna,eris-arbitrage-luna,backbone-labs-staked-luna,lion-dao,capapult,solid-2,astroport-fi,eureka-bridged-wbtc-terra,cosmos,ethereum';
  function tickerHtml() {
    return '<div class="sh-ticker" id="sh-ticker"><gecko-coin-price-marquee-widget locale="en" dark-mode="true" outlined="true" coin-ids="' + TICKER_COINS + '" initial-currency="usd"></gecko-coin-price-marquee-widget></div>';
  }
  function ensureTickerScript() {
    if (doc.querySelector('script[src*="gecko-coin-price-marquee-widget"]')) return;
    var sc = doc.createElement('script'); sc.src = 'https://widgets.coingecko.com/gecko-coin-price-marquee-widget.js'; sc.async = true; doc.head.appendChild(sc);
  }
  // In-page tabs, one look everywhere. items: [{id, label, icon, href?, badge?, active?}]
  // right: optional HTML for the right slot (e.g. epoch countdown). onSelect(id) for
  // button-style tabs (no href). Returns the nav element.
  // attach: a selector for the page's FIRST content tile. The tab row is placed as
  // that tile's first child (so the tabs belong to the tile, not to the chrome).
  // wrap:true first wraps the target in a card (for pages whose first thing is a
  // bare grid of small tiles). Deferred until DOMContentLoaded if the target is
  // not in the DOM yet; falls back to the standalone tile if it never appears.
  function subnav(items, opts) {
    opts = opts || {};
    if (opts.attach) {
      var target = doc.querySelector(opts.attach);
      if (!target && doc.readyState === 'loading') {
        var pending = doc.createElement('div'); pending.id = 'site-subnav'; pending.className = 'sh-subnav'; pending.style.display = 'none';
        var hh = doc.getElementById('site-header'); if (hh && hh.parentNode) hh.parentNode.insertBefore(pending, hh.nextSibling);
        doc.addEventListener('DOMContentLoaded', function () { var t = doc.querySelector(opts.attach); if (t) { pending.remove(); subnav(items, opts); } else { pending.style.display = ''; subnav(items, Object.assign({}, opts, { attach: null })); } });
        return pending;
      }
      if (target) {
        var parentTile = target;
        if (opts.wrap) { var wrap = doc.createElement('div'); wrap.className = 'sh-tilewrap'; target.parentNode.insertBefore(wrap, target); wrap.appendChild(target); parentTile = wrap; }
        var row = doc.getElementById('site-subnav') || doc.createElement('div'); row.id = 'site-subnav'; row.className = 'sh-subnav attached';
        parentTile.insertBefore(row, parentTile.firstChild);
        return fill(row, items, opts);
      }
    }
    var host = doc.querySelector(opts.container || '#site-subnav');
    if (!host) { host = doc.createElement('div'); host.id = 'site-subnav'; var h = doc.getElementById('site-header'); if (h && h.parentNode) h.parentNode.insertBefore(host, h.nextSibling); else doc.body.insertBefore(host, doc.body.firstChild); }
    host.className = 'sh-subnav';
    return fill(host, items, opts);
  }
  function fill(host, items, opts) {
    host.classList.toggle('empty', !items.length);
    host.classList.toggle('sh-many', items.length >= 7);   // 1.14.0
    host.innerHTML = '<div class="sh-subwrap">' + items.map(function (t) {
      var inner = (t.icon ? '<i class="fas ' + esc(t.icon) + '"></i>' : '') + '<span>' + esc(t.label) + '</span>' + (t.badge ? '<span class="sh-badge">' + esc(t.badge) + '</span>' : '');
      if (t.disabled) return '<span class="sh-subtab sh-disabled" data-tab="' + esc(t.id) + '" title="' + esc(t.tip || 'Coming soon') + '">' + inner + '</span>';   // 2026-08-24: greyed, unclickable
      return t.href ? '<a class="sh-subtab' + (t.active ? ' active' : '') + '" data-tab="' + esc(t.id) + '" href="' + esc(t.href) + '">' + inner + '</a>'
                    : '<button type="button" class="sh-subtab' + (t.active ? ' active' : '') + '" data-tab="' + esc(t.id) + '">' + inner + '</button>';
    }).join('') + (opts.right ? '<div class="sh-subright" id="sh-subright">' + opts.right + '</div>' : '') + '</div>';
    host.addEventListener('click', function (ev) { var b = ev.target.closest('button.sh-subtab'); if (!b) return; host.querySelectorAll('.sh-subtab').forEach(function (x) { x.classList.toggle('active', x === b); }); if (opts.onSelect) opts.onSelect(b.getAttribute('data-tab')); });
    // 1.14.0: where the row scrolls sideways (phones), the lit tab is brought into view — on load, and whenever a page lights another tab
    var wrapEl = host.querySelector('.sh-subwrap');
    var reveal = function () { try { var a = wrapEl.querySelector('.sh-subtab.active'); if (!a || wrapEl.scrollWidth <= wrapEl.clientWidth + 1) return; var d = a.getBoundingClientRect().left - wrapEl.getBoundingClientRect().left - 16; if (Math.abs(d) > 1) wrapEl.scrollLeft = Math.max(0, wrapEl.scrollLeft + d); } catch (e) {} };
    if (items.tla) windMount(host);   // 1.17.0
    if (wrapEl) {
      if (root.requestAnimationFrame) root.requestAnimationFrame(reveal); else reveal();
      doc.addEventListener('DOMContentLoaded', reveal); root.addEventListener('load', reveal);
      try { if (root.MutationObserver) new root.MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].target !== wrapEl && /\bactive\b/.test(ms[i].target.className || '') ) { reveal(); break; } }).observe(wrapEl, { attributes: true, attributeFilter: ['class'], subtree: true }); } catch (e) {}
    }
    return host;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function ensureAssets() {
    if (!doc.querySelector('.bg-mesh') && doc.body) { var mesh = doc.createElement('div'); mesh.className = 'bg-mesh'; mesh.setAttribute('aria-hidden', 'true'); doc.body.insertBefore(mesh, doc.body.firstChild); }   // 1.4.0
    if (!doc.getElementById('sh-css')) {
      var st = doc.createElement('style'); st.id = 'sh-css'; st.textContent = CSS; doc.head.appendChild(st);
    }
    if (!doc.querySelector('link[href*="fonts.googleapis.com/css2?family=Outfit"]')) {
      var l = doc.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap'; doc.head.appendChild(l);
    }
    if (!doc.querySelector('link[href*="font-awesome"]')) {
      var fa = doc.createElement('link'); fa.rel = 'stylesheet';
      fa.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'; doc.head.appendChild(fa);
    }
  }

  function activePage(opts) {
    var p = opts.page;
    if (!p) { p = (root.location && root.location.pathname || '').split('/').pop().replace(/\.html$/, '') || 'index'; }
    if (p === 'install') return 'index';   // 1.9.0
    return PAGE_GROUP[p] || p;
  }

  function render(opts) {
    var active = activePage(opts);
    var tabs = TABS.map(function (t) {
      return '<a href="' + t.href + '" data-page="' + t.page + '" class="sh-tab' + (t.page === active ? ' active' : '') + '"' + (t.page === active ? ' aria-current="page"' : '') + '>' + esc(t.label) + '</a>';
    }).join('');
    var mtabs = '<nav class="sh-bottom" aria-label="Main navigation">' + MOBILE_TABS.map(function (t) {
      var rawPage = (opts.page || (root.location && root.location.pathname || '').split('/').pop().replace(/\.html$/, '') || 'index');
      var on = t.page === (rawPage === 'help' ? 'help' : active);   // Help is a phone tab even though it groups under Home on desktop
      return '<a href="' + tabHref(t) + '" data-page="' + t.page + '" class="sh-btab' + (on ? ' active' : '') + '"' + (on ? ' aria-current="page"' : '') + '><i class="fas ' + t.icon + '"></i><span>' + esc(t.short) + '</span>' + (t.page === 'index' ? '<b class="sh-badge" hidden></b>' : '') + '</a>';
    }).join('') + '</nav>';
    return (wantTicker(opts) ? tickerHtml() : '') +
      '<div class="sh-sticky">' +
      '<div class="sh-wrap">' +
      '<div class="sh-brand"><a class="sh-logo" href="index.html" aria-label="Alliance DAO home"><img src="/assets/images/Alliance%20DAO%20Logo.png" alt="Alliance DAO"></a>' +
      '<select class="sh-tenant" aria-label="Ally" title="Which ally this site is showing"></select></div>' +
      '<nav class="sh-nav" aria-label="Main navigation">' + tabs + '</nav>' +
      '<div class="sh-right">' + newHereHtml(opts.page) + '<span class="sh-globe"><img src="/assets/planets/Terra.PNG" alt=""></span></div>' +
      '</div>' +
      '<div class="sh-pickrow" id="sh-pickrow"><span class="sh-plabel"><i class="fas fa-user-magnifying-glass"></i>Viewing</span><div id="sh-picker"></div></div>' +
      '</div>' + mtabs;
  }
  // "New here?" — two pills next to the globe (2026-08-26): aDAO (blue) and TLA (orange), both pulsing
  // to draw the eye; the pill for the page you are on is solid. Same slot on every page.
  function newHereHtml(page) {
    var onA = page === 'new-here', onT = page === 'new-here-tla';
    return '<span class="sh-nh-wrap">' +
      '<a href="new-here.html" class="sh-newhere sh-nh-adao' + (onA ? ' sh-nh-here' : '') + '" title="New here? \u2014 aDAO: the NFT, the backing, the DAO. Ten minutes."><span class="sh-nh-k">New here?</span> aDAO</a>' +
      '<a href="new-here-tla.html" class="sh-newhere sh-nh-tla' + (onT ? ' sh-nh-here' : '') + '" title="New here? \u2014 TLA: you have LUNA. Four routes, your amount, live numbers."><span class="sh-nh-k">New here?</span> TLA</a>' +
      '</span>';
  }
  function wantTicker(opts) {
    if (opts.ticker === false) return false;
    if (opts.ticker === true) return true;
    // the page's OWN id, not its PAGE_GROUP parent: sub-pages of Home/TLA (transparency-hub,
    // member-portfolio, address-catalog…) must NOT inherit the marquee.
    return TICKER_PAGES.indexOf(opts.page || activePage(opts)) !== -1;
  }

  // ---- 1.6.0 DEVICE PREFS · WALLET BAR · SETTINGS · BADGE (owner 2026-09-10) ----------------------
  // Everything here is per DEVICE (localStorage 'ally:prefs'): which DAO the badge counts, which view NFT Explorer /
  // TLA Stats / the marketplace open on, plus the wallet controls the picker lacked on a phone (change · clear). The
  // home-screen badge uses the Badging API: it can only be set while the app is open, so it means "new proposals since
  // you last looked", filtered by the default DAO. Background badges need Web Push — a later feature.
  var PREFS_KEY = 'ally:prefs';
  var PREF_DEFAULTS = { dao: 'all', nftView: 'explorer', tlaTab: 'overview', collection: 'alliance_dao', seenProps: [] };
  var DAO_CHOICES = [['all', 'All DAOs'], ['aDAO', 'aDAO'], ['Lion DAO', 'Lion DAO'], ['Pixellions', 'Pixel Lions'], ['Phoenix Directive', 'Phoenix Directive'], ['ampCAPA', 'ampCAPA']];
  function prefsGet() { try { var o = JSON.parse(root.localStorage.getItem(PREFS_KEY) || '{}'); return Object.assign({}, PREF_DEFAULTS, o); } catch (e) { return Object.assign({}, PREF_DEFAULTS); } }
  function prefsSet(patch) { var cur = prefsGet(); Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; }); try { root.localStorage.setItem(PREFS_KEY, JSON.stringify(cur)); } catch (e) {} try { root.dispatchEvent(new CustomEvent('ally:prefs', { detail: cur })); } catch (e) {} return cur; }
  function inApp() { try { return (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches) || prefsGet().mode === 'app'; } catch (e) { return false; } }
  function tabHref(t) {
    var p = prefsGet();
    if (t.page === 'index' && inApp()) return 'app.html#feed';   // 1.9.0: inside the installed app, Home is the app
    if (t.page === 'nft-explorer-index' && p.nftView === 'analytics') return t.href + '?view=analytics';
    if (t.page === 'tla-stats' && p.tlaTab && p.tlaTab !== 'overview') return t.href + '#' + p.tlaTab;
    return t.href;
  }
  var reported = [];   // [{dao,id}] open proposals the current page told us about
  function daoKey(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }   // 'Pixellions' (Home) == 'Pixel Lions' (DAO page)
  function propKey(x) { return daoKey(x.dao) + '|' + x.id; }
  function unseenCount() { var p = prefsGet(); var seen = {}; (p.seenProps || []).forEach(function (k) { seen[k] = 1; });
    return reported.filter(function (x) { return (p.dao === 'all' || daoKey(x.dao) === daoKey(p.dao)) && !seen[propKey(x)]; }).length; }
  function paintBadge() {
    var n = unseenCount(); var b = doc.querySelector('.sh-bottom .sh-badge'); if (b) { b.textContent = n > 9 ? '9+' : String(n); b.hidden = n === 0; }
    try { if (navigator.setAppBadge) { if (n > 0) navigator.setAppBadge(n); else if (navigator.clearAppBadge) navigator.clearAppBadge(); } } catch (e) {}
    return n;
  }
  function reportProps(list) { reported = (list || []).filter(function (x) { return x && x.dao && x.id != null; }).map(function (x) { return { dao: String(x.dao), id: String(x.id) }; }); return paintBadge(); }
  function markSeen(list) { var p = prefsGet(); var seen = p.seenProps || []; (list || reported).forEach(function (x) { var k = propKey(x); if (seen.indexOf(k) < 0) seen.push(k); }); if (seen.length > 400) seen = seen.slice(-400); prefsSet({ seenProps: seen }); return paintBadge(); }
  function shortAddr(a) { return a ? '…' + a.slice(-4) : ''; }   // 1.8.0 (owner): the name if registered, else …last4
  function walletLabel(w, name) { if (!w) return 'No wallet selected'; if (name) return name; try { var g = root.AddressPicker && root.AddressPicker.get && root.AddressPicker.get(); if (g && g.wallet === w && g.name) return g.name; } catch (e) {} return shortAddr(w); }
  function walletBarHtml() {
    var w = null, name = null; try { w = root.localStorage.getItem('tla:selected_wallet'); } catch (e) {}
    return '<div class="sh-walletbar">' +
      '<span class="sh-wchip"><i class="fas fa-wallet"></i><span class="sh-wtext">' + esc(walletLabel(w, name)) + '</span></span>' +
      '<button type="button" class="sh-wbtn" data-act="change"><i class="fas fa-pen"></i> Change</button>' +
      '<button type="button" class="sh-wbtn" data-act="clear"' + (w ? '' : ' hidden') + '><i class="fas fa-xmark"></i> Clear</button>' +
      '<button type="button" class="sh-wbtn sh-wgear" data-act="settings" aria-label="App settings"><i class="fas fa-gear"></i></button>' +
      '</div>';
  }
  function settingsHtml() {
    var p = prefsGet();
    var opt = function (list, cur) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); };
    return '<div class="sh-sheet" role="dialog" aria-label="App settings"><div class="sh-sheet-card">' +
      '<div class="sh-sheet-head"><b>App settings</b><span class="sh-sheet-sub">saved on this device</span><button type="button" class="sh-wbtn" data-act="close"><i class="fas fa-xmark"></i></button></div>' +
      '<label>Badge counts new proposals in<select data-pref="dao">' + opt(DAO_CHOICES, p.dao) + '</select></label>' +
      '<label>NFT Explorer opens on<select data-pref="nftView">' + opt([['explorer', 'Explorer'], ['analytics', 'Analytics']], p.nftView) + '</select></label>' +
      '<label>TLA Stats opens on<select data-pref="tlaTab">' + opt([['overview', 'Overview'], ['pools', 'Pools'], ['grades', 'LP Grades'], ['tla', 'TLA Stats']], p.tlaTab) + '</select></label>' +
      '<label>Marketplace collection<select data-pref="collection">' + opt([['alliance_dao', 'aDAO'], ['pixelions', 'pixeLions'], ['tla_locks', 'TLA Locks']], p.collection) + '</select></label>' +
      '<div class="sh-sheet-links"><a href="new-here.html"><i class="fas fa-seedling" style="color:var(--t-accent,#67e8f9)"></i> New to aDAO?</a><a href="new-here-tla.html"><i class="fas fa-seedling" style="color:#fdba74"></i> New to TLA?</a></div>' +
      '<div class="sh-sheet-note">Badge: the icon shows proposals posted since you last opened the app — it updates when the app is open (browser rule; live push is a later feature).</div>' +
      '</div></div>';
  }
  function isPhone() { try { return root.matchMedia && root.matchMedia('(max-width: 767px)').matches; } catch (e) { return false; } }
  function mountWalletBar(el) {
    var row = el; var old = row.querySelector('.sh-walletbar'); if (old) old.remove();   // in the header itself, not the picker row (which hides without a picker)
    // 1.6.1: the bar is a PHONE element — never rendered on desktop (a live page showed it unstyled top-left; rendering
    // by viewport, not by CSS, makes that impossible). Re-evaluated on resize/orientation change.
    if (!isPhone()) { if (!el.__shResize) { el.__shResize = true; root.addEventListener('resize', function () { if (isPhone() !== !!el.querySelector('.sh-walletbar')) mountWalletBar(el); }); } return; }
    row.insertAdjacentHTML('beforeend', walletBarHtml());
    var bar = row.querySelector('.sh-walletbar'); bar.style.display = 'flex';
    if (!el.__shResize) { el.__shResize = true; root.addEventListener('resize', function () { if (isPhone() !== !!el.querySelector('.sh-walletbar')) mountWalletBar(el); }); }
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-act]'); if (!b) return; var act = b.getAttribute('data-act');
      if (act === 'clear') { try { root.AddressPicker && root.AddressPicker.clear(); } catch (e) {} try { root.localStorage.removeItem('tla:selected_wallet'); } catch (e) {} mountWalletBar(el); }
      else if (act === 'change') { if (root.AddressPicker && root.AddressPicker.openPanel) { root.AddressPicker.openPanel(); } else { var inp = doc.querySelector('#sh-picker input'); if (inp) inp.focus(); } }   // 1.7.0: the full-screen finder, not the inline dropdown
      else if (act === 'settings') { openSettings(el); }
    });
    root.addEventListener('tla:wallet', function (ev) { var c = bar.querySelector('.sh-wtext'), w = null, nm = ev && ev.detail && ev.detail.name; try { w = root.localStorage.getItem('tla:selected_wallet'); } catch (e) {} if (c) c.textContent = walletLabel(w, nm); var cl = bar.querySelector('[data-act="clear"]'); if (cl) cl.hidden = !w; });
  }
  function openSettings(el) {
    doc.querySelectorAll('.sh-sheet').forEach(function (s) { s.remove(); });
    doc.body.insertAdjacentHTML('beforeend', settingsHtml());
    var sheet = doc.body.lastElementChild;
    sheet.addEventListener('click', function (ev) { if (ev.target === sheet || ev.target.closest('[data-act="close"]')) sheet.remove(); });
    sheet.addEventListener('change', function (ev) { var s = ev.target.closest('select[data-pref]'); if (!s) return; var patch = {}; patch[s.getAttribute('data-pref')] = s.value; prefsSet(patch);
      doc.querySelectorAll('.sh-bottom .sh-btab').forEach(function (a) { var t = MOBILE_TABS.filter(function (x) { return x.page === a.getAttribute('data-page'); })[0]; if (t) a.setAttribute('href', tabHref(t)); });
      paintBadge(); });
  }
  root.AllyApp = { prefs: prefsGet, setPrefs: prefsSet, reportProps: reportProps, markSeen: markSeen, unseenCount: unseenCount, paintBadge: paintBadge, openSettings: function () { openSettings(doc.querySelector('#site-header') || doc.body); }, tabHref: tabHref, DAO_CHOICES: DAO_CHOICES };

  // ---- 1.5.0 APP LAYER --------------------------------------------------------
  function appKeyFor(opts) {
    var raw = opts.page || (root.location && root.location.pathname || '').split('/').pop().replace(/\.html$/, '') || 'index';
    if (raw === 'help') return 'help';
    var grp = PAGE_GROUP[raw] || raw;
    for (var i = 0; i < MOBILE_TABS.length; i++) if (MOBILE_TABS[i].page === grp) return MOBILE_TABS[i].app;
    return 'ally';
  }
  function ensureAppLayer(opts) {
    if (!doc.head || doc.head.querySelector('link[rel="manifest"]')) return;
    var key = appKeyFor(opts);
    var label = { home: 'Home', nft: 'NFT', tla: 'TLA', dao: 'DAO', help: 'Help' }[key] || 'Ally';
    var add = function (tag, attrs) { var n = doc.createElement(tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); doc.head.appendChild(n); };
    add('link', { rel: 'manifest', href: key === 'ally' ? '/manifest.webmanifest' : '/manifests/' + key + '.webmanifest' });
    if (!doc.head.querySelector('meta[name="theme-color"]')) add('meta', { name: 'theme-color', content: '#0a0b0f' });
    add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
    add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
    add('meta', { name: 'apple-mobile-web-app-title', content: label });
    add('link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/assets/app/apple-touch-icon-180.png' });
    if (!doc.head.querySelector('meta[name="viewport"]')) add('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' });
    else { var vp = doc.head.querySelector('meta[name="viewport"]'); if (!/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover'; }
    // service worker: network-first, no data cache (see /sw.js). Installability + home-screen icon only.
    if ('serviceWorker' in navigator && /^https?:/.test(root.location.protocol) && root.location.hostname !== 'localhost') {
      try { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {}); } catch (e) {}
    }
  }

  // ---- 1.10.0 TENANT (the ally dropdown under the logo) --------------------------------------------------
  // Reads the registry through lib/collection-context.js (injected if the page did not load it). aDAO renders first; when the
  // registry answers, the select lists every tenant, the logo swaps to the selected tenant's mark, and a change is remembered
  // on the device and reloads the page (the tenant is page state everywhere). Never blocks the header.
  // 1.11.0 — the theme: variables on :root plus overrides where the site's chrome uses its cyan accent. Additive, keyed on the
  // tenant; nothing is injected for the default tenant. A Google-font family in `font` is loaded once.
  // 1.11.1 (owner 2026-09-19): a LIGHT page (bg luminance > .5, or theme.mode 'light') gets dark tiles — every panel, card, dropdown,
  // input and the header chrome go to theme.surface (default #141414) with light text, page-level text goes dark; theme.surface /
  // surface2 / text / border are optional registry knobs. The default tenant is still never touched.
  var THEME_ID = 'sh-tenant-theme';
  function lum(hex) { var m = String(hex || '').replace('#', ''); if (m.length === 3) m = m.replace(/(.)/g, '$1$1'); if (m.length !== 6) return 0; var r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), bl = parseInt(m.slice(4, 6), 16); return (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255; }
  function applyTenantTheme(t, ctx) {
    var isDefault = !!(ctx.tenants && ctx.tenants[t.slug] && ctx.tenants[t.slug].default);
    var old = doc.getElementById(THEME_ID); if (old) old.remove();
    if (isDefault || !t.theme) { try { prefsSet({ theme_cache: null }); } catch (e) {} return; }
    var th = t.theme; var accent = th.accent || 'var(--t-accent,#22d3ee)', accent2 = th.accent2 || accent, bg = th.bg || '#0a0b0f';
    var light = th.mode ? th.mode === 'light' : lum(bg) > 0.5;                     // a bright page: dark tiles on it (owner: "yellow or white background, black and gray tiles")
    var surface = th.surface || (light ? '#141414' : '#1f2937'), surface2 = th.surface2 || (light ? '#1f1f1f' : '#111827'), text = th.text || (light ? '#111111' : '#e5e7eb'), border = th.border || (light ? '#2a2a2a' : '#374151');
    var font = th.font || 'Inter'; var family = String(font).split(',')[0].replace(/['"]/g, '').trim();
    if (family && family !== 'Inter' && !doc.querySelector('link[data-sh-font="' + family + '"]')) {
      var l = doc.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-sh-font', family); l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(family).replace(/%20/g, '+') + '&display=swap'; doc.head.appendChild(l);
    }
    var sel = 'html[data-tenant="' + t.slug + '"]';
    var TILE = ['.bg-gray-800', '.bg-gray-800\\/50', '.bg-gray-800\\/70', '.bg-gray-800\\/30', '.bg-gray-900\\/50', '.bg-gray-900\\/70', '.bg-gray-700', '.bg-gray-700\\/50', '.bg-gray-950', '.bg-black', '.sh-sticky', '.sh-bottom', '.nft-card', '.modal-content', '.multi-select-dropdown', '.form-select', '.form-input', 'select', 'input', 'textarea'];
    var tiles = TILE.map(function (c) { return sel + ' ' + c; }).join(',');
    var css = ':root{--t-accent:' + accent + ';--t-accent2:' + accent2 + ';--ally-accent:' + accent + ';--ally-accent2:' + accent2 + ';--ally-bg:' + bg + ';--ally-surface:' + surface + ';--ally-text:' + text + ';--ally-font:' + font + '}' +
      sel + ',' + sel + ' body,' + sel + ' body.bg-gray-900{background-color:' + bg + '!important;color:' + text + '}' +   // 1.11.3: !important — this lib's own uniform-chrome rule paints html,body #0a0b0f!important, which beat the theme (the page stayed dark)
      sel + ' .bg-mesh{background:' + (th.mesh || (light ? 'radial-gradient(ellipse 70% 45% at 25% 30%,' + accent2 + '33,transparent),radial-gradient(ellipse 60% 40% at 80% 70%,#00000014,transparent)' : 'none')) + '!important}' +   // 1.11.3: the lib's cyan/violet mesh (z-index -1, full viewport) is repainted in the tenant's colours — or theme.mesh — never the aDAO one
      (light ? sel + ' body > *:not([class*="bg-gray"]) > .text-gray-400,' + sel + ' body > *:not([class*="bg-gray"]) > .text-gray-500,' + sel + ' body > .text-gray-400,' + sel + ' body > .text-gray-500{color:#3a3a3a}' : '') +   // 1.11.2: only labels sitting DIRECTLY on the page go dark (1.11.1 reached into nested tiles — the leaderboard's addresses went dark on dark)
      // page-level containers that share the body's dark class become the page, not a tile; real tiles take the tenant's surface
      sel + ' .bg-gray-900:not(body){background-color:' + (light ? surface2 : surface2) + '!important}' +
      sel + ' .bg-gray-800\\/50,' + sel + ' .bg-gray-900\\/50,' + sel + ' .bg-gray-800\\/70,' + sel + ' .bg-gray-900\\/70,' + sel + ' .bg-gray-800\\/30,' + sel + ' .bg-gray-700\\/50{--tw-bg-opacity:1}' +   // 1.11.4: no translucent tiles — over a coloured page they went olive
      tiles + '{background-color:' + surface + '!important;color:#e5e7eb;border-color:' + border + '}' +
      sel + ' .border-gray-700,' + sel + ' .border-gray-600,' + sel + ' .border-gray-800{border-color:' + border + '!important}' +
      sel + ' .sh-tab.active,' + sel + ' .sh-btab.active,' + sel + ' .sh-tenant:focus{color:' + accent + ';border-color:' + accent + '}' +
      sel + ' .text-cyan-300,' + sel + ' .text-cyan-400,' + sel + ' .text-cyan-500,' + sel + ' .hover\\:text-cyan-300:hover,' + sel + ' .hover\\:text-cyan-400:hover{color:' + accent + '!important}' +
      sel + ' .border-cyan-400,' + sel + ' .border-cyan-500,' + sel + ' .border-cyan-600,' + sel + ' .focus\\:border-cyan-500:focus{border-color:' + accent + '!important}' +
      sel + ' .bg-cyan-500,' + sel + ' .bg-cyan-600,' + sel + ' .hover\\:bg-cyan-500:hover,' + sel + ' .hover\\:bg-cyan-600:hover,' + sel + ' .toggle-checkbox:checked + .toggle-switch{background-color:' + accent + '!important;color:#111!important}' +
      sel + ' .bg-cyan-900\\/50,' + sel + ' .bg-cyan-900\\/30,' + sel + ' .bg-cyan-500\\/10,' + sel + ' .bg-cyan-500\\/20{background-color:' + accent + '22!important}' +
      sel + ' .text-amber-300,' + sel + ' .text-amber-400,' + sel + ' .text-orange-400{color:' + accent2 + '!important}' +
      sel + ' h1,' + sel + ' h2,' + sel + ' .sh-tab,' + sel + ' .filter-section-title{font-family:' + font + '}' +
      sel + ' .rank-mode-btn.active,' + sel + ' .av-scale-btn.active{background:' + accent + '!important;color:#111!important;border-color:' + accent + '!important}' +
      // 1.13.0 (owner): the address picker wears the ally too — an accent rule round the pill, and the input no longer painted as a tile inside it
      sel + ' .ap-pill{border-color:' + accent + '66!important;background:' + surface2 + '!important}' + sel + ' .ap-pill .ap-in{background:transparent!important;border:0!important}' + sel + ' .sh-plabel{color:' + accent + '}';
    // 1.11.2 — theme.style "pixel": the 8-bit look for a pixel-art collection — square corners, 2px borders, hard offset shadows in the
    // accent, uppercase pixel-font labels; a hover lifts a card with a thicker shadow. Registry knob, no page code.
    if (th.style === 'pixel') {
      css += sel + ' .rounded-xl,' + sel + ' .rounded-lg,' + sel + ' .rounded-md,' + sel + ' .rounded,' + sel + ' .nft-card,' + sel + ' .form-select,' + sel + ' .form-input,' + sel + ' .multi-select-button,' + sel + ' .multi-select-dropdown,' + sel + ' .sh-tab,' + sel + ' .sh-tenant,' + sel + ' button{border-radius:0!important}' +
        sel + ' .nft-card{border:2px solid ' + border + '!important;box-shadow:6px 6px 0 ' + accent + ';transition:transform .12s,box-shadow .12s}' +
        sel + ' .nft-card:hover{transform:translate(-2px,-2px);box-shadow:10px 10px 0 ' + accent + '!important;border-color:' + accent + '!important}' +
        sel + ' .sh-sticky{border-bottom:3px solid ' + accent + '}' +
        sel + ' .sh-tab.active,' + sel + ' .rank-mode-btn.active,' + sel + ' .av-scale-btn.active{box-shadow:3px 3px 0 #000}' +
        sel + ' .filter-section-title,' + sel + ' .nft-card .font-bold,' + sel + ' label.block{font-family:' + font + ';text-transform:uppercase;letter-spacing:.02em;font-size:.72em}' +
        sel + ' img.w-full.h-full.object-cover{image-rendering:pixelated;image-rendering:crisp-edges}' +
        // 1.11.4: yellow does the work on a dark page — section rules, the panel frames, chips and primary buttons
        sel + ' .border-t.border-gray-700,' + sel + ' .border-b.border-gray-700{border-color:' + accent + '55!important}' +
        sel + ' .bg-gray-800,' + sel + ' .bg-gray-800\\/50{border:2px solid ' + border + '}' +
        sel + ' .sh-tilewrap,' + sel + ' .sh-subtab-wrap{border:1px solid ' + border + '!important;box-shadow:none!important}' +   // 1.13.0 (owner 2026-09-24): the yellow frame + hard shadow round the title bar fought the page — a quiet dark-gold rule instead
        sel + ' .sh-subtab.active{background:' + accent + '!important;color:#111!important}' +
        sel + ' .filter-section-title,' + sel + ' h3.text-cyan-400{color:' + accent + '!important}' +
        sel + ' .toggle-checkbox:checked + .toggle-switch{background-color:' + accent + '!important}' +
        sel + ' #reset-filters,' + sel + ' #wallet-reset-btn,' + sel + ' .bg-red-600,' + sel + ' .bg-red-500{background:' + accent + '!important;color:#111!important;border:2px solid #111}' +
        sel + ' .nft-card .text-cyan-400,' + sel + ' .nft-card .text-cyan-300{color:' + accent + '!important}' +
        // 1.11.5 (owner): the status/display toggles were hard to read — bigger, brighter labels and counts, a visible switch track, a lit slider
        sel + ' #status-filters-grid .toggle-label,' + sel + ' #trait-toggles-container .toggle-label,' + sel + ' #wallet-trait-toggles-container .toggle-label{font-weight:700;color:#f3f4f6;font-size:.95em}' +
        sel + ' #status-filters-grid .text-gray-400,' + sel + ' #status-filters-grid .text-gray-300{color:#f3f4f6!important;font-size:.8em;font-weight:600}' +
        sel + ' #status-filters-grid .text-gray-500,' + sel + ' #status-filters-grid .text-\\[10px\\]{color:' + accent + '!important;font-size:.72em!important;font-weight:600}' +
        sel + ' .toggle-switch{background-color:#2a2a2a!important;border:2px solid ' + accent + '88;width:40px;height:22px}' + sel + ' .toggle-switch::before{background:' + accent + '!important;width:14px;height:14px;top:2px;left:2px}' +
        sel + ' .toggle-checkbox:checked + .toggle-switch{background-color:' + accent + '!important;border-color:' + accent + '}' + sel + ' .toggle-checkbox:checked + .toggle-switch::before{background:#111!important}' +
        sel + ' input[type="range"].direction-slider{background:#3a3a3a!important;border:1px solid ' + accent + '66;height:18px}' + sel + ' input[type="range"].direction-slider::-webkit-slider-thumb{background:' + accent + '!important;border:2px solid #111;width:16px;height:16px}' + sel + ' input[type="range"].direction-slider:disabled{opacity:.55}';
    }
    // 1.11.3 — the collection hero (explorer 4.45 renders #collection-hero for a non-default tenant): mark · name · tagline · four numbers
    css += sel + ' .ch-hero{margin:0 0 1em}' + sel + ' .ch-wrap{display:flex;align-items:center;gap:1.25em;flex-wrap:wrap;background:' + surface + ';border:2px solid ' + border + ';padding:1em 1.25em;color:#e5e7eb}' +
      sel + ' .ch-mark{width:96px;height:96px;object-fit:cover;flex:0 0 auto;border:2px solid ' + accent + ';image-rendering:pixelated}' +
      sel + ' .ch-text{flex:1 1 16em;min-width:12em}' + sel + ' .ch-name{font-family:' + font + ';font-size:1.25em;color:' + accent + ';line-height:1.3}' + sel + ' .ch-tenant{font-family:' + font + ';font-size:.65em;color:' + accent2 + ';margin-top:.35em;text-transform:uppercase}' + sel + ' .ch-tag{font-size:.85em;color:#d1d5db;margin-top:.6em;line-height:1.5}' +
      sel + ' .ch-stats{display:grid;grid-template-columns:repeat(4,minmax(5.5em,1fr));gap:.6em}' + sel + ' .ch-stat{background:' + surface2 + ';border:1px solid ' + border + ';padding:.55em .7em;text-align:center}' + sel + ' .ch-k{font-family:' + font + ';font-size:.55em;color:#9ca3af;text-transform:uppercase;letter-spacing:.04em}' + sel + ' .ch-v{font-size:1.15em;font-weight:700;color:' + accent + ';margin-top:.35em}' +
      (th.style === 'pixel' ? sel + ' .ch-wrap{box-shadow:8px 8px 0 ' + accent + '}' : '');
    var st = doc.createElement('style'); st.id = THEME_ID; st.textContent = css; doc.head.appendChild(st);
    // 2026-09-23 (owner: the tab loads aDAO then flips): remember this ally's paint per device so the NEXT page can wear it before the registry answers
    try { prefsSet({ theme_cache: { slug: t.slug, home: homeOf(ctx, t.slug), css: css, logo: t.logo || null, hide: (t.nav && t.nav.hide) || [], new_here: t.nav ? t.nav.new_here : undefined, font: family !== 'Inter' ? family : null } }); } catch (e) {}
  }
  function homeOf(ctx, slug) { var tt = (ctx.tenants || {})[slug] || {}; return tt.home || (tt.default ? '/' : '/' + slug + '/'); }   // 1.12.0
  function mountTenant(el, opts) {
    var sel = el.querySelector('.sh-tenant'); if (!sel) return;
    function apply(ctx) {
      var t = ctx && ctx.tenant; if (!t) return;
      // 1.12.0: which ally is this page the home of? (index.html = the default ally's; a tenant home says so in mount opts)
      var pageHome = (opts && opts.home) || (opts && opts.page === 'index' ? (Object.keys(ctx.tenants || {}).filter(function (s) { return ctx.tenants[s] && ctx.tenants[s].default; })[0] || null) : null);
      if (pageHome && pageHome !== t.slug && ctx.tenants && ctx.tenants[t.slug]) { try { root.location.replace(homeOf(ctx, t.slug)); return; } catch (e) {} }
      var slugs = Object.keys(ctx.tenants || {}).filter(function (s) { return s === t.slug || !(ctx.tenants[s] && ctx.tenants[s].live === false); });   // live tenants + the one selected (a tester on a not-yet-live ally can always switch back)
      if (slugs.length < 2) return;   // one ally = nothing to choose
      sel.innerHTML = slugs.map(function (s) { var tt = ctx.tenants[s] || {}; return '<option value="' + esc(s) + '"' + (s === t.slug ? ' selected' : '') + '>' + esc(tt.short || tt.label || s) + '</option>'; }).join('');
      sel.classList.add('sh-on');
      var img = el.querySelector('.sh-logo img'); var a = el.querySelector('.sh-logo');
      if (img && t.logo) { img.src = t.logo; img.alt = t.label || t.slug; }
      if (a) { a.setAttribute('aria-label', (t.label || t.slug) + ' home'); a.setAttribute('href', homeOf(ctx, t.slug)); }   // 1.12.0: the logo is the ally's front door
      pointHomeTabs(homeOf(ctx, t.slug));   // 1.13.0: so is the Home tab — no stop on the default's home on the way
      el.setAttribute('data-sh-tenant', t.slug);
      try { doc.documentElement.setAttribute('data-tenant', t.slug); } catch (e) {}
      applyTenantTheme(t, ctx);   // 1.11.0
      // 1.11.3: the chrome is the ally's — tenants.json `nav.hide` names tabs that are another ally's (aDAO Lore on Lion DAO), `nav.new_here:false`
      // drops the aDAO/TLA onboarding pills; the default tenant is never touched
      try {
        var isDef = !!(ctx.tenants[t.slug] && ctx.tenants[t.slug].default); var nav = t.nav || {};
        if (!isDef) {
          (nav.hide || []).forEach(function (pg) { el.querySelectorAll('.sh-tab[data-page="' + pg + '"], .sh-btab[data-page="' + pg + '"]').forEach(function (x) { x.remove(); }); doc.querySelectorAll('body > .sh-bottom .sh-btab[data-page="' + pg + '"]').forEach(function (x) { x.remove(); }); });
          if (nav.new_here === false) el.querySelectorAll('.sh-nh-wrap, .sh-nhcard').forEach(function (x) { x.remove(); });
        }
      } catch (e) {}
      sel.addEventListener('change', function () {
        var s = sel.value;
        // 1.12.0: on a home page the choice IS a destination — go to that ally's home (a path names its tenant on arrival; the default's home takes ?tenant= so the device pref follows)
        if (pageHome) { var dest = homeOf(ctx, s); root.location.href = dest + (ctx.tenants[s] && ctx.tenants[s].default ? (dest.indexOf('?') === -1 ? '?' : '&') + 'tenant=' + encodeURIComponent(s) : ''); return; }
        root.CollectionContext.select(s);
      });
    }
    function go() { try { root.CollectionContext.load().then(apply).catch(function () {}); } catch (e) {} }
    if (root.CollectionContext) return go();
    var s = doc.createElement('script'); s.src = '/lib/collection-context.js'; s.async = true; s.onload = go; doc.head.appendChild(s);
  }
  // 2026-09-23: the pre-paint. On a device that chose an ally, the ally's theme, logo and nav are applied SYNCHRONOUSLY from the cache
  // the last page saved, before the registry is fetched — so a tab change never shows the default first. A URL that names another
  // tenant wins (readFromLocation), and the full apply() still runs and corrects anything stale.
  function prePaint(el) {
    try { var pr = prefsGet(); var tc = pr.theme_cache; if (!tc || !tc.slug || tc.slug !== pr.tenant) return null;
      var q = new URLSearchParams(root.location.search || '').get('tenant'); var seg = String(root.location.pathname || '').split('/').filter(Boolean)[0] || ''; if ((q && q !== tc.slug) || (seg && seg !== tc.slug && /^[a-z]+$/.test(seg) && seg.length < 12 && seg !== 'index.html')) { if (q) return null; }
      doc.documentElement.setAttribute('data-tenant', tc.slug);
      if (tc.css && !doc.getElementById(THEME_ID)) { var st = doc.createElement('style'); st.id = THEME_ID; st.setAttribute('data-prepaint', '1'); st.textContent = tc.css; doc.head.appendChild(st); }
      if (tc.font && !doc.querySelector('link[data-sh-font="' + tc.font + '"]')) { var l = doc.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-sh-font', tc.font); l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(tc.font).replace(/%20/g, '+') + '&display=swap'; doc.head.appendChild(l); }
      return tc; } catch (e) { return null; }
  }
  // 1.13.0 (owner 2026-09-24: "going back to Home loads aDAO then switches to Lion DAO"): the Home tabs and the logo go straight to the selected
  // ally's home; the tab bar lives in the header AND (phones) under <body>, so both are rewritten.
  function pointHomeTabs(home) {
    if (!home) return;
    try { doc.querySelectorAll('.sh-tab[data-page="index"], .sh-btab[data-page="index"], .sh-logo').forEach(function (x) { if (x.classList.contains('sh-btab') && inApp()) return; x.setAttribute('href', home); }); } catch (e) {}
  }
  function mount(opts) {
    opts = opts || {};
    var el = doc.querySelector(opts.container || '#site-header');
    if (!el) return null;
    var pre = prePaint(el);
    // 1.13.0: the default's home (index.html) opened on a device that chose another ally goes to that ally's home BEFORE painting anything
    // (index.html also carries the same check inline in <head>, ahead of its 1 MB of markup). ?tenant= in the URL always wins.
    if (pre && pre.home && opts.page === 'index' && !opts.home) { try { if (!new URLSearchParams(root.location.search || '').get('tenant')) { root.location.replace(pre.home); return null; } } catch (e) {} }
    ensureAssets(); if (wantTicker(opts)) ensureTickerScript();
    ensureAppLayer(opts);
    el.innerHTML = render(opts);
    if (pre) { try { pointHomeTabs(pre.home); var img0 = el.querySelector('.sh-logo img'); if (img0 && pre.logo) img0.src = pre.logo; el.setAttribute('data-sh-tenant', pre.slug); (pre.hide || []).forEach(function (pg) { el.querySelectorAll('.sh-tab[data-page="' + pg + '"], .sh-btab[data-page="' + pg + '"]').forEach(function (x) { x.remove(); }); }); } catch (e) {} }
    el.setAttribute('data-sh-page', activePage(opts));
    // position:fixed inside a backdrop-filter ancestor is NOT viewport-fixed — move the
    // mobile bar out to <body> so it pins to the bottom of the screen on every page.
    var bar = el.querySelector('.sh-bottom'); if (bar) { doc.querySelectorAll('body > .sh-bottom').forEach(function (b) { b.remove(); }); doc.body.appendChild(bar); }
    mountWalletBar(el); paintBadge();   // 1.6.0
    mountTenant(el, opts);              // 1.10.0 · 1.12.0 passes opts (home routing)
    // 1.8.1 (owner 2026-09-11): one-time phone notice — mobile is still in development, desktop is the place to be.
    try {
      if (isPhone() && !prefsGet().mobileNoticeSeen && !doc.querySelector('.sh-mnote')) {
        doc.body.insertAdjacentHTML('beforeend', '<div class="sh-sheet sh-mnote" role="dialog" aria-label="Mobile notice"><div class="sh-sheet-card">' +
          '<div class="sh-sheet-head"><b>Mobile is still in development</b></div>' +
          '<div style="font-size:14px;line-height:1.5;color:#d1d5db">The phone version of this site is a work in progress — some pages are still laid out for desktop. <b style="color:#fff">The desktop site is the preferred place to view everything right now.</b> A proper app for the phone is being built.</div>' +
          '<button type="button" class="sh-wbtn" data-act="mnote-ok" style="justify-content:center;padding:.7em;font-size:14px;color:var(--t-accent,#67e8f9);border-color:color-mix(in srgb,var(--t-accent,var(--t-accent,#22d3ee)) 40%,transparent)">Got it</button>' +
          '</div></div>');
        var mn = doc.querySelector('.sh-mnote'); mn.addEventListener('click', function (ev) { if (ev.target === mn || ev.target.closest('[data-act="mnote-ok"]')) { prefsSet({ mobileNoticeSeen: true }); mn.remove(); } });
      }
    } catch (e) {}
    // 1.8.0: New-here card — Home only, phones only, until dismissed on this device
    try {
      var pg = activePage(opts); var pr = prefsGet();
      if (pg === 'index' && (opts.page || 'index') === 'index' && !pr.newHereDismissed && isPhone()) {
        el.insertAdjacentHTML('beforeend', '<div class="sh-nhcard"><i class="fas fa-seedling" style="color:var(--t-accent,#67e8f9)"></i><b>New here? Two short starts.</b><a class="a" href="new-here.html">aDAO</a><a class="t" href="new-here-tla.html">TLA</a><button type="button" aria-label="Dismiss" data-act="nh-x">×</button></div>');
        el.querySelector('[data-act="nh-x"]').addEventListener('click', function () { prefsSet({ newHereDismissed: true }); var c = el.querySelector('.sh-nhcard'); if (c) c.remove(); });
      }
    } catch (e) {}
    return el;
  }

  root.SiteHeader = { mount: mount, render: render, subnav: subnav, tlaTabs: tlaTabs, TLA_TABS: TLA_TABS, windNotice: windNotice, WIND_URL: WIND_URL, VERSION: '1.17.0', wantTicker: wantTicker, TABS: TABS, MOBILE_TABS: MOBILE_TABS, appKeyFor: appKeyFor, PAGE_GROUP: PAGE_GROUP, activePage: activePage, TICKER_COINS: TICKER_COINS, TICKER_PAGES: TICKER_PAGES };
})(window, document);
