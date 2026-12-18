/* Pierre — plateforme de comparaison de l'investissement immobilier français
   Toute la logique de calcul reprend models/pierre_models.py */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('still');
const NS = 'http://www.w3.org/2000/svg';
let LANG = 'fr', D = null;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------------------------------------------------------------- i18n */
const EN = {
  menu:'Menu', nav1:'Market', nav2:'Cities', nav3:'Simulator', nav4:'Compare', nav5:'EPC', nav6:'Method', nav7:'SIIC',
  h_t:'Prices, rents and yields of French residential property',
  h_l:'Sale prices, rents, interest rates, listed property companies and energy ratings in one comparison tool. Public data only.',
  h_b1:'Open the simulator', h_b2:'Explore the cities', hint:'Drag to rotate the model', c1:'Sources', c2:'Updated',
  m_t:'Home prices and interest rates since 2000',
  r5:'5 yrs', r10:'10 yrs', r20:'20 yrs', rmax:'All',
  lg1:'Existing-home price index, metropolitan France (2015 = 100)', lg2:'Annual average rates (%)',
  m_src:'Sources: Insee (idbank 010567059), OECD via FRED, Banque de France. Hover the charts to read values.',
  v_t:'Prices, rents and gross yield by city',
  v_l:'Prices: DVF sales over the last 12 months (flats). Rents: ANIL 2025 rent map. Rotate the map; click a city to open it in the simulator.',
  k_h:'height = gross yield', k_c:'shade = price per m²', cap:'Ranking of 20 cities',
  t_city:'City', t_price:'Price €/m²', t_rent:'Rent €/m²', t_gross:'Gross yield', t_chg:'4-yr change',
  rk_n:'Advertised rents incl. service charges. DVF does not cover Alsace-Moselle (Strasbourg missing).',
  sm_t:'Buy-to-let simulator',
  sm_l:'Price and rent are pre-filled from the chosen city\'s public data; every input can be edited.',
  fs1:'The property', fs2:'The financing', fs3:'Costs and scenario',
  i_city:'City', i_surf:'Floor area', i_price:'Purchase price (€)', i_rent:'Monthly rent (€)', i_dpe:'EPC rating (DPE)', i_works:'Renovation works (€)',
  i_down:'Down payment', i_rate:'Mortgage rate', i_years:'Term', i_hor:'Sell after', i_ch:'Non-recoverable charges (€/yr)', i_tax:'Property tax (€/yr)',
  i_vac:'Vacancy', i_scen:'Price scenario',
  sim_n:'Assumptions: purchase costs 7.5%, borrower insurance 0.30%/yr, rents +1.5%/yr, resale costs 5%. Before tax. Information tool, not investment advice.',
  r1:'Gross yield', r2:'Net yield (after costs)', r3:'Monthly cash flow (yr 1)', r4:'IRR on equity',
  p1t:'Annual cash flows', p1p:'Rent collected minus costs and loan; the last year includes the sale.',
  p2t:'IRR distribution · 2,000 scenarios',
  c_t:'Real estate, equities and savings, 2009-2025',
  w_t:'Value of €10,000 invested at end-2008',
  q_t:'Direct property and listed property companies (SIIC)',
  q_l:'SIICs (listed real-estate investment companies) are the French equivalent of REITs. Three sector indices, each built from several listed property companies, stand for logistics, offices and retail, next to directly held residential property.',
  q_w:'Value of €10,000 invested, dividends reinvested',
  e_t:'EPC: letting bans and green value',
  e1t:'Housing stock by rating', e1p:'Primary residences on 1 January 2025 (SDES / ONRE).', e1a:'Efficient', e1b:'Energy-hungry',
  e2t:'Energy-decency timetable', e2p:'Climate & Resilience Act: homes banned from letting (new and renewed leases). Status as of 3 December 2026.',
  e3t:'Price gap versus a D-rated home', e3p:'2024 sales, Notaires de France.',
  me_t:'Method and sources', src_t:'Sources',

  me1:'Yields', me1p:'Gross = rent × 12 / price. Net = (rent collected − charges − property tax) / (price × 1.075 + works).',
  me2:'Loan and IRR', me2p:'Annuity loan payment; IRR on equity by bisection on annual flows, resale net of the outstanding balance.',
  me3:'Risk', me3p:'Volatility = standard deviation of annual returns; Sharpe against the Livret A; Monte Carlo on price growth calibrated on the Notaires-Insee index.',
  a_t:'About',
  a_p:'A personal project by Nizam Abina, finance student: public-data collection, Python modelling and interactive delivery, applied to the French real-estate market.',
  a_gh:'Source code (GitHub)', a_li:'LinkedIn', f1:'Public data, open licence. Information tool: not investment advice.',
  tick_a:'Indicators', ilot_a:'Metal model of an urban block: Haussmann-style building, office tower, logistics warehouse and house'
};

const FR = {};
$$('[data-i18n]').forEach(e => FR[e.dataset.i18n] = e.textContent);
$$('[data-i18n-html]').forEach(e => FR[e.dataset.i18nHtml] = e.innerHTML);
$$('[data-i18n-aria]').forEach(e => FR[e.dataset.i18nAria] = e.getAttribute('aria-label'));
const tr = k => (LANG === 'en' ? EN[k] : FR[k]) ?? k;
const T = (fr, en) => LANG === 'en' ? en : fr;
const loc = () => LANG === 'en' ? 'en-GB' : 'fr-FR';
/* la police n'a pas d'espace fine : espace insécable ordinaire pour les milliers */
const nb = t => t.replace(/[\u202f\u2009]/g, '\u00a0');
const numv = sel => +String($(sel).value).replace(/[^\d]/g, '') || 0;
const fmt = (v, d = 0) => nb(v.toLocaleString(loc(), { maximumFractionDigits: d, minimumFractionDigits: d }));
const eur = (v, d = 0) => nb(v.toLocaleString(loc(), { style: 'currency', currency: 'EUR', maximumFractionDigits: d }));
const pct = (v, d = 1, sign = false) => (sign && v > 0 ? '+' : '') + nb((v * 100).toLocaleString(loc(), { maximumFractionDigits: d, minimumFractionDigits: d })) + ' %'.replace(' ', LANG === 'en' ? '' : ' ');

function applyLang(l) {
  LANG = l; document.documentElement.lang = l; store.set('pierre-lang', l);
  $('#lfr').setAttribute('aria-pressed', l === 'fr'); $('#len').setAttribute('aria-pressed', l === 'en');
  $$('[data-i18n]').forEach(e => e.textContent = tr(e.dataset.i18n));
  $$('[data-i18n-html]').forEach(e => e.innerHTML = tr(e.dataset.i18nHtml));
  $$('[data-i18n-aria]').forEach(e => e.setAttribute('aria-label', tr(e.dataset.i18nAria)));
  if (D) renderAll();
}
$('#lfr').addEventListener('click', () => applyLang('fr'));
$('#len').addEventListener('click', () => applyLang('en'));

/* ---------------------------------------------------------- utilities */
function svg(el, tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  el.appendChild(n); return n;
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const qtile = (a, q) => { const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };

/* ------------------------------------------------- finance (port Python) */
const F = {
  pmt(K, rate, years) { const n = years * 12, r = rate / 12; return r === 0 ? K / n : K * r / (1 - Math.pow(1 + r, -n)); },
  balance(K, rate, years, m) { const r = rate / 12, p = F.pmt(K, rate, years); return r === 0 ? Math.max(K - p * m, 0) : Math.max(K * Math.pow(1 + r, m) - p * (Math.pow(1 + r, m) - 1) / r, 0); },
  irr(cf) {
    const npv = x => cf.reduce((s, c, t) => s + c / Math.pow(1 + x, t), 0);
    let lo = -0.99, hi = 1, flo = npv(lo), fhi = npv(hi);
    if (flo * fhi > 0) return NaN;
    for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2, fm = npv(m); if (Math.abs(fm) < 1e-6) return m; if (flo * fm < 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; } }
    return (lo + hi) / 2;
  },
  /* flux annuels ; ban = année (1..) à partir de laquelle le loyer tombe à 0 */
  flows(p, growth) {
    const cost = p.price * (1 + p.notary) + p.works, loan = Math.max(cost - p.down, 0);
    const m = loan > 0 ? F.pmt(loan, p.rate, p.years) : 0, ins = loan * p.insurance / 12;
    const out = [-Math.min(p.down, cost)], rows = [];
    let value = p.price, rent = p.rent * 12;
    for (let y = 1; y <= p.horizon; y++) {
      const rentIn = (p.ban && y >= p.ban) ? 0 : rent * (12 - p.vacancy) / 12 * (1 - p.mgmt);
      const debt = y <= p.years ? 12 * (m + ins) : 0;
      const cf = rentIn - p.charges - p.tax - debt;
      out.push(cf); rows.push({ y, rentIn, debt, cf });
      value *= 1 + growth[y - 1]; rent *= 1 + p.rent_growth;
    }
    const bal = loan > 0 ? F.balance(loan, p.rate, p.years, Math.min(p.horizon, p.years) * 12) : 0;
    const sale = value * (1 - p.resale_fees) * (1 - (p.resaleHaircut || 0)) - bal;
    out[out.length - 1] += sale;
    return { out, rows, sale, loan, m, ins };
  }
};

/* ------------------------------------------- icônes au trait */
const ICONS = {
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M8 18h2M12 18h4"/>',
  pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  down: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  bank: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  house: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  coins: '<ellipse cx="9" cy="7" rx="5" ry="2.2"/><path d="M4 7v4c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2V7"/><path d="M20 11v8c0 1.2-2.2 2.2-5 2.2s-5-1-5-2.2v-3"/><ellipse cx="15" cy="11" rx="5" ry="2.2"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  scale: '<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>',
  tower: '<path d="M7 21V5l5-2 5 2v16"/><path d="M10 8h4M10 12h4M10 16h4M4 21h16"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l7-7"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  corr: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  peak: '<path d="M3 19l6-9 4 5 3-4 5 8z"/><path d="M9 10V4M7 6l2-2 2 2"/>',
  wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;
function paintIcons(root = document) { $$('[data-ic]', root).forEach(e => { if (!e.firstChild) e.innerHTML = icon(e.dataset.ic); }); }

/* ------------------------------------ mini-bâtiments isométriques (SVG) */
const ISO = (() => {
  const c30 = Math.cos(Math.PI / 6), P = ([x, y, z]) => [(x - y) * c30, (x + y) * .5 - z];
  function scene(col) {
    const items = [], pts = [];
    const add = (tag, p3, attrs) => { const p2 = p3.map(P); pts.push(...p2); items.push([tag, p2, attrs]); };
    const face = (p3, a) => add('poly', p3, { fill: col, 'fill-opacity': a, stroke: col, 'stroke-width': .06, 'stroke-linejoin': 'round' });
    const line = (p3, op = .8, w = .05) => add('line', p3, { stroke: col, 'stroke-opacity': op, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' });
    const box = (x, y, z, w, d, h, k = 1) => {
      face([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], .26 * k);
      face([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], .13 * k);
      face([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], .06 * k);
    };
    /* fenêtres : traits verticaux sur les faces visibles */
    const winsR = (x, y, z, d, h, cols, rows, fh = .55) => { for (let r = 0; r < rows; r++) for (let j = 0; j < cols; j++) { const yy = y + (j + .5) * d / cols, zz = z + (r + .25) * h / rows; line([[x, yy, zz], [x, yy, zz + h / rows * fh]], .7, .09); } };
    const winsL = (x, y, z, w, h, cols, rows, fh = .55) => { for (let r = 0; r < rows; r++) for (let j = 0; j < cols; j++) { const xx = x + (j + .5) * w / cols, zz = z + (r + .25) * h / rows; line([[xx, y, zz], [xx, y, zz + h / rows * fh]], .7, .09); } };
    const kinds = {
      apt(ox, oy, o = {}) {
        const f = o.floors || 5, H = f * .55, w = 3, d = 2.4;
        box(ox, oy, 0, w, d, H); winsR(ox + w, oy, 0, d, H, 3, f); winsL(ox, oy + d, 0, w, H, 4, f);
        line([[ox, oy + d, H * .2], [ox + w, oy + d, H * .2], [ox + w, oy, H * .2]], .9, .05);
        face([[ox, oy, H], [ox + w, oy, H], [ox + w - .35, oy + .35, H + .6], [ox + .35, oy + .35, H + .6]], .18);
        face([[ox + w, oy, H], [ox + w, oy + d, H], [ox + w - .35, oy + d - .35, H + .6], [ox + w - .35, oy + .35, H + .6]], .2);
        face([[ox, oy + d, H], [ox + w, oy + d, H], [ox + w - .35, oy + d - .35, H + .6], [ox + .35, oy + d - .35, H + .6]], .1);
        face([[ox + .35, oy + .35, H + .6], [ox + w - .35, oy + .35, H + .6], [ox + w - .35, oy + d - .35, H + .6], [ox + .35, oy + d - .35, H + .6]], .3);
        box(ox + .6, oy + .6, H + .6, .3, .3, .35, 1.3);
      },
      house(ox, oy) {
        const w = 2.4, d = 2, h = 1.1, r = .85;
        box(ox, oy, 0, w, d, h);
        face([[ox, oy, h], [ox + w, oy, h], [ox + w, oy + d / 2, h + r], [ox, oy + d / 2, h + r]], .2);
        face([[ox + w, oy, h], [ox + w, oy + d, h], [ox + w, oy + d / 2, h + r]], .16);
        face([[ox, oy + d, h], [ox + w, oy + d, h], [ox + w, oy + d / 2, h + r], [ox, oy + d / 2, h + r]], .3);
        box(ox + .4, oy + .2, h + .2, .25, .25, .7, 1.2);
        line([[ox + .8, oy + d, 0], [ox + .8, oy + d, .7], [ox + 1.2, oy + d, .7], [ox + 1.2, oy + d, 0]], .9, .07);
        winsL(ox + 1.3, oy + d, .2, 1.1, .8, 2, 1, .5); winsR(ox + w, oy, .2, d, .8, 2, 1, .5);
      },
      office(ox, oy) {
        const w = 1.6, d = 1.6, H = 4.4;
        box(ox, oy, 0, w, d, H);
        for (let z = .4; z < H; z += .4) line([[ox, oy + d, z], [ox + w, oy + d, z], [ox + w, oy, z]], .5, .04);
        line([[ox + w / 2, oy + d, 0], [ox + w / 2, oy + d, H]], .35, .04); line([[ox + w, oy + d / 2, 0], [ox + w, oy + d / 2, H]], .35, .04);
        box(ox + .3, oy + .3, H, 1, 1, .35, 1.2);
        line([[ox + .8, oy + .8, H + .35], [ox + .8, oy + .8, H + 1.2]], .9, .06);
      },
      warehouse(ox, oy) {
        const w = 3.6, d = 2.4, h = 1;
        box(ox, oy, 0, w, d, h);
        for (let x = .3; x < w; x += .3) line([[ox + x, oy, h], [ox + x, oy + d, h]], .35, .03);
        for (let j = 0; j < 3; j++) { const x0 = ox + .4 + j * 1.05; face([[x0, oy + d, 0], [x0 + .7, oy + d, 0], [x0 + .7, oy + d, .65], [x0, oy + d, .65]], .28); }
        line([[ox, oy + d, .82], [ox + w, oy + d, .82], [ox + w, oy, .82]], .8, .05);
      },
      mall(ox, oy) {
        const w = 3.2, d = 2.4, h = 1.2;
        box(ox, oy, 0, w, d, h);
        face([[ox, oy + d, .8], [ox + w, oy + d, .8], [ox + w, oy + d + .5, .62], [ox, oy + d + .5, .62]], .32);
        winsL(ox, oy + d, 0, w, .7, 5, 1, .85); line([[ox, oy + d, 1.02], [ox + w, oy + d, 1.02]], .9, .08);
        box(ox + 1.1, oy + .7, h, 1, 1, .35, 1.1);
      },
      bourse(ox, oy) {
        const w = 3, d = 2;
        box(ox, oy, 0, w, d, .22); box(ox + .1, oy + .1, 1.4, w - .2, d - .2, .25);
        for (let j = 0; j < 6; j++) line([[ox + .3 + j * .48, oy + d - .1, .22], [ox + .3 + j * .48, oy + d - .1, 1.4]], .9, .1);
        for (let j = 0; j < 4; j++) line([[ox + w - .1, oy + .3 + j * .45, .22], [ox + w - .1, oy + .3 + j * .45, 1.4]], .7, .1);
        face([[ox + .1, oy + d - .1, 1.65], [ox + w - .1, oy + d - .1, 1.65], [ox + w / 2, oy + d - .1, 2.25]], .3);
        face([[ox + w - .1, oy + .1, 1.65], [ox + w - .1, oy + d - .1, 1.65], [ox + w / 2, oy + d - .1, 2.25], [ox + w / 2, oy + .1, 2.25]], .14);
      },
      coins(ox, oy) {
        for (let k = 0; k < 5; k++) box(ox + (k % 2) * .08, oy, k * .32, 1.8, 1.8, .26, .9 + k * .08);
        box(ox + 2.2, oy + .3, 0, 1.2, 1.2, .26, .9); box(ox + 2.2, oy + .3, .32, 1.2, 1.2, .26, 1);
      }
    };
    return { kinds, face, render(pad = .3) {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
      const body = items.map(([t, p, a]) => {
        const at = Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ');
        return t === 'poly' ? `<polygon points="${p.map(q => q.map(n => n.toFixed(2)).join(',')).join(' ')}" ${at}/>` : `<polyline points="${p.map(q => q.map(n => n.toFixed(2)).join(',')).join(' ')}" ${at}/>`;
      }).join('');
      return `<svg viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" aria-hidden="true" class="isosvg">${body}</svg>`;
    } };
  }
  return {
    one(kind, col = '#74C9AE', o) { const s = scene(col); s.kinds[kind](0, 0, o); return s.render(); },
    /* îlot complet (repli si WebGL est indisponible) : socle, rues, 4 bâtiments, de l'arrière vers l'avant */
    block(col = '#74C9AE') {
      const s = scene(col), f = s.face;
      f([[-1, -1, 0], [10, -1, 0], [10, 9, 0], [-1, 9, 0]], .05);
      f([[10, -1, 0], [10, 9, 0], [10, 9, -.5], [10, -1, -.5]], .12);
      f([[-1, 9, 0], [10, 9, 0], [10, 9, -.5], [-1, 9, -.5]], .06);
      f([[4.3, -1, 0], [5.1, -1, 0], [5.1, 9, 0], [4.3, 9, 0]], .1);
      f([[-1, 3.8, 0], [10, 3.8, 0], [10, 4.6, 0], [-1, 4.6, 0]], .1);
      s.kinds.office(1.2, .6); s.kinds.apt(6, .4); s.kinds.warehouse(.2, 5.2); s.kinds.house(6.6, 5.6);
      return s.render(.6);
    }
  };
})();
/* ------------------------------------------- îlot urbain 3D (accueil) : maquette en métal coulé */
const LOTS = [
  { k: 'apt', r: 'A', x: 2.1, z: -2.1 },
  { k: 'office', r: 'B', x: -2.1, z: -2.1 },
  { k: 'warehouse', r: 'C', x: -2.1, z: 2.1 },
  { k: 'house', r: 'D', x: 2.1, z: 2.1 }
];
let FOCUS = null;
function lotFact(k) {
  const L = D.siic.lines;
  if (k === 'apt') { const p = D.cities.find(c => c.code === '75056'); return [T('Paris, prix médian (DVF)', 'Paris, median price (DVF)'), fmt(p.price) + ' €/m²']; }
  if (k === 'office') return [T('SIIC bureaux, 2009-2025', 'Listed offices, 2009-2025'), pct(L.OFF.cagr, 1) + T('/an', '/yr')];
  if (k === 'warehouse') return [T('SIIC logistique, 2009-2025', 'Listed logistics, 2009-2025'), pct(L.LOG.cagr, 1) + T('/an', '/yr')];
  return [T('Décote d\'une maison classée G', 'Discount on a G-rated house'), pct(D.green.house.G / 100, 0)];
}
function fallbackBlock() {
  const cv = $('#ilot'); if (!cv) return;
  const d = document.createElement('div'); d.className = 'isoblock'; d.innerHTML = ISO.block('#A9B2BC'); cv.replaceWith(d);
  const c = $('#cotes'); if (c) c.remove();
}
/* studio photo peint sur les six faces d'un cube (texture 8 bits, compatible avec tous les navigateurs) :
   dégradé gris, grande boîte à lumière au zénith, bandes latérales ; donne leurs reflets aux métaux */
function studioEnv() {
  const N = 256;
  const face = (draw) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); draw(g); return c; };
  const side = (strip) => face(g => {
    const gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, '#5d666e'); gr.addColorStop(.48, '#2a3036'); gr.addColorStop(.56, '#15191d'); gr.addColorStop(1, '#07090b');
    g.fillStyle = gr; g.fillRect(0, 0, N, N);
    if (strip) { const [x, w, col, a] = strip; const s2 = g.createLinearGradient(x * N, 0, (x + w) * N, 0); s2.addColorStop(0, 'rgba(0,0,0,0)'); s2.addColorStop(.5, col); s2.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = s2; g.fillRect(x * N, N * .06, w * N, N * .5); g.globalAlpha = 1; }
  });
  const top = face(g => { g.fillStyle = '#4a535b'; g.fillRect(0, 0, N, N); const r = g.createRadialGradient(N / 2, N / 2, 10, N / 2, N / 2, N * .55); r.addColorStop(0, '#ffffff'); r.addColorStop(.45, '#d9dee2'); r.addColorStop(1, 'rgba(90,100,108,0)'); g.fillStyle = r; g.fillRect(0, 0, N, N); });
  const bottom = face(g => { g.fillStyle = '#050607'; g.fillRect(0, 0, N, N); });
  const t = new THREE.CubeTexture([side([.55, .3, '#cfe9e0', .55]), side([.15, .35, '#ffffff', .9]), top, bottom, side([.3, .4, '#e8ecef', .6]), side([.6, .25, '#ffffff', .4])]);
  t.encoding = THREE.sRGBEncoding; t.needsUpdate = true;
  return t;
}
/* -------------------------------------------------- fond de page : la même tôle de zinc que l'ouverture, fixée derrière tout le site */
function zincBackdrop() {
  if (!window.THREE) return;
  const cv = document.createElement('canvas'); cv.id = 'zincbg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false }); } catch (e) { cv.remove(); return; }
  if (!R.getContext()) { cv.remove(); return; }
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.setClearColor(0x101317, 1);
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 120);
  S.environment = studioEnv();
  const key = new THREE.DirectionalLight(0xfff4e6, 1.55); key.position.set(7, 13, 8); S.add(key);
  const rim = new THREE.DirectionalLight(0xbfe9dc, .55); rim.position.set(-9, 6, -10); S.add(rim);
  const sweep = new THREE.PointLight(0xf2f5f7, 1.4, 60, 1.6); sweep.position.set(0, 8, -6); S.add(sweep);
  S.add(new THREE.HemisphereLight(0xdfe6ec, 0x0c0f12, .25));
  const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const seams = tex(256, 16, (g, W, H) => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 2, H); g.fillStyle = '#5a5a5a'; g.fillRect(2, 0, 1, H); }, [44, 1]);
  const grain = tex(256, 256, (g, W, H) => { g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1600; i++) { const v = 100 + Math.random() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v},.4)`; g.fillRect(Math.random() * W, Math.random() * H, 1, 40 + Math.random() * 120); } }, [16, 12]);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(90, 120), new THREE.MeshStandardMaterial({ color: 0x1A1E22, metalness: .92, roughness: .36, bumpMap: seams, bumpScale: .05, roughnessMap: grain }));
  sheet.position.set(0, -14, -16); S.add(sheet);
  C.position.set(0, 9.6, 23); C.lookAt(0, 1.9, 0);
  const size = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); C.aspect = w / h; C.fov = w > 960 ? 30 : 40; C.updateProjectionMatrix(); draw(); };
  /* la lumière suit le pointeur sur toute la page ; rendu seulement quand elle bouge */
  let la = .75, lh = 13, ta = .75, th = 13, raf = 0;
  const place = () => { key.position.set(Math.sin(la) * 12, lh, Math.cos(la) * 12); sweep.position.set(Math.sin(la) * 22, lh - 4, -8); };
  const draw = () => { place(); R.render(S, C); };
  const step = () => {
    la += (ta - la) * .06; lh += (th - lh) * .06; draw();
    raf = Math.abs(ta - la) + Math.abs(th - lh) > .002 ? requestAnimationFrame(step) : 0;
  };
  if (!RM) addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    ta = (e.clientX / innerWidth - .5) * 2.4 + .4; th = 15 - e.clientY / innerHeight * 7;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  addEventListener('resize', size); size();
}

function urbanBlock() {
  if (!window.THREE) return fallbackBlock();
  try { const t = document.createElement('canvas'); if (!(t.getContext('webgl') || t.getContext('experimental-webgl'))) return fallbackBlock(); } catch (e) { return fallbackBlock(); }
  const cv = $('#ilot'), svgC = $('#cotes'), heroEl = $('.hero'); let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return fallbackBlock(); }
  if (!R.getContext()) return fallbackBlock();
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.outputEncoding = THREE.sRGBEncoding;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.physicallyCorrectLights = false;
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 120);
  S.environment = studioEnv();
  const key = new THREE.DirectionalLight(0xfff4e6, 1.55); key.position.set(7, 13, 8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 50 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4; S.add(key); S.add(key.target);
  const rim = new THREE.DirectionalLight(0xbfe9dc, .55); rim.position.set(-9, 6, -10); S.add(rim);
  const sweep = new THREE.PointLight(0xf2f5f7, 1.4, 60, 1.6); sweep.position.set(0, 8, -6); S.add(sweep);
  S.add(new THREE.HemisphereLight(0xdfe6ec, 0x0c0f12, .25));

  const G = new THREE.Group(); S.add(G);
  const std = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness, roughness }, extra));
  const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  /* joints debout du zinc et tôle nervurée de l'entrepôt : reliefs gravés */
  const seams = (n, rep) => tex(256, 16, (g, W, H) => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { const x = i * W / n; g.fillStyle = '#ffffff'; g.fillRect(x, 0, 2, H); g.fillStyle = '#5a5a5a'; g.fillRect(x + 2, 0, 1, H); } }, rep);
  const brushed = tex(256, 256, (g, W, H) => { g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1400; i++) { const v = 100 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(Math.random() * W, Math.random() * H, 30 + Math.random() * 90, 1); } }, [3, 3]);
  const M = {
    pierre: std(0x6E7379, .88, .34, { roughnessMap: brushed }),
    socleRdc: std(0x3A3F45, .9, .38),
    patine: std(0x1E5A4A, .72, .42, { roughnessMap: brushed }),
    zinc: std(0x8C99A4, .95, .27, { bumpMap: seams(14, [3, 1]), bumpScale: .012 }),
    zincToit: std(0x8C99A4, .95, .27, { bumpMap: seams(10, [2, 1]), bumpScale: .012 }),
    fonte: std(0x262C33, .9, .38),
    verre: std(0x26303B, .95, .1),
    lumiere: new THREE.MeshBasicMaterial({ color: 0xE9AE68 }),
    alu: std(0xD8DDE1, 1, .2),
    acier: std(0xAEB6BE, .9, .32, { bumpMap: seams(40, [2, 1]), bumpScale: .01 }),
    graphite: std(0x07080A, .85, .4, { roughnessMap: brushed }),
    rue: std(0x050608, .5, .7, { envMapIntensity: .35 }),
    trottoir: std(0x15181C, .8, .45, { roughnessMap: brushed, envMapIntensity: .6 })
  };
  const mesh = (geo, m, x, y, z, parent, shadow = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; (parent || G).add(o); return o; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  /* objets répétés (fenêtres, barreaux, ailettes) : une seule géométrie instanciée par famille */
  const inst = (geo, m, list, parent, shadow = true) => {
    const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, ry = 0], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = shadow; im.receiveShadow = true; (parent || G).add(im); return im;
  };
  /* pose d'éléments sur les quatre façades d'un volume w × d centré : f(u, side) renvoie une liste [x, y, z, ry] */
  const around = (w, d, step, fn) => {
    const out = [];
    [[0, d / 2, w, 0], [w / 2, 0, d, Math.PI / 2], [0, -d / 2, w, Math.PI], [-w / 2, 0, d, -Math.PI / 2]].forEach(([cx, cz, len, ry]) => {
      const n = Math.max(1, Math.round(len / step));
      for (let i = 0; i < n; i++) { const u = (i + .5) / n * len - len / 2; const dx = Math.cos(ry) * u, dz = -Math.sin(ry) * u; fn(cx + dx, cz + dz, ry, i, n).forEach(e => out.push(e)); }
    });
    return out;
  };
  const off = (x, z, ry, k) => [x + Math.sin(ry) * k, z + Math.cos(ry) * k];

  /* socle usiné : graphite brossé, liseré d'aluminium, rues et trottoirs */
  mesh(B(9.6, .42, 9.6), M.graphite, 0, -.29, 0);
  { const ch = B(9.6, .08, 9.6), cp = ch.attributes.position; for (let i = 0; i < cp.count; i++) if (cp.getY(i) > 0) { cp.setX(i, cp.getX(i) * 9.48 / 9.6); cp.setZ(i, cp.getZ(i) * 9.48 / 9.6); } ch.computeVertexNormals(); mesh(ch, M.alu, 0, -.04, 0, G, false); }
  mesh(B(9.5, .01, 9.5), M.rue, 0, .005, 0, G, false);
  LOTS.forEach(l => mesh(B(3.5, .06, 3.5), M.trottoir, l.x, .03, l.z, G, false));
  /* passages piétons */
  const zebra = []; for (let i = 0; i < 6; i++) { zebra.push([-.38 + i * .15, .012, 1.0]); zebra.push([-.38 + i * .15, .012, -1.0]); }
  inst(B(.07, .004, .34), std(0x9AA3AC, .6, .5), zebra, G, false);
  inst(B(.07, .004, .34), std(0x9AA3AC, .6, .5), zebra.map(([x, y, z]) => [z, y, x, Math.PI / 2]), G, false);
  /* ombre de contact sous le socle */
  const shadowTex = tex(256, 256, (g, W, H) => { const r = g.createRadialGradient(W / 2, H / 2, W * .18, W / 2, H / 2, W / 2); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = -.51; S.add(contact);

  /* fenêtres allumées : les positions sont toutes connues, une partie seulement est visible */
  const lights = [], o3 = new THREE.Object3D(), lr = rng(7);
  const litSet = (geo, list, parent, share) => {
    const im = new THREE.InstancedMesh(geo, M.lumiere, list.length);
    const on = list.map(() => lr() < share);
    const put = i => { const [x, y, z, ry] = list[i]; o3.position.set(x, y, z); o3.rotation.set(0, ry, 0); o3.scale.setScalar(on[i] ? 1 : 0); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); };
    list.forEach((_, i) => put(i)); parent.add(im);
    return { toggle() { const i = Math.floor(lr() * list.length); on[i] = !on[i]; put(i); im.instanceMatrix.needsUpdate = true; } };
  };
  const groups = {};
  LOTS.forEach(l => { const g = new THREE.Group(); g.position.set(l.x, .06, l.z); g.userData = { k: l.k, lift: 0, top: 0 }; G.add(g); groups[l.k] = g; });

  /* A — immeuble haussmannien : soubassement à refends, balcons filants aux 2e et 5e, toit à la Mansart en zinc */
  { const g = groups.apt, W = 2.9, Dp = 2.5, h0 = .62, fh = .43, nf = 5, H = h0 + nf * fh;
    mesh(B(W, h0, Dp), M.socleRdc, 0, h0 / 2, 0, g);
    for (let k = 1; k < 4; k++) mesh(B(W + .02, .012, Dp + .02), M.fonte, 0, k * h0 / 4, 0, g, false);
    mesh(B(W - .02, nf * fh, Dp - .02), M.pierre, 0, h0 + nf * fh / 2, 0, g);
    /* corniches et bandeaux */
    [[h0, .05, .1], [h0 + 2 * fh, .035, .07], [H, .07, .14]].forEach(([y, t, o]) => mesh(B(W + o, t, Dp + o), M.pierre, 0, y, 0, g));
    /* vitrines du rez-de-chaussée et fenêtres des étages */
    inst(B(.36, .42, .02), M.verre, around(W, Dp, .58, (x, z, ry) => [[...off(x, z, ry, .006), ry]].map(([a, b, r]) => [a, .25, b, r])), g);
    const win = [], sill = [], lint = [];
    for (let f = 0; f < nf; f++) {
      const y = h0 + f * fh + fh * .48, hW = f === 4 ? .24 : .29;
      around(W - .02, Dp - .02, .48, (x, z, ry) => [[x, z, ry]]).forEach(([x, z, ry]) => {
        const [a, b] = off(x, z, ry, .006); win.push([a, y, b, ry]);
        const [c, d] = off(x, z, ry, .02); sill.push([c, y - hW / 2 - .02, d, ry]); if (f < 2) lint.push([c, y + hW / 2 + .035, d, ry]);
      });
    }
    inst(B(.2, .29, .015), M.verre, win, g, false);
    lights.push(litSet(B(.17, .25, .004), win.map(([x, y, z, ry]) => [x + Math.sin(ry) * .006, y, z + Math.cos(ry) * .006, ry]), g, .22));
    inst(B(.26, .025, .05), M.pierre, sill, g, false);
    inst(B(.27, .05, .04), M.pierre, lint, g, false);
    /* balcons filants : dalle, lisse et barreaux en fonte */
    [h0 + 2 * fh + .02, h0 + 4 * fh + .02].forEach(y => {
      mesh(B(W + .16, .025, Dp + .16), M.pierre, 0, y, 0, g);
      [[0, Dp / 2 + .075, W + .16, .012], [0, -Dp / 2 - .075, W + .16, .012], [W / 2 + .075, 0, .012, Dp + .16], [-W / 2 - .075, 0, .012, Dp + .16]]
        .forEach(([x, z, w, d]) => mesh(B(w, .012, d), M.fonte, x, y + .16, z, g, false));
      inst(B(.008, .15, .008), M.fonte, around(W + .15, Dp + .15, .045, (x, z, ry) => [[x, y + .085, z, ry]]), g, false);
    });
    /* toit à la Mansart : brisis incliné en zinc à joints debout, terrasson, lucarnes, souches de cheminée */
    const mh = .72, geo = B(W, mh, Dp), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { pos.setX(i, pos.getX(i) * (W - .62) / W); pos.setZ(i, pos.getZ(i) * (Dp - .62) / Dp); }
    geo.computeVertexNormals();
    mesh(geo, M.zinc, 0, H + .035 + mh / 2, 0, g);
    mesh(B(W - .62, .03, Dp - .62), M.zincToit, 0, H + .05 + mh, 0, g);
    const dormers = around(W - .2, Dp - .2, .72, (x, z, ry) => [[...off(x, z, ry, -.05), ry]]);
    dormers.forEach(([x, z, ry]) => {
      const d = new THREE.Group(); d.position.set(x, H + .26, z); d.rotation.y = ry; g.add(d);
      mesh(B(.22, .26, .22), M.pierre, 0, 0, 0, d);
      mesh(B(.15, .19, .01), M.verre, 0, -.01, .112, d, false);
      const tri = new THREE.Shape(); tri.moveTo(-.135, 0); tri.lineTo(.135, 0); tri.lineTo(0, .11); tri.lineTo(-.135, 0);
      mesh(new THREE.ExtrudeGeometry(tri, { depth: .26, bevelEnabled: false }), M.patine, 0, .13, -.13, d);
    });
    [[-.85, .55], [.15, -.55], [.95, .55]].forEach(([x, z]) => {
      mesh(B(.34, .34, .14), M.socleRdc, x, H + mh + .2, z, g);
      for (let j = 0; j < 3; j++) mesh(new THREE.CylinderGeometry(.025, .03, .08, 10), M.fonte, x - .1 + j * .1, H + mh + .41, z, g, false);
    });
    g.userData.top = H + mh + .5; }

  /* B — tour de bureaux : mur-rideau sombre, ailettes verticales en aluminium, couronnement en retrait */
  { const g = groups.office, w = 1.8, Ht = 5.5, lob = .62;
    mesh(B(w - .12, lob, w - .12), M.verre, 0, lob / 2, 0, g);
    mesh(B(w, Ht - lob, w), M.verre, 0, lob + (Ht - lob) / 2, 0, g);
    const bands = []; for (let y = lob; y <= Ht + .01; y += .41) bands.push([0, y, 0]);
    inst(B(w + .04, .028, w + .04), M.alu, bands, g, false);
    const bays = []; for (let y = lob + .205; y < Ht - .1; y += .41) around(w + .002, w + .002, .16, (x, z, ry) => [[x, y, z, ry]]).forEach(e => bays.push(e));
    lights.push(litSet(B(.13, .33, .004), bays, g, .14));
    inst(B(.022, Ht - lob, .09), M.alu, around(w + .06, w + .06, .16, (x, z, ry) => [[x, lob + (Ht - lob) / 2, z, ry]]), g);
    inst(B(.05, lob, .05), M.alu, around(w - .02, w - .02, .45, (x, z, ry) => [[x, lob / 2, z, ry]]), g);
    mesh(B(w * .66, .42, w * .66), M.graphite, 0, Ht + .21, 0, g);
    mesh(B(w * .5, .05, w * .5), M.alu, 0, Ht + .445, 0, g);
    mesh(new THREE.CylinderGeometry(.012, .018, .9, 8), M.alu, .3, Ht + .9, -.2, g);
    g.userData.top = Ht + 1.3; }

  /* C — entrepôt logistique : bardage nervuré en acier, toiture en sheds, quais de chargement */
  { const g = groups.warehouse, w = 3.1, h = 1.02, d = 2.3, z0 = -.35;
    mesh(B(w, h, d), M.acier, 0, h / 2, z0, g);
    mesh(B(w + .04, .05, d + .04), M.alu, 0, h + .025, z0, g);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(.62, 0); tri.lineTo(0, .3); tri.lineTo(0, 0);
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + .02 + i * .62;
      mesh(new THREE.ExtrudeGeometry(tri, { depth: d - .1, bevelEnabled: false }), M.zincToit, x, h + .05, z0 - (d - .1) / 2, g);
      mesh(B(.012, .26, d - .14), M.verre, x - .004, h + .19, z0, g, false);
    }
    const docks = []; for (let i = 0; i < 4; i++) docks.push([-1.05 + i * .7, .28, z0 + d / 2 + .006]);
    inst(B(.46, .52, .02), M.fonte, docks, g, false);
    inst(B(.56, .03, .2), M.alu, docks.map(([x, , z]) => [x, .62, z + .09]), g);
    mesh(B(w, .1, .42), M.trottoir, 0, .05, z0 + d / 2 + .21, g);
    g.userData.top = h + .6; }

  /* D — pavillon : murs enduits, toit à deux pans en zinc, volets, muret et jardin */
  { const g = groups.house, w = 1.9, h = .98, d = 1.4, x0 = -.25, z0 = -.2;
    mesh(B(w, h, d), M.pierre, x0, h / 2, z0, g);
    const tri = new THREE.Shape(); tri.moveTo(-d / 2 - .1, 0); tri.lineTo(d / 2 + .1, 0); tri.lineTo(0, .62); tri.lineTo(-d / 2 - .1, 0);
    const roof = mesh(new THREE.ExtrudeGeometry(tri, { depth: w + .16, bevelEnabled: false }), M.zincToit, x0 - w / 2 - .08, h, z0, g);
    roof.rotation.y = Math.PI / 2;
    mesh(B(.18, .5, .18), M.socleRdc, x0 + .45, h + .45, z0 - .2, g);
    const wins = [[x0 - .5, .52, z0 + d / 2 + .006, 0], [x0 + .5, .52, z0 + d / 2 + .006, 0], [x0 + w / 2 + .006, .52, z0, Math.PI / 2], [x0 - .5, .52, z0 - d / 2 - .006, Math.PI], [x0 + .5, .52, z0 - d / 2 - .006, Math.PI]];
    inst(B(.22, .36, .012), M.verre, wins, g, false);
    const shut = []; wins.forEach(([x, y, z, ry]) => [-1, 1].forEach(s => { const dx = Math.cos(ry) * s * .17, dz = -Math.sin(ry) * s * .17; shut.push([x + dx, y, z + dz + (ry === 0 ? .004 : ry === Math.PI ? -.004 : 0), ry]); }));
    inst(B(.1, .36, .015), M.fonte, shut, g, false);
    mesh(B(.3, .52, .014), M.fonte, x0, .26, z0 + d / 2 + .008, g, false);
    [[0, 1.6, 3.3, .04], [1.62, 0, .04, 3.24], [-1.62, 0, .04, 3.24]].forEach(([x, z, ww, dd]) => mesh(B(ww, .16, dd), M.socleRdc, x, .08, z, g));
    g.userData.top = h + .9; }

  /* platanes taillés en rideau (bronze patiné), bornes et grille en fonte, réverbères */
  const trees = [[.55, -1.25], [.55, -2.45], [.55, -3.6], [-.55, -1.45], [-.55, -2.85], [-1.0, -.55], [-3.6, -.55], [1.7, -.55], [3.1, -.55], [3.3, 1.0], [3.3, 3.2]];
  inst(new THREE.CylinderGeometry(.014, .02, .3, 8), M.fonte, trees.map(([x, z]) => [x, .15, z]));
  const canopy = new THREE.LatheGeometry([[0, 0], [.12, .005], [.17, .03], [.185, .07], [.17, .11], [.11, .135], [0, .14]].map(([a, b]) => new THREE.Vector2(a, b)), 9);
  inst(canopy, M.zinc, trees.map(([x, z], i) => [x, .3, z, i]));
  inst(new THREE.CircleGeometry(.1, 9).rotateX(-Math.PI / 2), M.patine, trees.map(([x, z], i) => [x, .441, z, i]), G, false);
  const bornes = []; for (let k = -4; k <= 4; k++) { if (Math.abs(k) < 1) continue; const u = k * .5; bornes.push([u, .07, .42], [u, .07, -.42], [.42, .07, u], [-.42, .07, u]); }
  inst(new THREE.CylinderGeometry(.018, .022, .14, 8), M.fonte, bornes);
  [[-3.3, .45], [3.3, -.45], [.42, 3.3], [-.45, -3.3]].forEach(([x, z]) => {
    mesh(new THREE.CylinderGeometry(.008, .012, .52, 6), M.fonte, x, .26, z, G, false);
    mesh(B(.05, .04, .05), M.alu, x, .54, z, G, false);
  });
  /* tôle de zinc à joints debout derrière la maquette : la lumière du pointeur y glisse vraiment */
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), std(0x1A1E22, .92, .36, { bumpMap: seams(1, [44, 1]), bumpScale: .05, roughnessMap: brushed }));
  sheet.material.roughnessMap = tex(256, 256, (g2, W2, H2) => { g2.fillStyle = '#7a7a7a'; g2.fillRect(0, 0, W2, H2); for (let i = 0; i < 1600; i++) { const v = 100 + Math.random() * 70 | 0; g2.fillStyle = `rgba(${v},${v},${v},.4)`; g2.fillRect(Math.random() * W2, Math.random() * H2, 1, 40 + Math.random() * 120); } }, [16, 4]);
  sheet.position.set(0, 6, -16); S.add(sheet);

  /* cadrage : la maquette se place à droite du texte sur grand écran */
  let wide = true;
  const size = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); C.aspect = w / h; wide = innerWidth > 960;
    C.fov = wide ? 30 : 33;
    if (wide) C.setViewOffset(w, h, -w * .2, -h * .02, w, h); else C.clearViewOffset();
    C.updateProjectionMatrix();
    Object.assign(svgC.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: w + 'px', height: h + 'px' });
  };
  new ResizeObserver(size).observe(cv); size();

  /* ouverture : les bâtiments sortent du socle l'un après l'autre, la caméra s'approche */
  const t0 = performance.now();
  const rise = i => RM ? 1 : Math.min(1, Math.max(0, (performance.now() - t0 - 300 - i * 180) / 1000));
  const ease = t => 1 - Math.pow(1 - t, 4);
  let rot = -.62, vel = 0, drag = false, lx = 0, hover = null, visible = true, idle = 0;
  /* la lumière suit le pointeur sur toute l'ouverture */
  let la = .75, lh = 13, ta = .75, th = 13, lastFlick = 0;
  heroEl.addEventListener('pointermove', e => {
    const r = heroEl.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    heroEl.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); heroEl.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    ta = (px - .5) * 2.4 + .4; th = 15 - py * 7;
  });
  const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
  const lotOf = o => { while (o && !(o.userData && o.userData.k)) o = o.parent; return o ? o.userData.k : null; };
  cv.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointerup', () => drag = false);
  cv.addEventListener('pointercancel', () => drag = false);
  cv.addEventListener('pointermove', e => {
    if (drag) { vel = (e.clientX - lx) * .006; rot += vel; lx = e.clientX; idle = 0; }
    const r = cv.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mv, C); const hit = ray.intersectObjects(Object.values(groups), true)[0];
    hover = hit ? lotOf(hit.object) : null; cv.style.cursor = drag ? 'grabbing' : hover ? 'pointer' : 'grab';
  });
  cv.addEventListener('pointerleave', () => hover = null);
  new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(cv);
  const v = new THREE.Vector3();
  const loop = () => {
    if (visible) {
      const intro = RM ? 1 : ease(Math.min(1, (performance.now() - t0) / 2400));
      const dist = (wide ? 25.5 : 22.5) - intro * 2.4;
      C.position.set(0, 9.6 + (1 - intro) * 1.5, dist); C.lookAt(0, 1.9, 0);
      if (!drag) { vel *= .93; rot += vel; idle++; if (!RM && !hover && !FOCUS && idle > 60) rot += .0013; }
      G.rotation.y = rot;
      la += (ta - la) * .05; lh += (th - lh) * .05;
      if (!RM && performance.now() - lastFlick > 1400) { lastFlick = performance.now(); lights.forEach(L => L.toggle()); }
      key.position.set(Math.sin(la) * 12, lh, Math.cos(la) * 12);
      sweep.position.set(Math.sin(la) * 22, lh - 4, -8);
      const act = hover || FOCUS;
      LOTS.forEach((l, i) => { const g = groups[l.k], t = ease(rise(i)), lift = l.k === act ? .16 : 0; g.userData.lift += (lift - g.userData.lift) * .12; g.scale.y = Math.max(.001, t); g.position.y = .06 + g.userData.lift; });
      R.render(S, C);
      /* repères A à D reliés au sommet de chaque bâtiment */
      const W = cv.clientWidth, Hh = cv.clientHeight; let out = '';
      if (svgC.style.top !== cv.offsetTop + 'px') Object.assign(svgC.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: W + 'px', height: Hh + 'px' });
      LOTS.forEach((l, i) => {
        const g = groups[l.k]; v.set(0, g.userData.top * g.scale.y + .1, 0); g.localToWorld(v); v.project(C);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * Hh, t = ease(rise(i + 2)), on = act === l.k ? ' on' : '';
        const side = x < W * .62 ? -1 : 1, lx2 = Math.min(W - 14, Math.max(14, x + side * 26 * t)), ly2 = Math.max(14, y - 34 * t);
        out += `<line x1="${x}" y1="${y}" x2="${lx2}" y2="${ly2}" opacity="${t}"/><circle class="pt" cx="${x}" cy="${y}" r="2" opacity="${t}"/><circle class="${on}" cx="${lx2}" cy="${ly2}" r="${on ? 12 : 10}" opacity="${t}"/><text class="${on}" x="${lx2}" y="${ly2 + .5}" opacity="${t}">${l.r}</text>`;
      });
      svgC.innerHTML = out;
      $$('#facts li').forEach(li => li.classList.toggle('on', li.dataset.k === act));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------------------------------------------------------------- hero */
function hero() {
  $('#facts').innerHTML = LOTS.map(l => { const [lab, v] = lotFact(l.k); return `<li data-k="${l.k}"><span class="rep">${l.r}</span><span>${lab}</span><b>${v}</b></li>`; }).join('');
  $$('#facts li').forEach(li => { li.addEventListener('pointerenter', () => FOCUS = li.dataset.k); li.addEventListener('pointerleave', () => FOCUS = null); });
  $('#built').textContent = new Date(D.built + 'T12:00:00').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' });
}

/* ----------------------------------------------- outils de graphiques */
function niceTicks(lo, hi, n = 4) {
  const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p, out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}
function tipAt(tip, wrap, px, py, html) {
  tip.innerHTML = html; tip.style.opacity = 1;
  const w = tip.offsetWidth || 170, W = wrap.clientWidth;
  tip.style.left = (px + 16 + w > W ? px - w - 16 : px + 16) + 'px'; tip.style.top = Math.max(0, py - 20) + 'px';
}
function ensureTip(el) {
  const p = el.parentElement; p.style.position = 'relative';
  return p.querySelector(':scope > .ctip') || p.appendChild(Object.assign(document.createElement('div'), { className: 'ctip' }));
}
const drawIn = (path, i = 0) => { const L = path.getTotalLength(); if (!L) return; path.style.strokeDasharray = L; path.style.strokeDashoffset = RM ? 0 : L; gsap.to(path.style, { strokeDashoffset: 0, duration: RM ? 0 : 1.2, delay: i * .08, ease: 'power2.out' }); };

/* courbes de croissance (10 000 €) avec survol */
function growthChart(el, xs, series, o = {}) {
  el.innerHTML = ''; const tip = ensureTip(el);
  const W = el.clientWidth || 640, H = el.clientHeight || 320, m = { l: 64, r: 70, t: 14, b: 26 };
  const vis = series.filter(s => s.on !== false);
  const all = vis.flatMap(s => s.vals), lo = Math.min(...all, 10000), hi = Math.max(...all, 10000);
  const lg = !!o.log, f = v => lg ? Math.log(v) : v;
  const pad = (f(hi) - f(lo)) * .08, y0 = f(lo) - pad, y1 = f(hi) + pad;
  const x = i => m.l + i / (xs.length - 1) * (W - m.l - m.r), y = v => H - m.b - (f(v) - y0) / (y1 - y0) * (H - m.t - m.b);
  const yt = lg ? [2500, 5000, 10000, 20000, 50000, 100000, 200000, 500000].filter(v => f(v) >= y0 && f(v) <= y1) : niceTicks(y0, y1, 4);
  yt.forEach(v => { svg(el, 'line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'grid' }); svg(el, 'text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v / 1000, v % 1000 ? 1 : 0) + ' k€'); });
  svg(el, 'line', { x1: m.l, x2: W - m.r, y1: y(10000), y2: y(10000), class: 'axis' });
  const every = Math.ceil(xs.length / (W < 520 ? 4 : 7));
  xs.forEach((t, i) => { const last = i === xs.length - 1; if ((i % every === 0 && (last || xs.length - 1 - i >= every / 2)) || last) svg(el, 'text', { x: x(i), y: H - 6, 'text-anchor': 'middle' }, t); });
  vis.forEach((s, k) => {
    const p = svg(el, 'path', { d: s.vals.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(''), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-dasharray': s.dash || '' });
    if (!s.dash) drawIn(p, k);
  });
  /* étiquettes de fin, écartées pour éviter les chevauchements */
  const ends = vis.map(s => ({ s, yy: y(s.vals.at(-1)) })).sort((a, b) => a.yy - b.yy);
  for (let i = 1; i < ends.length; i++) if (ends[i].yy - ends[i - 1].yy < 15) ends[i].yy = ends[i - 1].yy + 15;
  ends.forEach(({ s, yy }) => svg(el, 'text', { x: W - m.r + 8, y: yy + 4, class: 'end' }, fmt(Math.round(s.vals.at(-1) / 100) * 100) + ' €'));
  /* survol */
  const xh = svg(el, 'line', { class: 'xh', y1: m.t, y2: H - m.b, opacity: 0 });
  const dots = vis.map(s => svg(el, 'circle', { r: 4, fill: s.color, stroke: '#101317', 'stroke-width': 2, opacity: 0 }));
  const hit = svg(el, 'rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: 'transparent' });
  const move = e => {
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left), i = Math.max(0, Math.min(xs.length - 1, Math.round((px - m.l) / (W - m.l - m.r) * (xs.length - 1))));
    xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('opacity', 1);
    dots.forEach((d, k) => { d.setAttribute('cx', x(i)); d.setAttribute('cy', y(vis[k].vals[i])); d.setAttribute('opacity', 1); });
    const rows = vis.map(s => ({ s, v: s.vals[i] })).sort((a, b) => b.v - a.v)
      .map(({ s, v }) => `<div><span><i style="background:${s.color}"></i>${s.label}</span><span>${eur(Math.round(v / 10) * 10)}${i ? ` <small>${pct(s.ret ? s.ret[i - 1] : 0, 1, true)}</small>` : ''}</span></div>`).join('');
    tipAt(tip, el.parentElement, x(i), Math.min(...vis.map(s => y(s.vals[i]))), `<b>${T('Fin', 'End')} ${xs[i]}</b>${rows}`);
  };
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
  hit.addEventListener('pointerleave', () => { tip.style.opacity = 0; xh.setAttribute('opacity', 0); dots.forEach(d => d.setAttribute('opacity', 0)); });
}

/* --------------------------------------------- marché : graphique interactif */
let mRange = 99, mBase = false;
const mOn = { oat: true, la: true, mort: true };
const RATE = { oat: { c: '#A6B8F5', fr: 'OAT 10 ans', en: '10-yr OAT' }, la: { c: '#8C96A1', fr: 'Livret A', en: 'Livret A' }, mort: { c: '#E39A62', fr: 'Crédit habitat', en: 'Mortgage rate' } };
const qT = q => +q.slice(0, 4) + (+q.slice(-1) - 1) / 4;
const qLbl = q => q.replace('-Q', LANG === 'en' ? ' Q' : ' T');
function market() {
  const all = D.ipla.map(d => ({ t: qT(d.q), v: d.v, q: d.q })), tEnd = all.at(-1).t;
  const t0 = mRange === 99 ? all[0].t : tEnd - mRange;
  const pts = all.filter(p => p.t >= t0 - 1e-6), base = pts[0].v;
  const val = p => mBase ? p.v / base * 100 : p.v;
  const hiP = pts.reduce((a, b) => b.v > a.v ? b : a), lastM = D.mortgage.at(-1);
  $('#m_l').textContent = T(`Indice ${fmt(pts.at(-1).v, 1)} au ${qLbl(pts.at(-1).q)}, soit ${pct(pts.at(-1).v / base - 1, 1, true)} depuis ${qLbl(pts[0].q)}. Taux des nouveaux crédits habitat : ${pct(lastM.v / 100, 2)} (${lastM.m.split('-').reverse().join('/')}).`,
    `Index at ${fmt(pts.at(-1).v, 1)} in ${qLbl(pts.at(-1).q)}, ${pct(pts.at(-1).v / base - 1, 1, true)} since ${qLbl(pts[0].q)}. Rate on new mortgages: ${pct(lastM.v / 100, 2)} (${lastM.m.split('-').reverse().join('/')}).`);
  $('#mtog').innerHTML = [[false, T('Niveau', 'Level')], [true, T('Base 100 en début de période', 'Rebased to 100')]]
    .map(([b, l]) => `<button type="button" class="chip" data-b="${b}" aria-pressed="${mBase === b}">${l}</button>`).join('');
  $$('#mtog .chip').forEach(c => c.addEventListener('click', () => { mBase = c.dataset.b === 'true'; market(); }));
  $('#rleg').innerHTML = Object.entries(RATE).map(([k, r]) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${mOn[k]}"><i style="background:${r.c}"></i>${T(r.fr, r.en)}</button>`).join('');
  $$('#rleg .chip').forEach(c => c.addEventListener('click', () => { mOn[c.dataset.k] = !mOn[c.dataset.k]; market(); }));

  /* graphique prix */
  const el = $('#chIpla'); el.innerHTML = '';
  const W = el.clientWidth || 800, H = el.clientHeight || 360, m = { l: 44, r: 18, t: 16, b: 26 };
  const vs = pts.map(val), lo = Math.min(...vs), hi = Math.max(...vs), pad = Math.max((hi - lo) * .1, 1);
  const x = t => m.l + (t - pts[0].t) / Math.max(tEnd - pts[0].t, .25) * (W - m.l - m.r), y = v => H - m.b - (v - (lo - pad)) / (hi - lo + 2 * pad) * (H - m.t - m.b);
  niceTicks(lo - pad, hi + pad, 4).forEach(v => { svg(el, 'line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'grid' }); svg(el, 'text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v)); });
  const span = tEnd - pts[0].t, step = span > 16 ? 4 : span > 8 ? 2 : 1;
  for (let yr = Math.ceil(pts[0].t); yr <= tEnd; yr++) if (yr % step === 0) svg(el, 'text', { x: x(yr), y: H - 6, 'text-anchor': 'middle' }, yr);
  const defs = svg(el, 'defs'), lg = svg(defs, 'linearGradient', { id: 'ga', x1: 0, y1: 0, x2: 0, y2: 1 });
  svg(lg, 'stop', { offset: 0, 'stop-color': '#74C9AE', 'stop-opacity': .14 }); svg(lg, 'stop', { offset: 1, 'stop-color': '#74C9AE', 'stop-opacity': 0 });
  const d = pts.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ',' + y(val(p)).toFixed(1)).join('');
  const area = svg(el, 'path', { d: d + `L${x(tEnd)},${H - m.b}L${x(pts[0].t)},${H - m.b}Z`, fill: 'url(#ga)', opacity: 0 });
  gsap.to(area, { opacity: 1, duration: RM ? 0 : .8, delay: RM ? 0 : .4 });
  drawIn(svg(el, 'path', { d, fill: 'none', stroke: '#74C9AE', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  const lp = pts.at(-1); svg(el, 'circle', { cx: x(lp.t), cy: y(val(lp)), r: 4, fill: '#74C9AE', stroke: '#101317', 'stroke-width': 2 });
  /* cote : écart entre le plus haut de la période et la dernière valeur */
  if (hiP !== lp && hiP.v - lp.v > .5) {
    const cx = Math.min(W - m.r - 4, x(lp.t) + 14), ya = y(val(hiP)), yb = y(val(lp));
    svg(el, 'line', { x1: x(hiP.t), x2: cx + 5, y1: ya, y2: ya, class: 'cote', 'stroke-dasharray': '2 3' });
    svg(el, 'line', { x1: cx, x2: cx, y1: ya, y2: yb, class: 'cote' });
    [ya, yb].forEach(yy => svg(el, 'line', { x1: cx - 5, x2: cx + 5, y1: yy, y2: yy, class: 'cote' }));
    svg(el, 'text', { x: cx + 5, y: ya - 8, 'text-anchor': 'end', class: 'cote' }, pct(lp.v / hiP.v - 1, 1, true) + T(' vs plus haut', ' vs high'));
  }

  /* graphique taux (une seule échelle, en %) */
  const o = $('#chOat'); o.innerHTML = '';
  const W2 = o.clientWidth || 800, H2 = o.clientHeight || 150, m2 = { l: 44, r: 18, t: 10, b: 24 };
  const X2 = t => m.l + (t - pts[0].t) / Math.max(tEnd - pts[0].t, .25) * (W2 - m.l - m.r);
  const rs = {
    oat: D.oat.map(p => ({ t: p.y + .5, v: p.v })), la: D.livret_a.map(p => ({ t: p.y + .5, v: p.v })),
    mort: D.mortgage.map(p => ({ t: +p.m.slice(0, 4) + (+p.m.slice(5) - .5) / 12, v: p.v }))
  };
  const inR = a => a.filter(p => p.t >= pts[0].t - .5 && p.t <= tEnd + .5);
  const visR = Object.keys(rs).filter(k => mOn[k]).flatMap(k => inR(rs[k]).map(p => p.v));
  const rhi = Math.max(1, ...visR) + .4, rlo = Math.min(0, ...visR);
  const Y2 = v => H2 - m2.b - (v - rlo) / (rhi - rlo) * (H2 - m2.t - m2.b);
  niceTicks(rlo, rhi, 3).forEach(v => { svg(o, 'line', { x1: m.l, x2: W2 - m.r, y1: Y2(v), y2: Y2(v), class: 'grid' }); svg(o, 'text', { x: m.l - 8, y: Y2(v) + 4, 'text-anchor': 'end' }, fmt(v) + ' %'); });
  const cp = svg(svg(o, 'defs'), 'clipPath', { id: 'clipRates' }); svg(cp, 'rect', { x: m.l, y: 0, width: W2 - m.l - m.r, height: H2 });
  const gR = svg(o, 'g', { 'clip-path': 'url(#clipRates)' });
  ['oat', 'la'].forEach(k => { if (!mOn[k]) return; const a = rs[k].filter(p => p.t >= pts[0].t - 1.5); if (a.length < 2) return;
    drawIn(svg(gR, 'path', { d: a.map((p, i) => (i ? 'L' : 'M') + X2(p.t).toFixed(1) + ',' + Y2(p.v).toFixed(1)).join(''), fill: 'none', stroke: RATE[k].c, 'stroke-width': 2, 'stroke-linejoin': 'round' })); });
  if (mOn.mort) inR(rs.mort).forEach(p => svg(gR, 'circle', { cx: X2(p.t), cy: Y2(p.v), r: 3.5, fill: RATE.mort.c, stroke: '#101317', 'stroke-width': 1.5 }));

  /* survol synchronisé */
  const tip = $('#mtip');
  const xh = svg(el, 'line', { class: 'xh', y1: m.t, y2: H - m.b, opacity: 0 }), dot = svg(el, 'circle', { r: 5, fill: '#101317', stroke: '#74C9AE', 'stroke-width': 2.5, opacity: 0 });
  const xh2 = svg(o, 'line', { class: 'xh', y1: m2.t, y2: H2 - m2.b, opacity: 0 });
  const near = (a, t) => a.reduce((b, p) => Math.abs(p.t - t) < Math.abs(b.t - t) ? p : b);
  const show = px => {
    const t = pts[0].t + (px - m.l) / (W - m.l - m.r) * (tEnd - pts[0].t), p = near(pts, t), i = all.indexOf(p);
    [xh, xh2].forEach(l => { l.setAttribute('x1', x(p.t)); l.setAttribute('x2', x(p.t)); l.setAttribute('opacity', 1); });
    dot.setAttribute('cx', x(p.t)); dot.setAttribute('cy', y(val(p))); dot.setAttribute('opacity', 1);
    const yoy = i >= 4 ? p.v / all[i - 4].v - 1 : null, yr = Math.floor(p.t);
    const rate = k => { const a = rs[k].filter(r => Math.abs(r.t - p.t) <= (k === 'mort' ? .25 : .5)); return a.length ? fmt(a[0].v, 2) + ' %' : null; };
    const rows = [[T('Indice', 'Index'), fmt(p.v, 1), '#74C9AE']];
    if (mBase) rows.push([T('Base 100', 'Rebased'), fmt(val(p), 1), '#74C9AE']);
    if (yoy != null) rows.push([T('Sur 1 an', '1-yr change'), pct(yoy, 1, true), '#74C9AE']);
    Object.keys(RATE).forEach(k => { const v = mOn[k] && rate(k); if (v) rows.push([T(RATE[k].fr, RATE[k].en) + (k === 'mort' ? '' : ` ${yr}`), v, RATE[k].c]); });
    tipAt(tip, el.parentElement, x(p.t), y(val(p)), `<b>${qLbl(p.q)}</b>` + rows.map(([l, v, c]) => `<div><span><i style="background:${c}"></i>${l}</span><span>${v}</span></div>`).join(''));
  };
  const hide = () => { tip.style.opacity = 0; [xh, xh2, dot].forEach(n => n.setAttribute('opacity', 0)); };
  [[el, W], [o, W2]].forEach(([s]) => { const hit = svg(s, 'rect', { x: m.l, y: 0, width: (s === el ? W : W2) - m.l - m.r, height: s === el ? H : H2, fill: 'transparent' });
    const mv = e => show(e.clientX - s.getBoundingClientRect().left); hit.addEventListener('pointermove', mv); hit.addEventListener('pointerdown', mv); hit.addEventListener('pointerleave', hide); });
}
$$('#range button').forEach(b => b.addEventListener('click', () => { mRange = +b.dataset.r; $$('#range button').forEach(x => x.setAttribute('aria-pressed', x === b)); market(); }));

/* ------------------------------------------------------- carte 3D */
const FRANCE = [[2.37,51.05],[1.62,50.95],[1.58,50.4],[1.38,50.07],[.2,49.7],[.1,49.45],[-.25,49.3],[-1.1,49.36],[-1.27,49.69],[-1.94,49.72],[-1.6,49.2],[-1.4,48.65],[-2.2,48.6],[-3,48.8],[-4,48.72],[-4.77,48.5],[-4.3,48.1],[-4.7,47.98],[-4.2,47.8],[-3,47.5],[-2.2,47.2],[-2.15,46.9],[-1.8,46.5],[-1.15,46.15],[-1.25,45.7],[-1.05,45.5],[-1.2,44.6],[-1.45,43.6],[-1.78,43.37],[-1.4,43.2],[-.7,42.85],[.7,42.85],[1.5,42.45],[2.6,42.35],[3.15,42.45],[3.05,43],[3.5,43.28],[4.2,43.45],[4.85,43.35],[5.35,43.21],[6,43.1],[6.65,43.18],[7,43.55],[7.5,43.78],[7.65,44.15],[6.9,44.4],[6.95,45],[6.8,45.8],[6.15,46.15],[6.1,46.6],[6.95,47.25],[7.55,47.55],[7.6,48],[7.8,48.6],[8.2,48.97],[7.45,49.17],[6.75,49.15],[6.35,49.47],[5.8,49.55],[5.3,49.65],[4.85,50.15],[4.2,49.98],[3.6,50.4],[3.15,50.78],[2.55,51.08]];
let mapApi = null;
const priceShade = () => { const pmin = Math.min(...D.cities.map(c => c.price)), pmax = Math.max(...D.cities.map(c => c.price)); return c => Math.pow((c.price - pmin) / (pmax - pmin), .55); };
function cityTip(c) { return `<b>${c.name}</b><span>${T('Rendement brut', 'Gross yield')} ${pct(c.gross, 1)}<br>${fmt(c.price)} €/m² · ${T('loyer', 'rent')} ${fmt(c.rent, 1)} €/m²</span>`; }
function map2d() {
  const cv = $('#map'), box = cv.parentElement, tip = $('#tip'), sh = priceShade();
  const k = 60, cosl = Math.cos(46.5 * Math.PI / 180), P = (lo, la) => [(lo + 5.2) * cosl * k, (51.3 - la) * k];
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 600 600'); s.setAttribute('class', 'map2d'); s.setAttribute('role', 'img');
  svg(s, 'polygon', { points: FRANCE.map(([lo, la]) => P(lo, la).map(n => n.toFixed(1)).join(',')).join(' '), fill: '#1D2228', stroke: '#74C9AE', 'stroke-width': 1.2 });
  D.cities.forEach(c => { const [x, y] = P(c.lon, c.lat), h = c.gross * 260, t = sh(c);
    const g = svg(s, 'g', { style: 'cursor:pointer' });
    svg(g, 'rect', { x: x - 4, y: y - h, width: 8, height: h, fill: `rgb(${213 - t * 139},${218 - t * 136},${223 - t * 132})`, stroke: '#101317', 'stroke-width': .5 });
    g.addEventListener('pointerenter', () => { tip.innerHTML = cityTip(c); const r = box.getBoundingClientRect(), sr = s.getBoundingClientRect(); tip.style.left = Math.min(x / 600 * sr.width + 12, r.width - 190) + 'px'; tip.style.top = ((y - h) / 600 * sr.height) + 'px'; tip.style.opacity = 1; });
    g.addEventListener('pointerleave', () => tip.style.opacity = 0); g.addEventListener('click', () => selectCity(c.code, true)); });
  cv.replaceWith(s);
}
function map3d() {
  if (!window.THREE) return map2d();
  try { const t = document.createElement('canvas'); if (!(t.getContext('webgl') || t.getContext('experimental-webgl'))) return map2d(); } catch (e) { return map2d(); }
  const cv = $('#map'), tip = $('#tip'), sh = priceShade();
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(32, 1, .1, 200);
  S.environment = studioEnv();
  S.add(new THREE.HemisphereLight(0xdfe6ec, 0x0c0f12, .3));
  const rimM = new THREE.DirectionalLight(0xbfe9dc, .45); rimM.position.set(-8, 6, -9); S.add(rimM);
  const dl = new THREE.DirectionalLight(0xfff4e6, 1.3); dl.position.set(5, 14, 8); dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048);
  Object.assign(dl.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); dl.shadow.radius = 5; S.add(dl);
  const k = 1.05, cosl = Math.cos(46.5 * Math.PI / 180), P = (lon, lat) => [(lon - 2.6) * cosl * k, -(lat - 46.6) * k];
  const shape = new THREE.Shape(); FRANCE.forEach(([lo, la], i) => { const [x, z] = P(lo, la); i ? shape.lineTo(x, -z) : shape.moveTo(x, -z); });
  const land = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .14, bevelEnabled: false }), [new THREE.MeshStandardMaterial({ color: 0x05070A, metalness: .25, roughness: .85, envMapIntensity: .15 }), new THREE.MeshStandardMaterial({ color: 0x05070A, metalness: .25, roughness: .85, envMapIntensity: .15 })]);
  land.rotation.x = -Math.PI / 2; land.receiveShadow = true; S.add(land);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ShapeGeometry(shape)), new THREE.LineBasicMaterial({ color: 0x74C9AE, transparent: true, opacity: .55 }));
  edge.rotation.x = -Math.PI / 2; edge.position.y = .145; S.add(edge);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .35 })); catcher.rotation.x = -Math.PI / 2; catcher.position.y = -.01; catcher.receiveShadow = true; S.add(catcher);
  const cA = new THREE.Color(0xD5DADF), cB = new THREE.Color(0x1A1F24);
  const plots = D.cities.map(c => {
    const [x, z] = P(c.lon, c.lat), col = cA.clone().lerp(cB, sh(c));
    const m = new THREE.Mesh(new THREE.BoxGeometry(.26, 1, .26), new THREE.MeshStandardMaterial({ color: col, metalness: .55, roughness: .3 }));
    m.castShadow = true; m.position.set(x, .14, z); m.scale.y = .001; m.userData = { c, h: c.gross * 34 }; S.add(m);
    const ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.27, 1, .27)), new THREE.LineBasicMaterial({ color: 0x74C9AE, transparent: true, opacity: 0 }));
    m.add(ring); m.userData.ring = ring;
    return m;
  });
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(cv); size();
  let az = .3, el = 1.0, dist = 19.5, drag = false, moved = 0, lx = 0, ly = 0, grown = RM ? 1 : 0, started = false, hov = null, sel = null;
  const place = () => { const d = dist / Math.min(1, Math.sqrt(C.aspect)); C.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); C.lookAt(0, .6, .3); };
  cv.addEventListener('pointerdown', e => { drag = true; moved = 0; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointerup', () => drag = false);
  const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
  const showTip = (c, x, y, W) => { tip.innerHTML = cityTip(c); tip.style.left = Math.min(Math.max(x + 14, 6), W - 196) + 'px'; tip.style.top = Math.max(6, y + 14) + 'px'; tip.style.opacity = 1; };
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    if (drag) { moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); az -= (e.clientX - lx) * .006; el = Math.min(1.35, Math.max(.4, el + (e.clientY - ly) * .004)); lx = e.clientX; ly = e.clientY; }
    mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mv, C); const hit = ray.intersectObjects(plots)[0]; hov = hit ? hit.object : null; cv.style.cursor = hov ? 'pointer' : 'grab';
    if (hov) showTip(hov.userData.c, e.clientX - r.left, e.clientY - r.top, r.width);
  });
  cv.addEventListener('pointerleave', () => { hov = null; });
  cv.addEventListener('click', () => { if (hov && moved < 6) selectCity(hov.userData.c.code, true); });
  let visible = true, warm = 0;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !started) { started = true; const t0 = performance.now(); const g = () => { grown = RM ? 1 : Math.min(1, (performance.now() - t0) / 1800); if (grown < 1) requestAnimationFrame(g); }; g(); } }, { threshold: .25 }).observe(cv);
  const vv = new THREE.Vector3();
  const loop = () => {
    if (visible || warm < 90) {
      warm++;
      if (!drag && !RM && !hov) az += .0009;
      place();
      plots.forEach((m, i) => {
        const g = 1 - Math.pow(1 - Math.min(1, Math.max(0, grown * 1.7 - i * .035)), 4), h = m.userData.h * g + .001;
        m.scale.y = h; m.position.y = .14 + h / 2;
        const on = m.userData.c.code === sel || m === hov; m.userData.ring.material.opacity += ((on ? 1 : 0) - m.userData.ring.material.opacity) * .2;
      });
      R.render(S, C);
      if (!hov && sel) { const m = plots.find(p => p.userData.c.code === sel); vv.set(m.position.x, m.position.y + m.scale.y / 2, m.position.z).project(C);
        showTip(m.userData.c, (vv.x + 1) / 2 * cv.clientWidth, (1 - vv.y) / 2 * cv.clientHeight - 70, cv.clientWidth); }
      else if (!hov) tip.style.opacity = 0;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  mapApi = { select: code => sel = code };
}

/* ------------------------------------------------------- classement */
let sortKey = 'gross', sortDir = -1;
function ranking() {
  const list = [...D.cities].sort((a, b) => sortDir * (sortKey === 'name' ? a.name.localeCompare(b.name, 'fr') : a[sortKey] - b[sortKey]));
  const gmax = Math.max(...D.cities.map(c => c.gross)), cur = $('#city').value;
  $('#rows').innerHTML = list.map((c, i) => `<tr data-code="${c.code}" aria-selected="${c.code === cur}" tabindex="0">
    <td class="rk">${i + 1}</td><td class="nm">${c.name}</td><td class="r m">${fmt(c.price)}</td><td class="r m hide-s">${fmt(c.rent, 1)}</td>
    <td><div class="cote-cell"><span class="cote" data-w="${(c.gross / gmax * 100).toFixed(1)}"></span><b>${pct(c.gross, 1)}</b></div></td>
    <td class="r m hide-s">${pct(c.chg, 1, true)}</td></tr>`).join('');
  requestAnimationFrame(() => $$('#rows .cote').forEach(b => b.style.width = b.dataset.w + '%'));
  $$('#rows tr').forEach(r => { r.addEventListener('click', () => selectCity(r.dataset.code, true)); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectCity(r.dataset.code, true); } }); });
  $$('.rank th[data-k]').forEach(th => th.dataset.k === sortKey ? th.setAttribute('aria-sort', sortDir < 0 ? 'descending' : 'ascending') : th.removeAttribute('aria-sort'));
}
$$('.rank th[data-k] button').forEach(b => b.addEventListener('click', () => { const k = b.parentElement.dataset.k; if (k === sortKey) sortDir *= -1; else { sortKey = k; sortDir = k === 'name' ? 1 : -1; } ranking(); }));

/* ------------------------------------------------------- simulateur */
const DPE_COL = { A: '#2fa36b', B: '#57b45a', C: '#a3c94a', D: '#f2e24b', E: '#f0b13d', F: '#e8793a', G: '#d8443a' };
const BAN = { G: 2025, F: 2028, E: 2034 };
let dpe = 'D', scen = 'hist';
function scenarios() {
  const q4 = y => D.ipla.find(d => d.q === y + '-Q4').v;
  const rec = Math.pow(q4(2025) / q4(2015), 1 / 10) - 1;
  return { hist: { mu: D.price_growth.mu, l: T(`Historique 2001-2025 (${pct(D.price_growth.mu, 1, true)}/an)`, `History 2001-2025 (${pct(D.price_growth.mu, 1, true)}/yr)`) },
           rec: { mu: rec, l: T(`Décennie 2015-2025 (${pct(rec, 1, true)}/an)`, `Decade 2015-2025 (${pct(rec, 1, true)}/yr)`) },
           flat: { mu: 0, l: T('Stagnation (0 %/an)', 'Flat (0%/yr)') },
           down: { mu: -.01, l: T('Baisse lente (−1 %/an)', 'Slow decline (−1%/yr)') } };
}
function simSetup() {
  const sel = $('#city');
  sel.innerHTML = [...D.cities].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(c => `<option value="${c.code}">${c.name}</option>`).join('');
  const sc = scenarios(); $('#scen').innerHTML = Object.entries(sc).map(([k, v]) => `<option value="${k}">${v.l}</option>`).join(''); $('#scen').value = scen;
  $('#dpe').innerHTML = Object.keys(DPE_COL).map(k => `<button type="button" aria-pressed="${k === dpe}" style="--c:${DPE_COL[k]}" data-k="${k}">${k}</button>`).join('');
  $$('#dpe button').forEach(b => b.addEventListener('click', () => { dpe = b.dataset.k; $$('#dpe button').forEach(x => x.setAttribute('aria-pressed', x === b)); prefill(); }));
}
function prefill() {
  const c = D.cities.find(x => x.code === $('#city').value), s = +$('#surf').value;
  const haircut = dpe === 'G' ? D.green.apt.G / 100 : 0;
  $('#price').value = fmt(Math.round(c.price * s * (1 + haircut) / 1000) * 1000);
  $('#rent').value = Math.round(c.rent * s / 10) * 10;
  $('#down').value = Math.round(numv('#price') * .2 / 1000) * 1000;
  compute();
}
function selectCity(code, go) {
  $('#city').value = code; mapApi && mapApi.select(code);
  $$('#rows tr').forEach(r => r.setAttribute('aria-selected', r.dataset.code === code));
  prefill();
  if (go) $('#simulateur').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
}
function params() {
  const Y0 = new Date().getFullYear();
  const p = { price: numv('#price'), rent: +$('#rent').value || 0, notary: .075, works: +$('#works').value, down: +$('#down').value,
    rate: +$('#rate').value / 100, years: +$('#years').value, insurance: .003, charges: +$('#charges').value || 0, tax: +$('#tax').value || 0,
    vacancy: +$('#vac').value, mgmt: 0, rent_growth: .015, resale_fees: .05, horizon: +$('#horizon').value, ban: 0, resaleHaircut: 0 };
  const renovated = p.works > 0;
  if (BAN[dpe] && !renovated) p.ban = Math.max(1, BAN[dpe] - Y0); // année 1 = année prochaine
  // prix d'achat G = prix D × (1 − 12 %) ; rénové en D, il se revend au prix d'un D
  if (dpe === 'G' && renovated) p.resaleHaircut = 1 - 1 / (1 + D.green.apt.G / 100);
  return { p, Y0, renovated };
}
let mcTimer;
function compute() {
  const { p, Y0, renovated } = params();
  $('#o_surf').textContent = $('#surf').value + ' m²';
  $('#o_works').textContent = eur(+$('#works').value);
  $('#o_down').textContent = eur(p.down);
  $('#o_rate').textContent = pct(p.rate, 2);
  $('#o_years').textContent = p.years + T(' ans', ' yrs');
  $('#o_hor').textContent = p.horizon + T(' ans', ' yrs');
  $('#o_vac').textContent = fmt(p.vacancy, 1) + T(' mois/an', ' mo/yr');
  if (!p.price) return;
  const mu = scenarios()[scen].mu;
  const r = F.flows(p, Array(p.horizon).fill(mu));
  const gross = p.rent * 12 / p.price;
  const net = (p.rent * 12 * (12 - p.vacancy) / 12 - p.charges - p.tax) / (p.price * (1 + p.notary) + p.works);
  const cf1 = r.rows[0].cf / 12, irr = F.irr(r.out);
  $('#r_gross').textContent = pct(gross, 2);
  $('#r_net').textContent = pct(net, 2);
  $('#r_cf').textContent = (cf1 > 0 ? '+' : '') + eur(cf1);
  $('#r_cf').style.color = cf1 >= 0 ? 'var(--vdg)' : 'var(--minium)';
  $('#r_irr').textContent = isNaN(irr) ? '—' : pct(irr, 1);
  // alerte DPE
  const al = $('#dpeAlert');
  if (BAN[dpe] && !renovated && BAN[dpe] <= Y0 + p.horizon) {
    al.className = 'alert warn show';
    al.textContent = T(`Classe ${dpe} : interdiction de louer à partir de ${BAN[dpe]} (bail signé ou renouvelé). Sans travaux, les loyers tombent à zéro dès l'année ${p.ban} du projet.${dpe === 'G' ? ' Le prix d\'achat intègre déjà la décote « valeur verte » de ' + D.green.apt.G + ' %.' : ''} Ajoutez un budget travaux pour viser la classe D.`,
      `Class ${dpe}: letting banned from ${BAN[dpe]} (new or renewed leases). Without works, rent drops to zero from year ${p.ban} of the project.${dpe === 'G' ? ' The purchase price already includes the ' + D.green.apt.G + '% green-value discount.' : ''} Add a works budget to reach class D.`);
  } else if (BAN[dpe] && renovated) {
    al.className = 'alert ok show';
    al.textContent = T(`Travaux de ${eur(p.works)} : hypothèse d'une remise à niveau en classe D, les loyers continuent.${dpe === 'G' ? ' À la revente, la décote de ' + D.green.apt.G + ' % disparaît.' : ''}`,
      `${eur(p.works)} of works: assumed upgrade to class D, rent keeps flowing.${dpe === 'G' ? ' At resale the ' + D.green.apt.G + '% discount disappears.' : ''}`);
  } else al.className = 'alert';
  cfChart(r, p, Y0);
  clearTimeout(mcTimer); mcTimer = setTimeout(() => monteCarlo(p, mu), 120);
}
function cfChart(r, p, Y0) {
  const el = $('#chCF'); el.innerHTML = '';
  const W = el.clientWidth || 600, H = el.clientHeight || 230, m = { l: 52, r: 10, t: 30, b: 24 };
  const vals = r.rows.map(x => x.cf), lo = Math.min(0, ...vals), hi = Math.max(0, ...vals, 1);
  const span = (hi - lo) || 1, y = v => m.t + (hi - v) / span * (H - m.t - m.b), bw = (W - m.l - m.r) / vals.length;
  [lo, 0, hi].forEach(v => { svg(el, 'line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'grid' }); svg(el, 'text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, fmt(Math.round(v / 100) * 100)); });
  vals.forEach((v, i) => {
    const x = m.l + i * bw + bw * .18, w = bw * .64;
    const rc = svg(el, 'rect', { x, width: w, y: y(0), height: 0, fill: v >= 0 ? '#74C9AE' : '#FF8A66', opacity: .88 });
    gsap.to(rc, { attr: { y: Math.min(y(v), y(0)), height: Math.abs(y(v) - y(0)) }, duration: RM ? 0 : .6, delay: RM ? 0 : i * .02, ease: 'power2.out' });
    const ev = Math.ceil(vals.length / (W < 520 ? 4 : 8)), lastI = i === vals.length - 1;
    if (lastI || (i % ev === 0 && vals.length - 1 - i >= ev * .6)) svg(el, 'text', { x: x + w / 2, y: H - 6, 'text-anchor': 'middle' }, Y0 + i + 1);
  });
  const lx = m.l + (vals.length - 1) * bw + bw / 2;
  svg(el, 'text', { x: W - m.r, y: 12, 'text-anchor': 'end', class: 'end', style: 'fill:var(--vdg)' }, T('+ revente nette ', '+ net sale ') + eur(r.sale));
}
function monteCarlo(p, mu) {
  const r = rng(2024), sig = D.price_growth.sigma, N = 2000, res = [];
  for (let i = 0; i < N; i++) { const g = Array.from({ length: p.horizon }, () => mu + sig * gauss(r)); const v = F.irr(F.flows(p, g).out); if (!isNaN(v)) res.push(v); }
  const el = $('#chMC'); el.innerHTML = '';
  if (res.length < 50) { $('#mcText').textContent = T('Le TRI n\'est pas défini pour ces paramètres (apport nul ou flux toujours négatifs).', 'IRR is undefined for these inputs (no equity or always-negative flows).'); return; }
  const p5 = qtile(res, .05), p50 = qtile(res, .5), p95 = qtile(res, .95), neg = res.filter(v => v < 0).length / res.length;
  $('#mcText').textContent = T(`Prix tirés au hasard autour du scénario choisi, avec la volatilité historique de l'indice (${pct(sig, 1)}/an). TRI médian ${pct(p50, 1)} ; 90 % des cas entre ${pct(p5, 1)} et ${pct(p95, 1)} ; probabilité de perdre de l'argent : ${pct(neg, 0)}.`,
    `Prices drawn at random around the chosen scenario, with the index's historical volatility (${pct(sig, 1)}/yr). Median IRR ${pct(p50, 1)}; 90% of outcomes between ${pct(p5, 1)} and ${pct(p95, 1)}; probability of losing money: ${pct(neg, 0)}.`);
  const W = el.clientWidth || 600, H = el.clientHeight || 200, m = { l: 10, r: 10, t: 22, b: 24 };
  const lo = qtile(res, .005), hi = qtile(res, .995), nb = 40, bins = Array(nb).fill(0);
  res.forEach(v => { const k = Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / (hi - lo) * nb))); bins[k]++; });
  const mx = Math.max(...bins), bw = (W - m.l - m.r) / nb, x = v => m.l + (v - lo) / (hi - lo) * (W - m.l - m.r);
  bins.forEach((b, i) => {
    const mid = lo + (i + .5) * (hi - lo) / nb, h = b / mx * (H - m.t - m.b);
    const rc = svg(el, 'rect', { x: m.l + i * bw + 1, width: bw - 2, y: H - m.b, height: 0, fill: mid < 0 ? '#FF8A66' : (mid >= p5 && mid <= p95 ? '#74C9AE' : '#4A525B') });
    gsap.to(rc, { attr: { y: H - m.b - h, height: h }, duration: RM ? 0 : .5, delay: RM ? 0 : i * .008 });
  });
  [[p5, 'P5'], [p50, T('médiane', 'median')], [p95, 'P95']].forEach(([v, l]) => { svg(el, 'line', { x1: x(v), x2: x(v), y1: m.t, y2: H - m.b, stroke: '#8C96A1', 'stroke-dasharray': '2 3', opacity: .7 }); svg(el, 'text', { x: x(v), y: l === 'P5' || l === 'P95' ? H - 6 : m.t - 2, 'text-anchor': 'middle', class: 'end' }, `${l} ${pct(v, 1)}`); });
  if (lo < 0 && hi > 0) svg(el, 'line', { x1: x(0), x2: x(0), y1: m.t, y2: H - m.b, stroke: '#FF8A66', opacity: .9 });
}
['#price', '#rent', '#works', '#down', '#rate', '#years', '#horizon', '#charges', '#tax', '#vac'].forEach(s => $(s).addEventListener('input', compute));
/* le prix se saisit librement et se reformate (201 000) en quittant le champ */
$('#price').addEventListener('change', e => { const v = numv('#price'); if (v) e.target.value = fmt(v); });
$('#surf').addEventListener('input', prefill);
$('#city').addEventListener('change', () => selectCity($('#city').value, false));
$('#scen').addEventListener('change', () => { scen = $('#scen').value; compute(); });

/* -------------------------------------------------- statistiques */
const ST = {
  cagr: r => Math.pow(r.reduce((p, x) => p * (1 + x), 1), 1 / r.length) - 1,
  vol: r => { const m = r.reduce((a, b) => a + b, 0) / r.length; return Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)); },
  corr: (a, b) => { const ma = a.reduce((s, x) => s + x, 0) / a.length, mb = b.reduce((s, x) => s + x, 0) / b.length; let n = 0, da = 0, db = 0; a.forEach((x, i) => { n += (x - ma) * (b[i] - mb); da += (x - ma) ** 2; db += (b[i] - mb) ** 2; }); return n / Math.sqrt(da * db); },
  grow: r => { let v = 10000; return [10000, ...r.map(x => v *= 1 + x)]; }
};
const COL = { immo: '#74C9AE', act: '#A6B8F5', liv: '#8C96A1', log: '#E39A62', off: '#5FA8D3', ret: '#D58AB8' };
const fact = (l, v) => `<li><span>${l}</span><b>${v}</b></li>`;

/* -------------------------------------------------- comparaison */
function comparison() {
  const C = D.comparison, cols = [COL.immo, COL.act, COL.liv];
  const labels = [T('Immobilier résidentiel', 'Residential real estate'), T('Actions françaises (CAC 40 GR)', 'French equities (CAC 40 GR)'), 'Livret A'];
  $('#cmpTable').innerHTML = `<thead><tr><th scope="col">${T('Actif', 'Asset')}</th><th scope="col">${T('Par an', 'Per year')}</th><th scope="col">${T('Volatilité', 'Volatility')}</th><th scope="col">Sharpe</th><th scope="col">${T('Pire année', 'Worst year')}</th></tr></thead><tbody>`
    + C.assets.map((a, i) => `<tr><td><span class="sw" style="background:${cols[i]}"></span>${labels[i]}</td><td data-l="${T('Par an', 'Per year')}">${pct(a.cagr, 1)}</td><td data-l="${T('Volatilité', 'Volatility')}">${pct(a.vol, 1)}</td><td data-l="Sharpe">${a.sharpe == null ? '—' : fmt(a.sharpe, 2)}</td><td data-l="${T('Pire année', 'Worst year')}">${pct(a.worst, 1, true)}</td></tr>`).join('') + '</tbody>';
  const xs = [2008, ...C.years];
  growthChart($('#chCmp'), xs, C.assets.map((a, i) => ({ label: labels[i], color: cols[i], vals: ST.grow(a.series), ret: a.series })));
  $('#cmpIns').innerHTML = [
    fact(T('Corrélation annuelle immobilier / CAC 40 GR', 'Annual correlation, real estate / CAC 40 GR'), fmt(C.corr_resid_cac, 2)),
    fact(T('Rendement locatif net retenu (hypothèse)', 'Net rental yield used (assumption)'), pct(C.net_yield_hyp, 1)),
    fact(T('SCPI 2025 · taux de distribution (ASPIM)', 'SCPIs 2025 · distribution rate (ASPIM)'), pct(D.scpi.td[2025] / 100, 2)),
    fact(T('SCPI 2025 · performance globale (ASPIM)', 'SCPIs 2025 · total return (ASPIM)'), pct(D.scpi.pga[2025] / 100, 1, true))
  ].join('');
  $('#c_l').textContent = T(`Rendements annuels 2009-2025. Immobilier : variation de l'indice Notaires-Insee + rendement locatif net estimé à ${pct(C.net_yield_hyp, 1)} (rendement brut médian des 20 villes, moins 30 % de charges, taxe et vacance) ; actions : CAC 40 dividendes réinvestis ; sans risque : Livret A.`,
    `Annual returns 2009-2025. Real estate: Notaires-Insee index change + net rental yield estimated at ${pct(C.net_yield_hyp, 1)} (median gross yield of the 20 cities, less 30% for charges, tax and vacancy); equities: CAC 40 gross return; risk-free: Livret A.`);
}

/* -------------------------------------------------- SIIC */
let qFrom = 2009, qLog = true;
const qOn = { resid: true, LOG: true, OFF: true, RET: true, CAC: false };
function siic() {
  const Q = D.siic, yrs = Q.years, cac = D.comparison.assets[1].series;
  const defs = [
    { k: 'resid', c: COL.immo, name: T('Résidentiel direct', 'Direct residential'), sec: T('Notaires-Insee + loyers nets', 'Notaires-Insee + net rents'), r: Q.resid.series },
    { k: 'LOG', c: COL.log, name: T('Logistique', 'Logistics'), sec: T(`indice SIIC, ${Q.lines.LOG.n} foncières`, `SIIC index, ${Q.lines.LOG.n} companies`), r: Q.lines.LOG.series },
    { k: 'OFF', c: COL.off, name: T('Bureaux', 'Offices'), sec: T(`indice SIIC, ${Q.lines.OFF.n} foncières`, `SIIC index, ${Q.lines.OFF.n} companies`), r: Q.lines.OFF.series },
    { k: 'RET', c: COL.ret, name: T('Commerces', 'Retail'), sec: T(`indice SIIC, ${Q.lines.RET.n} foncières`, `SIIC index, ${Q.lines.RET.n} companies`), r: Q.lines.RET.series },
    { k: 'CAC', c: COL.liv, name: 'CAC 40 GR', sec: T('actions françaises', 'French equities'), r: cac, dash: '5 4' }
  ];
  const i0 = yrs.indexOf(qFrom), sl = r => r.slice(i0);
  $('#qTable').innerHTML = `<thead><tr><th scope="col">${T('Série', 'Series')}</th><th scope="col">${T('Par an', 'Per year')}</th><th scope="col">${T('Volatilité', 'Volatility')}</th><th scope="col">${T('Pire', 'Worst')}</th><th scope="col">${T('Meilleure', 'Best')}</th></tr></thead><tbody>`
    + defs.map(d => { const r = sl(d.r); return `<tr><td><label><input type="checkbox" data-k="${d.k}" ${qOn[d.k] ? 'checked' : ''}><span class="sw" style="background:${d.c}"></span>${d.name}</label><small>${d.sec}</small></td><td data-l="${T('Par an', 'Per year')}">${pct(ST.cagr(r), 1)}</td><td data-l="${T('Volatilité', 'Volatility')}">${pct(ST.vol(r), 1)}</td><td data-l="${T('Pire', 'Worst')}">${pct(Math.min(...r), 1, true)}</td><td data-l="${T('Meilleure', 'Best')}">${pct(Math.max(...r), 1, true)}</td></tr>`; }).join('') + '</tbody>';
  $$('#qTable input').forEach(b => b.addEventListener('change', () => { qOn[b.dataset.k] = b.checked; if (!Object.values(qOn).some(Boolean)) qOn[b.dataset.k] = true; siic(); }));
  const xs = [qFrom - 1, ...yrs.slice(i0)];
  growthChart($('#chQ'), xs, defs.filter(d => qOn[d.k]).map(d => ({ label: d.name, color: d.c, dash: d.dash, vals: ST.grow(sl(d.r)), ret: sl(d.r) })), { log: qLog });
  $('#qLeg').innerHTML = `<button type="button" class="chip" data-k="log" aria-pressed="${qLog}">${T('Échelle logarithmique', 'Log scale')}</button>`;
  $$('#qLeg .chip').forEach(c => c.addEventListener('click', () => { qLog = !qLog; siic(); }));
  const basket = sl(Q.resid.series).map((_, i) => (sl(Q.lines.LOG.series)[i] + sl(Q.lines.OFF.series)[i] + sl(Q.lines.RET.series)[i]) / 3);
  $('#qFacts').innerHTML = [
    fact(T('Corrélation annuelle panier SIIC* / résidentiel direct', 'Annual correlation, SIIC basket* / direct residential'), fmt(ST.corr(basket, sl(Q.resid.series)), 2)),
    fact(T('Corrélation annuelle panier SIIC* / CAC 40 GR', 'Annual correlation, SIIC basket* / CAC 40 GR'), fmt(ST.corr(basket, sl(cac)), 2)),
    fact(T('Volatilité du panier SIIC*', 'SIIC basket* volatility'), pct(ST.vol(basket), 1)),
    fact(T('Rendement annuel du panier SIIC*', 'SIIC basket* annual return'), pct(ST.cagr(basket), 1)),
    `<li class="fn">${T('* Moyenne des trois indices sectoriels. Chaque indice sectoriel est une moyenne équipondérée, rééquilibrée chaque année, des rendements totaux de plusieurs foncières cotées (liste dans « Méthode »). Cours de bourse : plus volatils que l\'indice résidentiel, qui repose sur des transactions. Données historiques, pas un conseil en investissement.', '* Average of the three sector indices. Each sector index is an equal-weighted, yearly rebalanced average of the total returns of several listed property companies (list under "Method"). Share prices are more volatile than the transaction-based residential index. Historical data, not investment advice.')}</li>`
  ].join('');
}
$$('#qrange button').forEach(b => b.addEventListener('click', () => { qFrom = +b.dataset.from; $$('#qrange button').forEach(x => x.setAttribute('aria-pressed', x === b)); siic(); }));

/* ------------------------------------------------------------ DPE */
function timeline() {
  const el = $('#tl'); el.innerHTML = '';
  const W = el.clientWidth || 520, m = 24, y0 = 2022, y1 = 2035, X = y => m + (y - y0) / (y1 - y0) * (W - 2 * m), ay = 56;
  const steps = [[2023, T('« G+ » > 450 kWh/m²/an', '"G+" > 450 kWh/m²/yr'), 'G'], [2025, T('Classe G', 'Class G'), 'G'], [2028, T('Classe F', 'Class F'), 'F'], [2034, T('Classe E', 'Class E'), 'E']];
  svg(el, 'line', { x1: m, x2: W - m, y1: ay, y2: ay, stroke: '#8C96A1', 'stroke-width': 1 });
  for (let y = y0; y <= y1; y++) svg(el, 'line', { x1: X(y), x2: X(y), y1: ay - 3, y2: ay + 3, stroke: '#8C96A1', 'stroke-width': .8 });
  const now = new Date().getFullYear() + (new Date().getMonth() + .5) / 12;
  svg(el, 'line', { x1: X(now), x2: X(now), y1: ay - 8, y2: ay + 10, stroke: '#FF8A66', 'stroke-width': 1, 'stroke-dasharray': '2 2' });
  svg(el, 'text', { x: X(now), y: ay + 23, 'text-anchor': 'middle', class: 'k', style: 'fill:#FF8A66' }, T('aujourd\'hui', 'today'));
  steps.forEach(([y, lab, k], i) => {
    const x = X(y), ty = ay + 46, ly = ty + [18, 34, W < 460 ? 50 : 18, 34][i];
    svg(el, 'line', { x1: x, x2: x, y1: ay - 10, y2: ay + 10, stroke: '#8C96A1', 'stroke-width': 1.5 });
    svg(el, 'rect', { x: x - 12, y: ay - 38, width: 24, height: 24, fill: DPE_COL[k] });
    svg(el, 'text', { x, y: ay - 20.5, 'text-anchor': 'middle', style: 'font-weight:800;font-family:var(--f);font-size:16px' }, k);
    svg(el, 'text', { x, y: ty, 'text-anchor': 'middle', class: 'y', style: W < 460 ? 'font-size:12px' : '' }, y);
    const tt = svg(el, 'text', { x, y: ly, 'text-anchor': 'middle', class: 'k' }, lab);
    if (i === 0) tt.setAttribute('text-anchor', 'start'), tt.setAttribute('x', Math.max(2, x - 10));
  });
}
function esg() {
  const st = $('#stack'), d = D.dpe;
  st.innerHTML = Object.keys(DPE_COL).map(k => `<div style="background:${DPE_COL[k]}" data-w="${d[k]}" title="${k} : ${fmt(d[k], 1)} %">${d[k] >= 4 ? k : ''}</div>`).join('');
  const fillStack = () => $$('div', st).forEach(x => x.style.width = x.dataset.w + '%');
  if (RM) fillStack(); else ScrollTrigger.create({ trigger: st, start: 'top 85%', once: true, onEnter: fillStack });
  $('#passoires').textContent = T(`Passoires F + G : ${fmt(d.F + d.G, 1)} %`, `F + G "energy sieves": ${fmt(d.F + d.G, 1)}%`);
  timeline();
  const g = D.green, rowsGv = [['A', g.apt.A, T('appartement', 'flat')], ['B', g.apt.B, T('appartement', 'flat')], ['C', g.apt.C, T('appartement', 'flat')], ['D', 0, T('référence', 'baseline')], ['G', g.apt.G, T('appartement', 'flat')], ['G', g.house.G, T('maison', 'house')]];
  $('#gv').innerHTML = rowsGv.map(([k, v, l]) => `<div class="r"><span class="k" style="background:${DPE_COL[k]}">${k}</span><span class="l">${l}</span><span class="t"><i data-v="${v}" style="background:${v >= 0 ? '#74C9AE' : '#FF8A66'};${v >= 0 ? 'left:50%' : 'right:50%'};width:0"></i></span><b>${v > 0 ? '+' : ''}${fmt(v)}${LANG === 'en' ? '%' : ' %'}</b></div>`).join('')
    + `<p>${T('Échelle : ±25 %. Une valeur négative est une décote par rapport à un logement classé D.', 'Scale: ±25%. A negative value is a discount versus a D-rated home.')}</p>`;
  const fillGv = () => $$('#gv i').forEach(i => i.style.width = Math.abs(+i.dataset.v) / 25 * 50 + '%');
  if (RM) fillGv(); else ScrollTrigger.create({ trigger: '#gv', start: 'top 85%', once: true, onEnter: fillGv });
}

function sources() {
  const s = [
    ['DVF — Statistiques mensuelles (Etalab, data.gouv.fr)', 'https://www.data.gouv.fr/datasets/statistiques-dvf', T('prix médians au m² des ventes, juil. 2025 – juin 2026 et juil. 2021 – juin 2022', 'median sale prices per m², Jul 2025 – Jun 2026 and Jul 2021 – Jun 2022')],
    ['Carte des loyers 2025 (ANIL, ministère de la Transition écologique)', 'https://www.data.gouv.fr/datasets/carte-des-loyers-indicateurs-de-loyers-dannonce-par-commune-en-2025', T('« Estimations ANIL, à partir des données du Groupe SeLoger et de leboncoin »', '"ANIL estimates, based on Groupe SeLoger and leboncoin data"')],
    ['Indice Notaires-Insee des prix des logements anciens (Insee, idbank 010567059)', 'https://www.insee.fr/fr/statistiques/9149846', T('France métropolitaine, CVS, base 100 en 2015', 'metropolitan France, seasonally adjusted, 2015 = 100')],
    ['Taux long OAT 10 ans (OCDE, via FRED)', 'https://fred.stlouisfed.org/series/IRLTLT01FRA156N', T('moyenne annuelle', 'annual average')],
    ['Crédits aux particuliers (Banque de France)', 'https://www.banque-france.fr/fr/statistiques/credit/credits-aux-particuliers-2025-12', T('taux des nouveaux crédits à l\'habitat hors renégociations', 'rate on new mortgages excluding renegotiations')],
    ['Livret A (Banque de France, arrêtés)', 'https://selectra.info/finance/guides/livrets-epargne/livret-a/taux', T('historique des taux réglementés', 'regulated rate history')],
    ['CAC 40 GR (Euronext)', 'https://www.marketscreener.com/quote/index/FRANCE-CAC-40-TRG-3869660/quotes/', T('performances annuelles dividendes réinvestis', 'annual gross-return performance')],
    ['ASPIM-IEIF — indicateurs de performance des SCPI 2025', 'https://www.aspim.fr/content/uploads/2026/05/ASPIM_indicateurs-de-performances-2025-VDEF.pdf', T('taux de distribution et performance globale annuelle', 'distribution rate and total annual return')],
    ['SDES / ONRE — parc de logements par classe de DPE au 1er janvier 2025', 'https://www.statistiques.developpement-durable.gouv.fr/le-parc-de-logements-par-classe-de-performance-energetique-au-1er-janvier-2025', ''],
    ['Notaires de France — la valeur verte des logements (transactions 2024)', 'https://www.notaires.fr/fr/la-valeur-verte-des-logements', ''],
    [T('Indices sectoriels SIIC — cours de fin d\'année ajustés des dividendes (Yahoo Finance)', 'SIIC sector indices — dividend-adjusted year-end prices (Yahoo Finance)'), 'https://finance.yahoo.com/', T('logistique : Argan, Montea ; bureaux : Gecina, Covivio, Icade ; commerces : Klépierre, Mercialys. Seuls les rendements annuels dérivés sont publiés.', 'logistics: Argan, Montea; offices: Gecina, Covivio, Icade; retail: Klépierre, Mercialys. Only derived annual returns are published.')],
    ['Loi Climat et résilience — calendrier de décence énergétique', 'https://www.mysweetimmo.com/2026/12/03/loi-logement-echec-passoires-thermiques/', T('statut au 3 décembre 2026', 'status as of 3 December 2026')]
  ];
  $('#sources').innerHTML = s.map(([t, u, n]) => `<li><a href="${u}" rel="noopener">${t}</a>${n ? ' — ' + n : ''}</li>`).join('');
  $('#mcCode').textContent = `gₜ ~ N(μ = ${pct(D.price_growth.mu, 1)}, σ = ${pct(D.price_growth.sigma, 1)})  [${D.price_growth.n} ${T('ans', 'yrs')}]`;
  $('#built2').textContent = T('Données consolidées le ', 'Data built on ') + new Date(D.built + 'T12:00:00').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' });
}

/* ------------------------------------------- bandeau d'indicateurs publics */
function ticker() {
  const last = D.ipla.at(-1), yoy = last.v / D.ipla.at(-5).v - 1, lm = D.mortgage.at(-1), oat = D.oat.at(-1), la = D.livret_a.at(-1);
  const city = code => D.cities.find(c => c.code === code);
  const gm = median(D.cities.map(c => c.gross));
  const it = (l, v, d) => `<span>${l}<b>${v}</b>${d == null ? '' : `<em class="${d >= 0 ? 'up' : 'dn'}">${pct(d, 1, true)}</em>`}</span>`;
  const items = [
    it(T(`Indice Notaires-Insee, ${qLbl(last.q)}`, `Notaires-Insee index, ${qLbl(last.q)}`), fmt(last.v, 1), yoy),
    it(T(`Crédit habitat, ${lm.m.split('-').reverse().join('/')}`, `Mortgage rate, ${lm.m.split('-').reverse().join('/')}`), pct(lm.v / 100, 2)),
    it(T(`OAT 10 ans, ${oat.y}`, `10-yr OAT, ${oat.y}`), pct(oat.v / 100, 2)),
    it(T(`Livret A, ${la.y}`, `Livret A, ${la.y}`), pct(la.v / 100, 2)),
    it(T('SCPI, taux de distribution 2025', 'SCPIs, 2025 distribution rate'), pct(D.scpi.td[2025] / 100, 2)),
    it(T('Passoires F + G', 'F + G energy sieves'), pct((D.dpe.F + D.dpe.G) / 100, 1)),
    it(T('Rendement brut médian, 20 villes', 'Median gross yield, 20 cities'), pct(gm, 1)),
    ...['75056', '69123', '13055', '33063', '31555', '44109', '59350', '06088'].map(code => { const c = city(code); return c ? it(c.name + ' €/m²', fmt(c.price), c.chg) : ''; })
  ].join('');
  $('#tick').innerHTML = items + `<span aria-hidden="true" style="display:contents">${items}</span>`;
}
function reveal() {
  if (RM || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.shead').forEach(h => io.observe(h));
}

/* ------------------------------------------------- navigation */
function navSetup() {
  const links = $$('.nav ul a');
  links.forEach(a => ScrollTrigger.create({ trigger: a.getAttribute('href'), start: 'top 50%', end: 'bottom 50%', onToggle: s => s.isActive && links.forEach(x => x.classList.toggle('on', x === a)) }));
}
const burger = $('.burger'), menu = $('#menu');
burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
$$('#menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); burger.focus(); } });

function renderAll() {
  hero(); ticker(); market(); ranking(); const city = $('#city').value; simSetup(); if (city) $('#city').value = city; compute(); comparison(); siic(); esg(); sources();
  ScrollTrigger.refresh();
}

/* repli si GSAP n'a pas pu être chargé : tout s'affiche, sans animation */
if (!window.gsap) {
  const set = (t, v) => { const o = { ...v }; ['duration', 'delay', 'ease', 'stagger', 'scrollTrigger', 'onUpdate'].forEach(k => delete o[k]);
    (Array.isArray(t) ? t : [t]).forEach(el => { if (!el) return; if (o.attr) for (const k in o.attr) el.setAttribute(k, o.attr[k]); delete o.attr;
      for (const k in o) { if (el.style && k in el.style) el.style[k] = o[k]; else if (el instanceof CSSStyleDeclaration) el[k] = o[k]; else el[k] = o[k]; } }); };
  window.gsap = { to(t, v) { set(t, v); if (v.onUpdate) v.onUpdate.call({ targets: () => [t] }); }, from() {}, registerPlugin() {} };
  window.ScrollTrigger = { create(o) { o.onEnter && o.onEnter(); }, refresh() {} };
}
/* ---------------------------------------------------------- démarrage */
paintIcons();
fetch('data.json').then(r => r.json()).then(data => {
  D = data;
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const saved = store.get('pierre-lang'); if (saved === 'en') { LANG = 'en'; applyLang('en'); }
  reveal(); zincBackdrop(); urbanBlock(); hero(); ticker(); market(); map3d(); simSetup(); selectCity('69123', false); ranking(); comparison(); siic(); esg(); sources(); navSetup();
  let rz, lw = innerWidth; addEventListener('resize', () => { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(rz); rz = setTimeout(() => { market(); compute(); comparison(); siic(); timeline(); }, 200); });
}).catch(err => { console.error(err); document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;bottom:10px;left:10px;padding:8px 12px;background:#161A1F;border:1px solid #FF8A66;color:#FFC9B8">Données indisponibles.</p>'); });
}
