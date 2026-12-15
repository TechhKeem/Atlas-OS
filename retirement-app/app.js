import { compare, SAMPLE_CLIENT, DEFAULT_MARKET } from './engine/plan.js';
import { LAST_YEAR, FIRST_YEAR } from './engine/history.js';
import { STATES, stateSummary } from './engine/stateTax.js';
import { PRODUCTS, PRODUCTS_AS_OF } from './engine/products.js';
import * as store from './store.js';
import { netWorth } from './engine/networth.js';
import { netWorth3d } from './chart3d.js';
import { rothPlan, rothWindow, DEFAULT_ROTH, IRMAA_2026, HEIR_TAX_PCT } from './engine/roth.js';
import { BONUS_PRODUCTS, BONUS_TERMS } from './engine/products.js';

// ---------- Saved clients (this browser only) ----------
const KEY = 'fk-retirement-clients-v1';
const blankMarket = () => ({ ...DEFAULT_MARKET });
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.clients && d.clients.length) {
      // Older saved clients get any fields added since.
      d.clients = d.clients.map((c) => ({ ...SAMPLE_CLIENT, ...c, market: { ...DEFAULT_MARKET, ...c.market } }));
      return d;
    }
  } catch { /* start fresh */ }
  return { current: 'sample', clients: [{ id: 'sample', ...SAMPLE_CLIENT, market: blankMarket() }] };
}
let state = load();
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked: keep working in memory */ } };
// mode: 'connecting' | 'cloud' (signed in: saved to the advisor's account) | 'local' (this browser only)
let mode = 'connecting';
let profile = null; // the advisor's profile (cloud mode)
let account = { name: '' };
const CUR_KEY = 'fk-retirement-current';
const save = () => {
  if (mode === 'cloud') {
    const c = current();
    if (c) { c.updated = Date.now(); store.saveClient(c); }
    try { localStorage.setItem(CUR_KEY, state.current); } catch { /* fine */ }
  } else { const c = current(); if (c) c.updated = Date.now(); saveLocal(); }
};
let settingsOpen = false;
const safeSession = (op) => { if (op === 'get') return settingsOpen; settingsOpen = op === 'set'; };
const current = () => state.clients.find((c) => c.id === state.current) || state.clients[0];

// ---------- Helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const C = { ss: '#20252D', pension: '#6B7480', ppa: '#5CA581', inv: '#C1C4C8', short: '#D9822B' };
const DISCLOSURE = "Hypothetical example for illustration only, in today's dollars. Not a carrier illustration or investment advice. A Private Pension Account is an annuity contract issued by an insurance company; its guarantees depend on the insurer's claims-paying ability, and fees and early-withdrawal charges may apply. Use the payout from a current carrier quote.";
const TAX_NOTE = 'Taxes are estimates using 2026 federal brackets and standard deductions (plus the extra amount for people 65 and over) and the IRS formula for taxable Social Security. State tax uses each state\'s 2026 brackets, deductions and exemptions (Tax Foundation, 2026 State Income Tax Rates and Brackets) and a simplified version of its main breaks for retirees, without income limits or phase-outs. Not included: the temporary federal senior deduction, capital gains, Medicare surcharges and local taxes. Not tax advice: confirm with a CPA.';
const inflNote = () => (current().dollars === 'today' ? "Amounts are in today's dollars (what each year's income buys), so a level payout or pension shrinks as prices rise and the bills line stays flat." : "Amounts are the dollars paid each year: Social Security rises with its cost-of-living raises, a level payout or pension stays the same, and the must-pay bills line rises with actual inflation.");
const MARKET_NOTE = 'Market returns: a balanced portfolio of 60% S&P 500 (dividends included) and 40% 10-year US Treasury bonds, rebalanced yearly, after inflation, using actual annual returns 1928–2025 from Aswath Damodaran, NYU Stern (dataset updated Aug 2026). Payouts without an inflation rider are shown losing value to actual inflation. Years after 2025 use the average growth and 2.5% inflation. Past performance does not guarantee future results; fees and taxes are not included.';

const EMPLOYERS = {
  private: { label: 'Private company', accounts: '401(k), IRA, brokerage', pension: 'Company pension, if any' },
  federal: { label: 'Federal government', accounts: 'TSP, IRA, brokerage', pension: 'FERS or CSRS pension' },
  state: { label: 'State or local government', accounts: '457(b), 401(a), IRA', pension: 'State or city pension' },
  teacher: { label: 'Teacher or school', accounts: '403(b), 457(b), IRA', pension: 'State teachers pension' },
  military: { label: 'Military', accounts: 'TSP, IRA, brokerage', pension: 'Military retirement pay' },
  self: { label: 'Self-employed', accounts: 'Solo 401(k), SEP IRA, brokerage', pension: 'Pension, if any' },
};

// The survivor check uses the age picked on Compare plans, or 80 if none is picked.
function survivorResult() {
  const c = current();
  if (c.filing !== 'joint') return null;
  const age = c.market.deathAge || 80;
  return { age, r: compare(c, { ...c.market, deathAge: age }) };
}
function survivorCompare(sv, dark = false) {
  const box = (label, s, good) => `<div class="panel ${good ? 'bp' : 'trad'}" style="gap:6px"><div class="k">${label}</div>
    <div style="font-size:15px">Guaranteed income: <b>${money(s.guaranteedBefore)}</b> → <b>${money(s.guaranteedAfter)}</b>/mo</div>
    <div class="result ${s.coveredPct >= 100 ? 'good' : 'bad'}" style="font-size:${dark ? 30 : 22}px">${s.coveredPct}% of the survivor's bills covered for life</div>
    <div class="note"${dark ? ' style="color:#DDE0E3"' : ''}>Bills drop to ${money(s.bills)}/mo. Taxes go from ${money(s.taxBefore)} to ${money(s.taxAfter)}/mo: the survivor files single.</div></div>`;
  const t = sv.r.traditional.summary.survivor, b = sv.r.blueprint.summary.survivor;
  if (!t || !b) return '';
  return `<div class="panels" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">${box('Traditional', t, false)}${box('Bulletproof Retirement Blueprint', b, true)}</div>`;
}

function result() {
  const c = current();
  return compare(c, c.market);
}

// ---------- Chart ----------
// Rows as the chart shows them: the dollars paid each year (today's dollars x that year's prices),
// or today's dollars. Every money field scales together, so coverage and shortfalls don't change.
function viewRows(rows, bills) {
  if (current()?.dollars === 'today') return rows;
  return rows.map((r) => {
    const k = r.price ?? 1, sc = {};
    for (const [key, v] of Object.entries(r.sources)) sc[key] = v * k;
    return { ...r, sources: sc, fromInvestments: r.fromInvestments * k, income: r.income * k, guaranteed: r.guaranteed * k, shortfall: r.shortfall * k, bills: (r.bills ?? bills) * k };
  });
}
function chart(rowsIn, { bills, scaleMax, dark = false, height = 280, strip = true }) {
  const rows = viewRows(rowsIn, bills);
  const W = 640, axis = 56, top = 10, H = height, n = rows.length;
  const plotW = W - axis - 4, bw = plotW / n, gap = Math.min(3, bw * 0.2);
  const y = (v) => top + H - (v / scaleMax) * H;
  const text = dark ? '#C1C4C8' : '#4A515C', grid = dark ? 'rgba(255,255,255,0.12)' : '#ECEEF0';
  let s = '';
  const tick = scaleMax > 16000 ? 4000 : 2000;
  for (let t = 0; t <= scaleMax; t += tick) {
    s += `<line x1="${axis}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}"/>`;
    s += `<text x="${axis - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="${text}">${money(t)}</text>`;
  }
  rows.forEach((r, i) => {
    const x = axis + 2 + i * bw, w = bw - gap;
    let acc = 0;
    const seg = (v, fill) => { if (v <= 0) return ''; const h = (v / scaleMax) * H; const out = `<rect x="${x}" y="${y(acc) - h}" width="${w}" height="${h}" fill="${fill}"/>`; acc += v; return out; };
    const src = r.sources;
    s += `<g><title>Age ${r.age}${r.year ? ' (' + r.year + ')' : ''}: ${money(r.income)}/mo</title>`;
    s += seg(src.ss, dark ? '#FFFFFF' : C.ss) + seg(src.pension, C.pension) + seg(src.ppa || 0, C.ppa) + seg(r.fromInvestments, dark ? '#C1C4C8' : C.inv);
    const rb = r.bills ?? bills;
    if (r.shortfall > 0) s += `<rect x="${x}" y="${y(rb)}" width="${w}" height="${y(acc) - y(rb)}" fill="url(#hatch)"/>`;
    if (r.widowed && !(rows[i - 1] && rows[i - 1].widowed)) s += `<line x1="${x - gap / 2}" x2="${x - gap / 2}" y1="${top}" y2="${top + H}" stroke="${dark ? '#F2B48A' : '#A4471A'}" stroke-width="1.5" stroke-dasharray="3 3"/><text x="${x + 2}" y="${top + 12}" font-size="11" font-weight="600" fill="${dark ? '#F2B48A' : '#A4471A'}">Spouse passes away</text>`;
    s += '</g>';
    if (r.age % 5 === 0) s += `<text x="${x + w / 2}" y="${top + H + 16}" text-anchor="middle" font-size="11" fill="${text}">${r.age}</text>`;
    if (strip) {
      const hist = r.kind === 'history', fill = !hist && r.kind !== 'drop' ? (dark ? 'rgba(255,255,255,0.1)' : '#EEF0F2') : r.ret >= 0 ? '#DCEFE5' : '#FBE3CF';
      const fg = !hist && r.kind !== 'drop' ? text : r.ret >= 0 ? '#2F6B4E' : '#8A3A12';
      const sy = top + H + 24;
      s += `<g><title>Age ${r.age}${r.year ? ' (' + r.year + ')' : ''}: ${r.ret > 0 ? '+' : ''}${r.ret}% after inflation${hist ? ', actual' : r.kind === 'drop' ? ', your extra drop' : ', assumed average'}</title><rect x="${x}" y="${sy}" width="${w}" height="34" rx="3" fill="${fill}"/><text x="${x + w / 2}" y="${sy + 17}" transform="rotate(-90 ${x + w / 2} ${sy + 17})" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="600" fill="${fg}">${r.ret > 0 ? '+' : ''}${Math.round(r.ret)}%</text></g>`;
      if (r.age % 5 === 0 && r.year) s += `<text x="${x + w / 2}" y="${sy + 48}" text-anchor="middle" font-size="10" fill="${text}">${r.year}</text>`;
    }
  });
  // Must-pay bills line: steps down when the survivor's bills are lower.
  let d = '';
  rows.forEach((r, i) => { const x0 = axis + 2 + i * bw, yy = y(r.bills ?? bills); d += `${i ? 'L' : 'M'}${x0},${yy} L${x0 + bw},${yy} `; });
  s += `<path d="${d}" fill="none" stroke="${dark ? '#FFFFFF' : '#20252D'}" stroke-width="2" stroke-dasharray="6 5"/>`;
  const totalH = top + H + (strip ? 78 : 24);
  return `<svg viewBox="0 0 ${W} ${totalH}" role="img" aria-label="Monthly income by age"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="${C.short}"/></pattern></defs>${s}</svg>`;
}
const scaleFor = (...plans) => Math.max(8000, Math.ceil(Math.max(...plans.flatMap((p) => viewRows(p.rows, 0).map((r) => Math.max(r.income, r.guaranteed, r.bills || 0)))) / 2000) * 2000);

const legend = (dark) => `<div class="legend"${dark ? ' style="color:#DDE0E3"' : ''}>
  <span><i class="sw" style="background:${dark ? '#fff' : C.ss}"></i>Social Security</span>
  <span><i class="sw" style="background:${C.pension}"></i>Pension</span>
  <span><i class="sw" style="background:${C.ppa}"></i>Private Pension Account</span>
  <span><i class="sw" style="background:${dark ? '#C1C4C8' : C.inv}"></i>From investments</span>
  <span><i class="sw" style="background:repeating-linear-gradient(45deg,${C.short} 0 3px,transparent 3px 6px)"></i>Short of must-pay bills</span>
  <span><i style="width:18px;border-top:2px dashed currentColor;display:inline-block"></i>Must-pay bills</span></div>`;

// ---------- Page 1: Client's numbers ----------
const FIELDS = {
  income: [
    ['ssAtFra', 'Social Security at full retirement age', '/mo', 50, () => 'From their SSA statement (my Social Security)'],
    ['pension', 'Pension, if any', '/mo', 50, (c) => EMPLOYERS[c.employer].pension, 'pensionCola', 'Rises with inflation (COLA)'],
  ],
  savings: [
    ['invest', 'Investment accounts', 'total', 10000, (c) => EMPLOYERS[c.employer].accounts],
    ['contrib', 'Yearly contributions until retirement', '/yr', 1000, (c, r) => (r.accumulation.length ? `They're ${r.client.ageToday}: ${r.accumulation.length} years of growth and contributions before retirement` : 'Retiring now: no years left to contribute')],
    ['ppaAmount', 'Into Private Pension Account', 'total', 10000, (c, r) => (r.ppaAmountCapped ? 'More than they have: capped at ' + money(c.invest) : 'Moved from investments')],
    ['ppaPayout', 'Private Pension payout', '/mo', 10, (c, r) => (r.client.ppaAmount > 0 ? 'Payout rate ' + r.payoutRatePct.toFixed(1) + '% a year, from the carrier quote' : 'Enter an amount first'), 'ppaCola', 'Payout rises with inflation (rider)', (c) => (c.ppaProduct ?? 'custom') === 'custom'],
    ['pretaxPct', 'Share in pre-tax accounts', '%', 5, () => '401(k), TSP, traditional IRA: taxed when withdrawn', 'ppaPretax', 'Private Pension bought with pre-tax money (IRA rollover)'],
  ],
  legacy: [
    ['lifeDb', 'Death benefit', 'total', 10000, (c) => (c.lifeType === 'term' ? 'Paid to family if they pass away during the term' : 'Paid to family whenever they pass away')],
    ['lifePremium', 'Yearly premium', '/yr', 100, () => 'Paid from the investment accounts in the proposed plan'],
    ['lifeYears', 'Years of premiums', 'yrs', 1, (c) => (c.lifeType === 'term' ? 'Term length: the coverage ends after these years' : 'How long premiums are paid, from today')],
    ['lifeCv', 'Cash value today', 'total', 1000, () => 'From the policy statement (0 for a new policy)', null, null, (c) => c.lifeType === 'perm'],
    ['lifeCvRate', 'Cash value growth, after policy charges', '%', 0.25, () => 'From the carrier illustration', null, null, (c) => c.lifeType === 'perm'],
    ['esAmount', 'Into EstateShield 10, for family', 'total', 10000, (c, r) => (c.esAmount > 0 ? `Moved from investments and left to grow for family; ${money(r.client.esAmount * 1.35)} Benefits Account to start` : 'Optional: moved from investments, left to grow for family')],
  ],
  budget: [
    ['takeHome', 'Take-home pay today', '/mo', 50, () => 'From a recent pay stub'],
    ['bills', 'Must-pay bills in retirement', '/mo', 50, () => 'Housing, food, insurance, health'],
    ['goal', 'Paycheck goal, after taxes', '/mo', 50, (c, r) => (r.replacementPct ? r.replacementPct + '% of take-home pay' : 'Bills plus nice-to-haves')],
  ],
};

function fieldHtml(c, r, [k, label, unit, step, note, toggle, toggleLabel, show]) {
  if (show && !show(c)) return '';
  const warn = k === 'ppaAmount' && r.ppaAmountCapped;
  return `<label class="field"><span>${label}</span>
    <span class="money${warn ? ' warn' : ''}">${unit === '%' || unit === 'yrs' ? '' : '$'}<input type="number" min="0" step="${step}" value="${c[k]}" data-k="${k}" aria-label="${label}"><small>${unit}</small></span>
    <span class="note${warn ? ' warn' : ''}" data-note="${k}">${esc(note(c, r))}</span></label>
    ${toggle ? `<label class="check"><input type="checkbox" data-k="${toggle}"${c[toggle] ? ' checked' : ''}>${toggleLabel}</label>` : ''}`;
}

const basisWord = (c) => (c.market.basis === 'before' ? 'before taxes' : 'after taxes');
const basisToggle = (c) => `<div class="row" role="group" aria-label="Show income"><button type="button" class="pill" data-basis="after" aria-pressed="${c.market.basis !== 'before'}">After taxes</button><button type="button" class="pill" data-basis="before" aria-pressed="${c.market.basis === 'before'}">Before taxes</button></div>`;
function wireBasis(view) {
  view.querySelectorAll('[data-basis]').forEach((b) => (b.onclick = () => { current().market.basis = b.dataset.basis; save(); render(); }));
}

const ssLine = (c, r) => `Social Security if they claim at ${c.retireAge}: <b>${money(r.client.ss)}/mo</b>${c.filing === 'joint' && r.client.ssSpouse ? ` (${money(r.client.ssOwn)} + ${money(r.client.ssSpouse)}; a survivor keeps ${money(r.client.ssAfterDeath)})` : ''}`;

function summaryHtml(r) {
  const t = r.traditional.summary, b = r.blueprint.summary;
  return `<div style="flex:1 1 200px"><div class="lbl">Guaranteed income today, ${basisWord(current())}</div><div class="big">${money(t.guaranteedFirstYear)}/mo</div><div class="lbl">${t.coveredPct}% of must-pay bills</div></div>
    <div aria-hidden="true" style="font-size:28px;color:var(--sage)">→</div>
    <div style="flex:1 1 200px"><div class="lbl">With the Private Pension Account</div><div class="big sage">${money(b.guaranteedFirstYear)}/mo</div><div class="lbl">${b.coveredPct}% of must-pay bills</div></div>
    <a class="btn primary" href="#paycheck" style="margin-left:auto;min-height:52px;font-size:17px">See their retirement paycheck →</a>`;
}

// ---------- American Equity products ----------
const pct = (n) => (Math.round(n * 100) / 100).toString() + '%';
function productPicker(c, r) {
  const key = c.ppaProduct in PRODUCTS ? c.ppaProduct : 'custom';
  const p = PRODUCTS[key], x = r.product.inputs;
  const opt = ([k, v]) => `<option value="${k}"${k === key ? ' selected' : ''}>${v.name}</option>`;
  const entries = Object.entries(PRODUCTS);
  const opts = opt(entries[0]) + `<optgroup label="American Equity">${entries.slice(1).map(opt).join('')}</optgroup>`;
  const num = (k, label, val, note, step = 0.05) => `<label class="field"><span>${label}</span><span class="money" style="min-height:46px;font-size:17px"><input type="number" min="0" max="25" step="${step}" value="${val}" data-k="${k}" aria-label="${label}" style="font-size:17px"><small>%</small></span><span class="note">${note}</span></label>`;
  let extra = '';
  if (p.kind === 'income' || p.kind === 'legacy') {
    const table = x.tablePct ? `Rate sheet: ${pct(x.tablePct)} (${p.kind === 'income' ? `bought at ${x.issueAge}, ${x.deferYears} years waited` : `income at ${x.startAge}`}${x.joint ? ', joint' : ', single'}).` : 'Not on the rate sheet for this age.';
    extra += num('ppaPayoutPct', 'Payout % (leave blank to use the rate sheet)', c.ppaPayoutPct || '', table + ' Type a figure only to match a newer quote.');
  }
  if (p.kind !== 'quote') extra += num('ppaCreditPct', 'Assumed yearly index credit', x.creditPct, p.kind === 'growth' ? `For the contract table. The graphs use real market history instead: 0% in down years, up to the ${p.capPct}% S&P 500 cap.` : p.kind === 'legacy' ? 'Grows the Benefits Account (150% of each credit) and the contract table. Never below 0%.' : 'Used only for the contract table. Never below 0%.', 0.25);
  return `<label class="field"><span>Product</span><select class="text-input" data-k="ppaProduct">${opts}</select><span class="note">${esc(p.plain)}</span></label>
    ${extra}${p.kind === 'quote' ? '' : `<div class="note" id="prodQuote">${productQuote(c, r)}</div>`}`;
}
function productQuote(c, r) {
  const p = r.product, x = p.inputs;
  if (!r.client.ppaAmount) return 'Enter an amount first.';
  if (!x.available) return `<b>Not available at age ${x.issueAge}</b>: ${esc(p.name)} is issued at ages ${p.issueAges[0]} to ${p.issueAges[1]}.`;
  if (p.kind === 'growth') return '<b>No lifetime income</b> from this product. It grows safely and is drawn on like savings; the paycheck screens count it with investments.';
  if (!x.payoutPct) return '<b>No payout</b> for this age on the rate sheet.';
  const later = x.startAge > c.retireAge ? ` Income starts at <b>${x.startAge}</b>${p.incomeWaitYears ? ' (EstateShield income begins after 10 years)' : ''}; until then it pays nothing.` : '';
  return `Lifetime income: <b>${money(r.client.ppaPayout)}/mo</b> (${money(p.incomeBase)} ${p.kind === 'legacy' ? 'Benefits Account' : 'Income Account Value'} × ${pct(x.payoutPct)}).${later}`;
}
function contractHtml(c, r) {
  const p = r.product;
  if (p.kind === 'quote') return '';
  const rows = p.ledger;
  const baseLabel = p.kind === 'legacy' ? 'Benefits Account' : 'Income Account Value';
  const cell = (v) => (v === null || v === undefined ? '<span style="color:var(--muted)">confirm</span>' : money(v));
  const table = rows.length ? `<div style="overflow-x:auto"><table class="ledger"><thead><tr><th>Year</th><th>Age</th><th>Account value</th>${p.kind === 'growth' ? '' : `<th>${baseLabel}</th>`}${p.riderFeePct ? '<th>Rider fee</th>' : ''}<th>Surrender charge</th><th>Cash-out value</th><th>Income paid</th><th>To family</th></tr></thead><tbody>
    ${rows.map((x) => `<tr><td>${x.year}</td><td>${x.age}</td><td>${money(x.accountValue)}</td>${p.kind === 'growth' ? '' : `<td>${money(x.incomeBase)}</td>`}${p.riderFeePct ? `<td>${money(x.riderFee)}</td>` : ''}<td>${x.surrenderPct === null ? '<span style="color:var(--muted)">confirm</span>' : x.surrenderPct ? pct(x.surrenderPct) : 'None'}</td><td>${cell(x.cashValue)}</td><td>${x.payout ? money(x.payout) : '–'}</td><td>${money(x.deathBenefit)}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="note">Enter an amount to see the contract table.</p>';
  return `<div><h2>American Equity ${esc(p.name)}: contract details</h2><div class="sub">${esc(p.plain)}</div></div>
    <ul class="facts">${p.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    ${table}
    <p class="fine">Yearly amounts in dollars of each year, at a steady assumed ${pct(p.inputs.creditPct)} index credit: not a carrier illustration. Rates from American Equity's published rate sheets (downloaded ${PRODUCTS_AS_OF}); rates are set at issue, change often and may vary by state. Use the carrier's illustration for the client file. Sources: ${p.sources.map(esc).join('; ')}.</p>`;
}

function renderNumbers(view) {
  const c = current(), r = result();
  const ages = Array.from({ length: 9 }, (_, i) => 62 + i);
  view.innerHTML = `
  <div class="head"><div><div class="kicker">Step 1 of 3</div><h1>Client's numbers</h1>
    <p class="lede">Type in their figures from statements, their Social Security estimate and a pay stub. Every screen uses these numbers.</p></div>
    <button type="button" class="btn" id="resetSample">Use sample household</button></div>
  <section class="card inflation-toggle"><div class="row" style="gap:16px;align-items:center"><b>Show amounts as</b>
    <div class="row" role="group" aria-label="Show amounts as"><button type="button" class="pill" data-dollars="check" aria-pressed="${c.dollars !== 'today'}">Dollars on each check</button><button type="button" class="pill" data-dollars="today" aria-pressed="${c.dollars === 'today'}">Today's dollars</button></div></div>
    <span class="note" style="display:block;margin-top:6px">${c.dollars === 'today'
      ? "What each year's income buys at today's prices: the bills line stays flat and a level payout or pension shrinks as prices rise."
      : 'The monthly amount actually paid each year against the monthly bills: a level payout stays the same, Social Security gets its cost-of-living raises, and the bills line rises with prices.'}</span></section>
  <div class="grid3">
    <section class="card"><div><h2>About them</h2><div class="sub">Who the plan is for</div></div>
      <label class="field"><span>Name</span><input class="text-input" data-k="name" value="${esc(c.name)}"></label>
      <label class="field"><span>Where their paycheck comes from</span><select class="text-input" data-k="employer">${Object.entries(EMPLOYERS).map(([k, e]) => `<option value="${k}"${k === c.employer ? ' selected' : ''}>${e.label}</option>`).join('')}</select></label>
      <div class="row" style="gap:12px">
        <label class="field" style="flex:1"><span>Born in</span><input class="text-input" type="number" data-k="birthYear" value="${c.birthYear}" min="1930" max="2000"></label>
        <label class="field" style="flex:1"><span>Retires at</span><select class="text-input" data-k="retireAge">${ages.map((a) => `<option${a === c.retireAge ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
      </div>
      <div class="row" style="gap:12px">
        <label class="field" style="flex:1"><span>Files taxes as</span><select class="text-input" data-k="filing"><option value="joint"${c.filing === 'joint' ? ' selected' : ''}>Married, jointly</option><option value="single"${c.filing === 'single' ? ' selected' : ''}>Single</option></select></label>
      </div>
      <label class="field"><span>Tax state</span><select class="text-input" data-k="state">${STATES.map((st) => `<option value="${st.code}"${st.code === c.state ? ' selected' : ''}>${st.name}</option>`).join('')}<option value=""${!c.state ? ' selected' : ''}>Other: enter a flat rate</option></select>
        <span class="note">${c.state ? esc(stateSummary(c.state)) : ''}</span></label>
      ${c.state ? '' : `<label class="field"><span>Flat state tax rate</span><span class="money" style="min-height:46px;font-size:17px"><input type="number" min="0" max="15" step="0.25" value="${c.stateTax}" data-k="stateTax" aria-label="Flat state income tax rate" style="font-size:17px"><small>%</small></span></label>`}
    </section>
    <section class="card"><div><h2>Income for life</h2><div class="sub">What they already have coming</div></div>
      ${fieldHtml(c, r, FIELDS.income[0])}
      ${c.filing === 'joint' ? fieldHtml(c, r, ['spouseSsAtFra', "Spouse's Social Security at full retirement age", '/mo', 50, () => 'Their own benefit, from their SSA statement']) : ''}
      ${fieldHtml(c, r, FIELDS.income[1])}
      ${c.filing === 'joint' ? `<label class="field"><span>If the pensioner passes away, the spouse keeps</span><select class="text-input" data-k="pensionSurvivorPct">${[0, 50, 75, 100].map((v) => `<option value="${v}"${v === Number(c.pensionSurvivorPct) ? ' selected' : ''}>${v ? v + '% of the pension' : 'Nothing (single-life pension)'}</option>`).join('')}</select></label>` : ''}
      <div class="note" data-note="ssAt">${ssLine(c, r)}</div>
    </section>
    <section class="card accent"><div><h2>Savings</h2><div class="sub">Investments, and what moves into the Private Pension Account</div></div>
      ${fieldHtml(c, r, FIELDS.savings[0])}${fieldHtml(c, r, FIELDS.savings[1])}${fieldHtml(c, r, FIELDS.savings[2])}
      ${productPicker(c, r)}
      ${FIELDS.savings.slice(3).map((f) => fieldHtml(c, r, f)).join('')}
      ${c.filing === 'joint' ? `<label class="check"><input type="checkbox" data-k="ppaJoint"${c.ppaJoint ? ' checked' : ''}>Joint life: payout keeps paying the surviving spouse</label>` : ''}
    </section>
    <section class="card"><div><h2>Monthly budget</h2><div class="sub">Today's paycheck and what retirement costs</div></div>
      ${FIELDS.budget.map((f) => fieldHtml(c, r, f)).join('')}
      ${c.filing === 'joint' ? `<label class="field"><span>A surviving spouse's bills</span><select class="text-input" data-k="survivorBillsPct">${[60, 70, 80, 90, 100].map((v) => `<option value="${v}"${v === Number(c.survivorBillsPct) ? ' selected' : ''}>${v}% of the couple's</option>`).join('')}</select></label>` : ''}
    </section>
  </div>
  <section class="card"><div><h2>Life insurance and legacy</h2><div class="sub">Part of the proposed plan: what family receives, on top of what's left in the investments</div></div>
    <label class="field" style="max-width:520px"><span>Will the proposed plan include life insurance coverage?</span><select class="text-input" data-k="lifeType">
      ${[['none', 'No life insurance'], ['term', 'Yes: term (death benefit for a set number of years)'], ['perm', 'Yes: permanent (IUL or whole life, with cash value)']].map(([v, l]) => `<option value="${v}"${v === (c.lifeType ?? 'none') ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="grid3">${(c.lifeType ?? 'none') === 'none' ? '' : FIELDS.legacy.slice(0, 5).map((f) => fieldHtml(c, r, f)).join('')}${fieldHtml(c, r, FIELDS.legacy[5])}</div>
  </section>
  <div class="summary" id="sum">${summaryHtml(r)}</div>
  <section class="card" id="contract"${(c.ppaProduct ?? 'custom') === 'custom' ? ' hidden' : ''}>${contractHtml(c, r)}</section>
  <p class="fine">${DISCLOSURE} ${TAX_NOTE}</p>`;

  const refresh = () => {
    const c2 = current(), r2 = result();
    $('#sum', view).innerHTML = summaryHtml(r2);
    for (const list of Object.values(FIELDS)) for (const f of list) {
      const el = view.querySelector(`[data-note="${f[0]}"]`);
      if (el) el.textContent = f[4](c2, r2);
    }
    const pq = view.querySelector('#prodQuote');
    if (pq) pq.innerHTML = productQuote(c2, r2);
    const ct = view.querySelector('#contract');
    if (ct) ct.innerHTML = contractHtml(c2, r2);
    view.querySelector('[data-note="ssAt"]').innerHTML = ssLine(c2, r2);
    const capped = r2.ppaAmountCapped, box = view.querySelector('[data-k="ppaAmount"]').parentElement;
    box.classList.toggle('warn', capped);
    view.querySelector('[data-note="ppaAmount"]').classList.toggle('warn', capped);
    renderClientList();
  };
  view.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k || e.target.tagName === 'SELECT') return; // selects are handled on change
    const c2 = current();
    if (e.target.type === 'checkbox') c2[k] = e.target.checked;
    else if (k === 'name' || k === 'employer') c2[k] = e.target.value;
    else c2[k] = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
    save();
    refresh();
  });
  view.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') { const k = e.target.dataset.k; if (k === 'ppaProduct') { const c3 = current(); c3.ppaPayoutPct = 0; delete c3.ppaCreditPct; } current()[k] = ['retireAge', 'pensionSurvivorPct', 'survivorBillsPct'].includes(k) ? Number(e.target.value) : e.target.value; save(); render(); } });
  view.querySelectorAll('[data-dollars]').forEach((b) => (b.onclick = () => { current().dollars = b.dataset.dollars; save(); render(); }));
  $('#resetSample', view).onclick = () => { const c2 = current(); Object.assign(c2, SAMPLE_CLIENT, { name: c2.id === 'sample' ? SAMPLE_CLIENT.name : c2.name }); save(); render(); };
}

// ---------- Page 2: Retirement paycheck ----------
function renderPaycheck(view) {
  const c = current(), r = result(), b = r.blueprint, first = b.rows[0], last = b.rows[b.rows.length - 1];
  const parts = [['Social Security', first.sources.ss, C.ss], ['Pension', first.sources.pension, C.pension], ['Private Pension Account', first.sources.ppa, C.ppa], ['From investments (4% a year)', first.fromInvestments, C.inv]].filter((p) => p[1] > 0);
  const pct = c.takeHome ? Math.round((first.income / c.takeHome) * 100) : null;
  const after = c.market.basis !== 'before';
  const fades = b.summary.coveredPctLastYear < b.summary.coveredPct;
  view.innerHTML = `
  <div class="head"><div><div class="kicker">Step 2 of 3 · ${esc(c.name)}</div><h1>Their retirement paycheck</h1>
    <p class="lede">What all their income sources pay together each month once work stops, with the Private Pension Account, in today's dollars.</p></div>
    <div class="row">${basisToggle(c)}<a class="btn dark" href="#meeting">Present to client</a></div></div>
  <div class="tiles">
    <div class="tile"><div class="lbl">Take-home pay today</div><div class="val">${money(c.takeHome)}</div><div class="note">per month</div></div>
    <div class="tile"><div class="lbl">Retirement paycheck at ${c.retireAge}, ${basisWord(c)}</div><div class="val">${money(first.income)}</div><div class="note">${pct ? pct + '% of today\'s take-home pay' : ''}</div></div>
    <div class="tile hero"><div class="lbl">% of Expenses Covered for Life</div><div class="val">${b.summary.coveredPct}%</div><div class="lbl">Must-pay bills paid by guaranteed income</div></div>
    <div class="tile"><div class="lbl">Estimated taxes at ${c.retireAge}</div><div class="val">${money(first.tax)}</div><div class="note">${first.taxRatePct.toFixed(1)}% of income · federal + ${c.state ? (STATES.find((x) => x.code === c.state)?.name ?? c.state) : c.stateTax + '% state'}</div></div>
  </div>
  ${fades ? `<div class="alert"><b>Inflation check:</b> some of their guaranteed income is fixed in dollars, so it buys less each year. By ${last.age}, guaranteed income covers <b>${b.summary.coveredPctLastYear}%</b> of today's must-pay bills, down from ${b.summary.coveredPct}%. A payout with an inflation rider, or keeping more invested, closes that gap.</div>` : ''}
  <section class="card"><h2>Where each month's paycheck comes from at ${c.retireAge}</h2>
    <div style="display:flex;height:56px;border-radius:14px;overflow:hidden">${parts.map(([n, v, col]) => `<div title="${n}: ${money(v)}" style="width:${(v / first.income) * 100}%;background:${col};color:${col === C.inv || col === C.ppa ? '#20252D' : '#fff'};display:flex;align-items:center;padding:0 14px;font-weight:700;white-space:nowrap;overflow:hidden">${money(v)}</div>`).join('')}</div>
    <div class="legend">${parts.map(([n, v, col]) => `<span><i class="sw" style="background:${col}"></i>${n}: ${money(v)}</span>`).join('')}</div>
    <div class="note">${after ? `Each amount is after its share of the ${money(first.tax)} a month in estimated taxes.` : `Before ${money(first.tax)} a month in estimated taxes.`} ${b.summary.rmdFromAge ? `Required minimum distributions from pre-tax accounts raise withdrawals from age ${b.summary.rmdFromAge}.` : ''}</div>
  </section>
  ${(() => { const sv = survivorResult(); return sv ? `<section class="card"><h2>If the spouse with the pension passes away at ${sv.age}</h2>
    <div class="note">The survivor keeps the larger Social Security check, ${c.pensionSurvivorPct}% of the pension${r.client.ppaPayout ? ` and ${c.ppaJoint ? 'all' : 'none'} of the Private Pension payout` : ''}. Change the age on Compare plans.</div>
    ${survivorCompare(sv)}</section>` : ''; })()}
  <section class="card"><h2>Every year from ${c.retireAge} to 95</h2>
    <div class="note">Market: ${c.market.start ? 'actual history from ' + c.market.start : 'steady ' + c.market.growth + '% a year'}. Change it on Compare plans.</div>
    ${legend(false)}<div class="chart">${chart(b.rows, { bills: c.bills, scaleMax: scaleFor(b) })}</div>
  </section>
  <p class="fine">${DISCLOSURE} ${MARKET_NOTE} ${inflNote()} ${TAX_NOTE}</p>`;
  wireBasis(view);
}

// ---------- Page 3: Compare plans ----------
const PRESETS = [[0, 'Steady average', 'Same return every year'], [1966, 'Retire into 1966', 'Slow growth, high inflation'], [1973, 'Retire into 1973', 'Crash right after retiring'], [2000, 'Retire into 2000', 'Dot-com crash, then 2008'], [2008, 'Retire into 2008', 'Financial crisis, then recovery'], [1982, 'Retire into 1982', 'Strong bull market']];

function panelHtml(kind, plan, c, r, scaleMax, dark) {
  const s = plan.summary, m = c.market, pct = m.method === 'pct';
  const bad = pct ? s.yearsBelowBills > 0 : s.investmentsRanOutAt !== null;
  const res = s.yearsBelowBills ? `Below must-pay bills in ${s.yearsBelowBills} of ${s.years} years` : kind === 'bp' ? 'Must-pay bills covered every year' : `Income swings from ${money(s.lowest)} to ${money(s.highest)}/mo`;
  const how = kind === 'bp'
    ? r.product.kind === 'growth'
      ? `${money(r.client.ppaAmount)} goes into American Equity ${r.product.name} for safe growth: no market losses, but no lifetime income, so it is drawn on like savings. `
      : `${money(r.client.ppaAmount)} goes into a Private Pension Account${r.product.kind === 'quote' ? '' : ' (American Equity ' + r.product.name + ')'} paying ${money(r.client.ppaPayout)} a month for life${c.ppaCola ? ', rising with inflation' : ' (a level payout)'}. ${money(c.invest - r.client.ppaAmount)} stays invested${pct ? ', and they take out ' + m.rate + '% of its balance each year.' : ' to top income up to ' + money(c.goal) + '.'}`
    : `All ${money(c.invest)} stays in the market. ${pct ? 'Each year they take out ' + m.rate + '% of the balance, so income rises and falls with the market.' : 'Withdrawals keep a steady ' + money(c.goal) + ' a month until the money runs out.'}`;
  return `<div class="panel ${kind}"><div class="k">${kind === 'bp' ? 'Bulletproof Retirement Blueprint' : 'Traditional'}</div>
    <h3>${kind === 'bp' ? 'Private Pension Account + investments' : 'Invest it all and withdraw'}</h3>
    ${dark ? '' : `<div class="note" style="font-size:14px">${how}</div>`}
    <div class="result ${bad || s.yearsBelowBills ? 'bad' : 'good'}">${res}</div>
    <div class="chart">${chart(plan.rows, { bills: c.bills, scaleMax, dark, strip: !dark, height: dark ? 220 : 280 })}</div>
    ${dark ? '' : `<div class="tiles">
      <div class="tile"><div class="lbl">Guaranteed Income for Life, ${basisWord(c)}</div><div class="val" style="font-size:24px">${money(s.guaranteedFirstYear)}/mo</div></div>
      <div class="tile"><div class="lbl">% of Expenses Covered for Life</div><div class="val" style="font-size:24px">${s.coveredPct}%${s.coveredPctLastYear < s.coveredPct ? ` <span style="font-size:14px;font-weight:600;color:var(--warn)">→ ${s.coveredPctLastYear}% by 95</span>` : ''}</div><div class="note">of ${money(c.bills)}/mo must-pay bills</div></div>
      <div class="tile"><div class="lbl">${pct ? 'Lowest monthly income' : 'Investments last'}</div><div class="val" style="font-size:24px">${pct ? money(s.lowest) : s.investmentsRanOutAt ? 'to ' + s.investmentsRanOutAt : 'past 95'}</div></div>
      ${s.survivor ? `<div class="tile"><div class="lbl">Survivor's bills covered for life, from ${s.survivor.age}</div><div class="val" style="font-size:24px;color:${s.survivor.coveredPct >= 100 ? 'var(--sage-dark)' : 'var(--warn)'}">${s.survivor.coveredPct}%</div><div class="note">Guaranteed ${money(s.survivor.guaranteedAfter)} of ${money(s.survivor.bills)}/mo</div></div>` : ''}</div>`}
  </div>`;
}

function renderCompare(view) {
  const c = current(), r = result(), m = c.market;
  const scaleMax = scaleFor(r.traditional, r.blueprint);
  const years = []; for (let y = LAST_YEAR; y >= FIRST_YEAR; y--) years.push(y);
  view.innerHTML = `
  <div class="head"><div><div class="kicker">Step 3 of 3 · ${esc(c.name)} · ${money(c.invest)} saved</div><h1>Traditional retirement vs the Bulletproof Retirement Blueprint</h1>
    <p class="lede">Monthly income, year by year: what each plan pays every month and whether it covers the must-pay bills.</p></div>
    <div class="row">${basisToggle(c)}<a class="btn" href="#numbers">← Edit client's numbers</a><a class="btn dark" href="#report">Client report</a></div></div>
  <details class="settings"${safeSession('get') ? ' open' : ''}><summary>Scenario settings
    <span class="chip">${m.start ? 'Real markets from ' + m.start : 'Steady ' + m.growth + '% a year'}</span>
    <span class="chip">${m.method === 'pct' ? m.rate + '% withdrawals' : 'Steady ' + money(c.goal)}</span>
    <span class="chip">${m.drop ? 'Extra ' + m.drop + '% drop at ' + m.dropAge : 'No extra drop'}</span>
    <span class="chip">${c.ppaCola ? 'Payout rises with inflation' : 'Level payout'}</span>
    <span class="chip">${c.dollars === 'today' ? "Today's dollars" : 'Dollars on each check'}</span>
    <span class="chip">Income ${basisWord(c)}</span>
    ${c.filing === 'joint' && m.deathAge ? `<span class="chip" style="background:#FBE3CF">Spouse passes away at ${m.deathAge}</span>` : ''}</summary>
    <div class="body">
      <div class="row"><b style="font-size:13px">Market returns</b>
        ${PRESETS.map(([v, l, note]) => `<button type="button" class="pill" data-start="${v}" title="${note}" aria-pressed="${v === m.start}">${l}</button>`).join('')}
        <label class="row" style="margin-left:auto;font-size:13px;font-weight:600">Any start year <select class="pill" id="anyYear">${years.map((y) => `<option${y === m.start ? ' selected' : ''}>${y}</option>`).join('')}</select></label></div>
      <div class="row">
        <label class="slider">Average growth (steady and future years): ${m.growth}%<input type="range" min="0" max="8" step="0.5" value="${m.growth}" data-m="growth"></label>
        <label class="slider">Extra one-year drop: ${m.drop}%<input type="range" min="0" max="50" step="1" value="${m.drop}" data-m="drop"></label>
        <label class="slider">In the year they turn ${m.dropAge ?? c.retireAge}<input type="range" min="${c.retireAge}" max="90" step="1" value="${m.dropAge ?? c.retireAge}" data-m="dropAge"></label>
        <div class="row"><b style="font-size:13px">Money out of investments</b>
          <button type="button" class="pill" data-method="pct" aria-pressed="${m.method === 'pct'}">${m.rate}% of each year's balance</button>
          <button type="button" class="pill" data-method="fixed" aria-pressed="${m.method === 'fixed'}">Steady ${money(c.goal)} paycheck</button></div>
      </div>
      ${c.filing === 'joint' ? `<div class="row"><b style="font-size:13px">If the spouse with the pension passes away</b>
        ${[0, 70, 75, 80, 85].map((a) => `<button type="button" class="pill" data-death="${a}" aria-pressed="${(m.deathAge || 0) === a}">${a ? 'At ' + a : 'Both live to 95'}</button>`).join('')}</div>` : ''}
    </div></details>
  <section class="card"><h2>What each plan gives them</h2>${planSummaryHtml(c)}</section>
  ${legend(false)}
  <div class="panels">${panelHtml('trad', r.traditional, c, r, scaleMax)}${panelHtml('bp', r.blueprint, c, r, scaleMax)}</div>
  <section class="card"><h2>Net worth over time</h2><div class="note">The traditional plan keeps everything in the investment accounts. The proposed plan adds the Private Pension annuity and life insurance, so what's left for family comes from the investments and the death benefits. ${c.dollars === 'today' ? "In today's dollars." : 'In the dollars of each year.'}</div>${netWorthHtml(c)}</section>
  <p class="fine">${NW_NOTE} ${MARKET_NOTE} ${inflNote()} ${TAX_NOTE} With the percentage method, each year's withdrawal is that percentage of the balance at the start of the year. ${DISCLOSURE}</p>`;

  const set = (patch) => { Object.assign(current().market, patch); save(); render(); };
  $('details', view).addEventListener('toggle', (e) => safeSession(e.target.open ? 'set' : 'del'));
  view.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => set({ start: Number(b.dataset.start) })));
  view.querySelectorAll('[data-method]').forEach((b) => (b.onclick = () => set({ method: b.dataset.method })));
  view.querySelectorAll('[data-death]').forEach((b) => (b.onclick = () => set({ deathAge: Number(b.dataset.death) })));
  wireBasis(view);
  $('#anyYear', view).onchange = (e) => set({ start: Number(e.target.value) });
  view.querySelectorAll('[data-m]').forEach((inp) => (inp.onchange = () => set({ [inp.dataset.m]: Number(inp.value) })));
  mountNetWorth(view, c);
}

// What each plan gives the client, in three lines, and why the proposed plan is built in that order.
const WHY_PLAN = 'Monthly income comes first: guaranteed income for life pays the must-pay bills, so expenses are taken care of whatever the market does. The money in the Private Pension Account is protected from market losses (index credits never go below 0%), the investment accounts stay in the market to grow, and life insurance protects the family.';
function planSummaryHtml(c, dark = false) {
  const nw = netWorth(c, c.market), r = nw.r, t = r.traditional, b = r.blueprint;
  const k = (row) => (c.dollars === 'today' ? 1 : row.price);
  const gT = t.summary.guaranteedFirstYear * k(t.rows[0]), gB = b.summary.guaranteedFirstYear * k(b.rows[0]);
  const ret = nw.at(c.retireAge), end = nw.at(95);
  const termEnd = (nw.rows[0]?.age ?? c.retireAge) + (c.lifeYears ?? 0);
  const life = c.lifeType && c.lifeType !== 'none' && c.lifeDb > 0
    ? [money(c.lifeDb), c.lifeType === 'term' ? `Term: paid to family if they pass away before ${termEnd}` : 'Permanent: paid to family whenever they pass away']
    : ['Not included', 'Add life insurance on Client\'s numbers'];
  const sub = dark ? 'color:#C1C4C8' : 'color:var(--slate, #6B7480)';
  const cell = (big, small, hi) => `<td><div class="ps-big"${hi ? ' style="color:var(--sage)"' : ''}>${big}</div><div class="ps-sub" style="${sub}">${small}</div></td>`;
  return `<div class="plan-sum${dark ? ' dark' : ''}"><table>
    <thead><tr><th></th><th>Traditional plan</th><th>Bulletproof Retirement Blueprint</th></tr></thead>
    <tbody>
      <tr><th><span class="ps-n">1</span>Guaranteed monthly income for life</th>${cell(money(gT) + '/mo', `${t.summary.coveredPct}% of must-pay bills covered`)}${cell(money(gB) + '/mo', `${b.summary.coveredPct}% of must-pay bills covered`, true)}</tr>
      <tr><th><span class="ps-n">2</span>Investment accounts, kept in the market to grow</th>${cell(`${money(ret.current)} → ${money(end.current)}`, `at ${c.retireAge} → at 95; pays all of the income above guaranteed income`)}${cell(`${money(ret.invest)} → ${money(end.invest)}`, `at ${c.retireAge} → at 95; the Private Pension money is protected from market losses`)}</tr>
      <tr><th><span class="ps-n">3</span>Life insurance benefit</th>${cell('None', 'Family receives what is left in the investments')}${cell(life[0], life[1], life[0] !== 'Not included')}</tr>
    </tbody></table>
    <p class="ps-why"><b>Why:</b> ${WHY_PLAN} Guarantees depend on the insurer's claims-paying ability.</p></div>`;
}

// ---------- Net worth over time (3D) ----------
const NW_NOTE = "Net worth over time follows the same rules as the income charts: the same market years, withdrawals and taxes, values at the end of each year, in the dollars chosen under \"Show amounts as\". Years before retirement grow at the steady growth rate with the yearly contributions. Current plan: everything stays in the investment accounts. Proposed plan: the Private Pension annuity (the Private Pension Account and any EstateShield 10), the investments left after buying them and paying life insurance premiums, and life insurance. \"Value to family\" counts each annuity's death benefit and the life insurance death benefit (a term policy only while the term lasts); \"What they own\" counts account values and a permanent policy's cash value. Lifetime income payments come out of an income annuity's account value, so that value goes down once income starts while the payments keep coming for life. Index credits: the market's return each year, never below 0%, up to the product's cap. Permanent life cash value uses the growth rate from the carrier illustration; the carrier illustration governs. Guarantees depend on the insurer's claims-paying ability. Before taxes owed on pre-tax money; surrender charges not taken out.";
let nwView = 'family'; // 'family' = value to family (with life insurance), 'own' = what they own
const NW_VIEWS = { family: 'Value to family', own: 'What they own' };
function nwData(nw) {
  const fam = nwView === 'family';
  return nw.rows.map((x) => ({
    age: x.age, year: x.year, paid: x.paid,
    current: x.current,
    annuity: fam ? x.family.ppa + x.family.estate : x.annuity + x.estate,
    invest: x.invest,
    life: fam ? x.family.life : x.cash,
  }));
}
function netWorthHtml(c, dark = false) {
  const nw = netWorth(c, c.market), r = nw.r, data = nwData(nw);
  const ages = [...new Set([c.retireAge, 85, 95])].filter((a) => a >= nw.rows[0].age);
  const gIn = r.blueprint.summary.guaranteedFirstYear - r.traditional.summary.guaranteedFirstYear;
  const ink = dark ? ' style="color:#DDE0E3"' : '';
  const tileStyle = dark ? ' style="background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15);color:#fff"' : '';
  const sw = (col) => `<i class="sw" style="background:${col}"></i>`;
  const tot = (d) => d.annuity + d.invest + d.life;
  const fam = nwView === 'family';
  const lifeWord = c.lifeType === 'term' ? 'Life insurance (term death benefit)' : c.lifeType === 'perm' ? (fam ? 'Life insurance death benefit' : 'Life insurance cash value') : 'Life insurance (none entered)';
  return `<div class="row" role="group" aria-label="Net worth view" style="margin-bottom:8px">${Object.entries(NW_VIEWS).map(([k, l]) => `<button type="button" class="pill" data-nwview="${k}" aria-pressed="${k === nwView}">${l}</button>`).join('')}
      <span class="note"${ink}>${fam ? 'What family would receive at each age: investments plus death benefits.' : 'What they own: investments, annuity account values and life insurance cash value.'}</span></div>
    <div class="legend"${ink}><span>${sw('#6B7480')}Traditional plan: investment accounts</span><span>${sw('#5CA581')}Private Pension annuity${nw.hasEstate ? ' (with EstateShield 10)' : ''}</span><span>${sw('#C1C4C8')}Investment accounts</span><span>${sw(dark ? '#F6F7F9' : '#20252D')}${lifeWord}</span></div>
    <div class="nw3d" style="margin-top:8px"></div>
    <div class="note"${ink}>Starts at age ${nw.rows[0].age}${nw.rows[0].age < c.retireAge ? ` (today), with growth and contributions until retirement at ${c.retireAge}` : ''}. Drag to turn the chart, hover a bar for the numbers, double-click to reset.</div>
    <div class="tiles" style="margin-top:12px">${ages.map((a) => { const i = nw.rows.findIndex((x) => x.age === a); const d = data[i < 0 ? data.length - 1 : i]; const diff = tot(d) - d.current; return `<div class="tile"${tileStyle}><div class="lbl"${ink}>${fam ? 'Value to family' : 'Net worth'} at ${a}</div><div class="val" style="font-size:19px"><span style="opacity:.65;font-weight:500">${money(d.current)}</span> → <span style="color:${diff >= 0 ? 'var(--sage)' : 'inherit'}">${money(tot(d))}</span></div><div class="note"${ink}>${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))} with the proposed plan</div></div>`; }).join('')}
    <div class="tile"${tileStyle}><div class="lbl"${ink}>Guaranteed income for life</div><div class="val" style="font-size:22px;color:var(--sage)">+${money(gIn)}/mo</div><div class="note"${ink}>${nw.at(95).paid ? money(nw.at(95).paid) + ' paid by the Private Pension Account by 95' : 'with the proposed plan'}</div></div></div>`;
}
function mountNetWorth(view, c, dark = false, height = 440) {
  const host = view.querySelector('.nw3d');
  if (!host) return;
  const nw = netWorth(c, c.market);
  netWorth3d(host, nwData(nw), { dark, height, money, labels: { current: 'Traditional plan', proposed: 'Proposed plan', annuity: 'Private Pension annuity', life: 'Life insurance' } });
  view.querySelectorAll('[data-nwview]').forEach((b) => (b.onclick = () => { nwView = b.dataset.nwview; render(); }));
}

// ---------- Meeting mode ----------
// ---------- Client report (print or save as PDF) ----------
function renderReport(view) {
  const c = current(), r = result(), b = r.blueprint, t = r.traditional, first = b.rows[0], last = b.rows[b.rows.length - 1];
  const scaleMax = scaleFor(t, b);
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const p = r.product;
  const stateName = c.state ? STATES.find((x) => x.code === c.state)?.name ?? c.state : `${c.stateTax}% flat rate`;
  const ppaName = p.kind === 'quote' ? 'Private Pension Account' : `Private Pension Account (American Equity ${p.name})`;
  const parts = [['Social Security', first.sources.ss, C.ss], ['Pension', first.sources.pension, C.pension], ['Private Pension Account', first.sources.ppa, C.ppa], ['From investments', first.fromInvestments, C.inv]].filter((x) => x[1] > 0);
  const repl = c.takeHome ? Math.round((first.income / c.takeHome) * 100) : null;
  const fades = b.summary.coveredPctLastYear < b.summary.coveredPct;
  const sv = survivorResult();
  const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
  const ppaLine = r.client.ppaAmount > 0
    ? p.kind === 'growth' ? `${money(r.client.ppaAmount)} into American Equity ${esc(p.name)} (safe growth, no lifetime income)`
      : `${money(r.client.ppaAmount)} paying ${money(r.client.ppaPayout)}/mo for life${p.inputs?.startAge > c.retireAge ? ` from age ${p.inputs.startAge}` : ''}${c.filing === 'joint' ? (c.ppaJoint ? ', joint life' : ', single life') : ''}`
    : 'None';
  const takeaways = [
    `With the Blueprint, guaranteed income for life is <b>${money(b.summary.guaranteedFirstYear)}/mo</b>, compared with ${money(t.summary.guaranteedFirstYear)}/mo if everything stays invested.`,
    `That covers <b>${b.summary.coveredPct}%</b> of must-pay bills of ${money(c.bills)}/mo, compared with ${t.summary.coveredPct}%.`,
    `Retiring into the markets that started in ${c.market.start || 'a steady average year'}, income falls below the bills line in <b>${b.summary.yearsBelowBills}</b> of ${b.rows.length} years with the Blueprint, and ${t.summary.yearsBelowBills} years with the traditional plan.`,
    fades ? `Inflation: part of the guaranteed income is fixed in dollars, so by ${last.age} it covers ${b.summary.coveredPctLastYear}% of today's bills. The money left invested is there to help close that gap.` : '',
    sv && sv.r.blueprint.summary.survivor ? `If the spouse with the pension passes away at ${sv.age}, guaranteed income covers <b>${sv.r.blueprint.summary.survivor.coveredPct}%</b> of the survivor's bills with the Blueprint, compared with ${sv.r.traditional.summary.survivor.coveredPct}%.` : '',
  ].filter(Boolean);
  view.innerHTML = `
  <div class="no-print report-bar"><a class="btn" href="#compare">← Back</a><span class="note">Opens your browser's print window: choose <b>Save as PDF</b> to email it.</span><button type="button" class="btn primary" id="printReport">Download PDF</button></div>
  <article class="report">
    <header class="rep-head"><div class="brand-mark"><b>FK</b> MANAGEMENT</div><div class="note" style="text-align:right">Prepared ${today}${profile?.name ? `<br>by <b>${esc(profile.name)}</b>${profile.title ? ', ' + esc(profile.title) : ''}` : ''}</div></header>
    <div><div class="kicker">Retirement Paycheck Plan</div><h1>${esc(c.name)}</h1>
      <p class="lede">How your income sources work together once work stops, and how a Private Pension Account helps cover your must-pay bills for life. Amounts are monthly, ${basisWord(c)}, ${c.dollars === 'today' ? "in today's dollars" : 'in the dollars paid each year, with bills rising with prices'}.</p></div>

    <section class="rep-sec"><h2>What each plan gives you</h2>${planSummaryHtml(c)}</section>

    <section class="rep-sec"><h2>Your retirement paycheck at ${c.retireAge}</h2>
      <div class="tiles">
        <div class="tile"><div class="lbl">Take-home pay today</div><div class="val">${money(c.takeHome)}</div></div>
        <div class="tile"><div class="lbl">Retirement paycheck</div><div class="val">${money(first.income)}</div><div class="note">${repl ? repl + '% of today\'s take-home pay' : ''}</div></div>
        <div class="tile hero"><div class="lbl">% of Expenses Covered for Life</div><div class="val">${b.summary.coveredPct}%</div><div class="lbl">of ${money(c.bills)}/mo must-pay bills</div></div>
        <div class="tile"><div class="lbl">Estimated taxes</div><div class="val">${money(first.tax)}</div><div class="note">federal + ${esc(stateName)}</div></div>
      </div>
      <div class="rep-bar">${parts.map(([n, v, col]) => `<div style="width:${(v / first.income) * 100}%;background:${col};color:${col === C.inv || col === C.ppa ? '#20252D' : '#fff'}">${money(v)}</div>`).join('')}</div>
      <div class="legend">${parts.map(([n, v, col]) => `<span><i class="sw" style="background:${col}"></i>${n}: ${money(v)}</span>`).join('')}</div>
    </section>

    <section class="rep-sec"><h2>What this plan shows</h2><ul class="facts">${takeaways.map((x) => `<li>${x}</li>`).join('')}</ul></section>

    <section class="rep-sec rep-break"><h2>Traditional retirement vs the Bulletproof Retirement Blueprint</h2>
      <div class="note">Every year from ${c.retireAge} to 95, using ${c.market.start ? 'actual market history starting in ' + c.market.start : 'a steady ' + c.market.growth + '% a year'}.</div>
      ${legend(false)}
      <div class="panels">${panelHtml('trad', t, c, r, scaleMax)}${panelHtml('bp', b, c, r, scaleMax)}</div>
    </section>

    ${sv ? `<section class="rep-sec"><h2>If the spouse with the pension passes away at ${sv.age}</h2>
      <div class="note">The survivor keeps the larger Social Security check, ${c.pensionSurvivorPct}% of the pension${r.client.ppaPayout ? ` and ${c.ppaJoint ? 'all' : 'none'} of the Private Pension payout` : ''}, and files taxes as single.</div>
      ${survivorCompare(sv)}</section>` : ''}

    ${p.kind === 'quote' ? '' : `<section class="rep-sec rep-break">${contractHtml(c, r)}</section>`}

    ${rothOpts(c).inPresentation ? (() => { const rp = rothPlan(c, c.market, rothOpts(c)), h = rothHeadline(rp); return `<section class="rep-sec rep-break"><h2>Tax plan: Roth conversions</h2>
      <div class="big sage" style="font-size:30px;font-weight:800">${h.big}</div><p style="margin:0">${h.say}</p>${rothTiles(rp)}${bonusHtml(rp)}${rothChart(rp, { height: 220 })}<p class="fine">${ROTH_NOTE}${rp.bonus ? ' ' + bonusNote(rp.bonus.key) : ''}</p></section>`; })() : ''}

    <section class="rep-sec"><h2>The numbers this plan uses</h2>
      <table class="rep-table">
        ${row('Social Security at ' + c.retireAge, money(r.client.ss) + '/mo' + (c.filing === 'joint' && r.client.ssSpouse ? ` (${money(r.client.ssOwn)} + ${money(r.client.ssSpouse)})` : ''))}
        ${row('Pension', c.pension ? money(c.pension) + '/mo' + (c.pensionCola ? ', rises with inflation' : ', level') + (c.filing === 'joint' ? `; spouse keeps ${c.pensionSurvivorPct}%` : '') : 'None')}
        ${row('Investment accounts', money(c.invest) + ` (${c.pretaxPct}% pre-tax)`)}
        ${row(ppaName, ppaLine)}
        ${row('Must-pay bills', money(c.bills) + '/mo')}
        ${row('Paycheck goal', money(c.goal) + '/mo ' + basisWord(c))}
        ${row('Taxes', `${c.filing === 'joint' ? 'Married filing jointly' : 'Single'}, ${esc(stateName)}`)}
        ${row('Withdrawals from investments', c.market.method === 'pct' ? `${c.market.rate}% of each year's balance` : `Enough to reach ${money(c.goal)}/mo`)}
      </table>
    </section>

    <section class="rep-sec"><h2>Next steps</h2>
      <ol class="facts"><li>Review this plan with ${esc(profile?.name ? firstName() : 'your advisor')} and ask any questions.</li><li>Confirm the figures from your latest statements and Social Security estimate.</li><li>Before any decision, review the insurance company's own illustration and contract disclosures.</li></ol>
      ${profile?.name ? `<div class="rep-contact"><b>${esc(profile.name)}</b>${profile.title ? ' · ' + esc(profile.title) : ''}${profile.company ? ' · ' + esc(profile.company) : ''}<br>${[profile.phone, profile.email].filter(Boolean).map(esc).join(' · ')}${safeUrl(profile.booking) ? `<br>Book a time: <a href="${esc(profile.booking)}">${esc(profile.booking)}</a>` : ''}${profile.license ? `<br><span class="note">${esc(profile.license)}</span>` : ''}</div>` : ''}</section>

    <footer class="fine rep-fine">${DISCLOSURE} ${MARKET_NOTE} ${inflNote()} ${TAX_NOTE} American Equity product features and rates come from American Equity's published rate sheets as of ${PRODUCTS_AS_OF}; rates are set at issue and may change. FK Management · Hypothetical illustration prepared for ${esc(c.name)}.</footer>
  </article>`;
  $('#printReport', view).onclick = () => window.print();
}

// ---------- Roth conversions ----------
const ROTH_NOTE = `Roth conversion estimates: 2026 federal brackets and the client's state tax, in today's dollars, on the Bulletproof Retirement Blueprint plan. Conversion tax is paid from after-tax savings. Heirs are assumed to pay ${HEIR_TAX_PCT}% on inherited pre-tax money. Medicare surcharge (IRMAA) line: $109,000 single / $218,000 joint income (2026), counted from age 63 because Medicare looks back two years. Conversions are permanent and taxable in the year made. General information, not tax advice: confirm a conversion plan with a CPA before acting.`;
// With no bracket chosen yet, use the one that saves this client the most.
const ROTH_BRACKETS = [12, 22, 24];
function rothOpts(c) {
  const o = { ...DEFAULT_ROTH, ...(c.roth || {}) };
  if (!c.roth?.bracket) o.bracket = ROTH_BRACKETS.map((bk) => [bk, rothPlan(c, c.market, { ...o, bracket: bk }).savings]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return o;
}
const BONUS_COMMON = `Each year's conversion buys a new American Equity Roth annuity contract, so every conversion gets the product's first-year feature. The conversion tax is still owed in full; no bonus reduces it. Each contract has its own surrender charges for 10 years; taking more than the free withdrawal amount early costs a surrender charge. Rates and features are set at issue and change. Guarantees depend on American Equity's financial strength and claims-paying ability. Converting cash first and then buying the annuity inside the Roth means the bonus is not part of the amount converted; confirm with a CPA.`;
const BONUS_NOTES = {
  cash: (bp) => `${bp.name} (rate sheet 01RS1165-10B, rates effective ${BONUS_TERMS.asOf}): a ${bp.bonusPct}% premium bonus is added to the contract value${bp.feePct ? `, with the Enhanced Bonus & Liquidity Rider for a ${bp.feePct}% yearly fee for 10 years` : ''}. The bonus vests 10% a year from year 2 and is fully vested after year 10; surrendering early forfeits the unvested part. At death the bonus is fully vested with no surrender charge. Bonus contracts have lower caps than non-bonus contracts; the projection credits the market return each year, never below 0% and capped at ${bp.capPct}% (S&P 500 1-year cap), and assumes each contract's value moves back to the regular investment mix after its 10-year term.`,
  income: (bp) => `${bp.name} (rate sheet 01RS1164-10; payout factors 01RS1164-LPF-10): the 10% is not a cash bonus. It is a roll-up of 10% simple interest a year, for up to 10 years, on the Income Account Value, which is used only to figure lifetime income and cannot be withdrawn or passed to family. The rider costs ${bp.feePct}% a year of the Income Account Value, taken from the contract value. The projection starts each contract's lifetime income after 10 years, at the official payout factor, paid tax-free from the Roth and level in dollars (it buys less as prices rise); the insurer keeps paying for life even after the contract value runs out. Family receives only the remaining contract value. Index credits: market return, never below 0%, capped at ${bp.capPct}%.`,
  legacy: (bp) => `${bp.name} (rate sheet 01RS1167-10; brochure 01SB1167-10): the 35% is not a cash bonus. It is added to the Benefits Account Value, which also gets 150% of the interest credited to the contract value. The Benefits Account cannot be withdrawn; it sets lifetime income (available after 10 years) and the enhanced death benefit. The projection holds each contract to age 95 and gives family the larger of the contract value and 75% of the Benefits Account in a lump sum, limited to the greater of 125% of the surrender value and premiums grown 10% a year, and never more than 250% of premiums (100% over 5 years is also available). Index credits: market return, never below 0%, capped at ${bp.capPct}%.`,
};
const bonusNote = (key) => { const bp = BONUS_PRODUCTS[key]; return bp ? `Annuity bonus: ${BONUS_NOTES[bp.type](bp)} ${BONUS_COMMON}` : ''; };
function bonusLine(p) {
  const b = p.bonus;
  if (!b || !b.contracts.length) return '';
  if (b.type === 'income') return `Each conversion buys an ${b.name} contract whose income account grows 10% a year for 10 years: about ${money(b.incomeYearly)} a year of tax-free lifetime income from age ${b.incomeFromAge}.`;
  if (b.type === 'legacy') return `Each conversion buys an ${b.name} contract with a 35% Benefits Account bonus (${money(b.total)}): about ${money(b.legacyToFamily)} to family at 95, tax-free.`;
  return b.netCost <= 0
    ? `A ${b.bonusPct}% bonus on each conversion adds about ${money(b.total)}, more than the ${money(b.taxNow)} of tax, once it fully vests (by age ${b.fullyVestedAge}).`
    : `A ${b.bonusPct}% bonus on each conversion adds about ${money(b.total)} against ${money(b.taxNow)} of tax. Net cost after the bonus: about ${money(b.netCost)}, or ${b.netCostPct.toFixed(1)}% of what's converted, once it fully vests (by age ${b.fullyVestedAge}).`;
}
function bonusHtml(p, dark = false) {
  const b = p.bonus;
  if (!b) return '';
  const sty = dark ? ' style="background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15);color:#fff"' : '';
  const lbl = dark ? ' style="color:#DDE0E3"' : '';
  const t = (label, val, note, color) => `<div class="tile"${sty}><div class="lbl"${lbl}>${label}</div><div class="val" style="font-size:26px${color ? ';color:' + color : ''}">${val}</div><div class="note"${lbl}>${note}</div></div>`;
  const n = b.contracts.length, contractsNote = `${n} new ${b.name} contract${n === 1 ? '' : 's'}, one per conversion year`;
  const taxTile = t('Tax paid on the conversions', money(b.taxNow), `${b.taxPct.toFixed(1)}% of the ${money(p.with.converted)} converted`);
  if (b.type === 'income') return `<div class="tiles">${taxTile}
    ${t('Income account roll-up (10% a year, 10 years)', '+' + money(b.total), `Not cash: it only sets lifetime income. ${contractsNote}`, 'var(--sage)')}
    ${t('Tax-free lifetime income', money(b.incomeYearly) + '/yr', `From age ${b.incomeFromAge}, for life, level in dollars`, 'var(--sage)')}</div>`;
  if (b.type === 'legacy') return `<div class="tiles">${taxTile}
    ${t('Benefits Account bonus (35%)', '+' + money(b.total), `Not cash: it sets the death benefit and income after 10 years. ${contractsNote}`, 'var(--sage)')}
    ${t('To family from these contracts, at 95', money(b.legacyToFamily), `Tax-free. All savings to family: ${money(p.with.leftForFamily)}, vs ${money(b.plainFamily)} with the conversions kept invested`, p.with.leftForFamily >= b.plainFamily ? 'var(--sage)' : '')}</div>`;
  return `<div class="tiles">${taxTile}
    ${t(`Bonus credited (${b.bonusPct}% on each conversion)`, money(b.total), contractsNote, 'var(--sage)')}
    ${t(b.netCost <= 0 ? 'Bonus is larger than the tax by' : 'Net cost after the bonus', money(Math.abs(b.netCost)), b.netCost <= 0 ? `Fully vested by age ${b.fullyVestedAge}` : `${b.netCostPct.toFixed(1)}% of what's converted, fully vested by age ${b.fullyVestedAge}`, b.netCost <= 0 ? 'var(--sage)' : '')}
  </div>`;
}
function bonusTable(b) {
  if (b.type === 'income') return `<thead><tr><th>Age</th><th>Converted</th><th>Income account after 10 years</th><th>Lifetime income, from age</th></tr></thead><tbody>
    ${b.contracts.map((k) => `<tr><td>${k.age}</td><td>${money(k.premium)}</td><td>${money(k.premium * 2)}</td><td>${k.incomeYearly ? money(k.incomeYearly) + '/yr from ' + k.incomeAge : 'Starts at ' + k.incomeAge}</td></tr>`).join('')}</tbody>`;
  if (b.type === 'legacy') return `<thead><tr><th>Age</th><th>Converted</th><th>Benefits Account bonus</th><th>To family at 95</th><th>Surrender charge ends</th></tr></thead><tbody>
    ${b.contracts.map((k) => `<tr><td>${k.age}</td><td>${money(k.premium)}</td><td>${money(k.bonus)}</td><td>${money(k.toFamily)}</td><td>Age ${k.vestedAge}</td></tr>`).join('')}</tbody>`;
  return `<thead><tr><th>Age</th><th>Converted</th><th>Bonus</th><th>Bonus vested at 70</th><th>Surrender charge ends / fully vested</th></tr></thead><tbody>
    ${b.contracts.map((k) => `<tr><td>${k.age}</td><td>${money(k.premium)}</td><td>${money(k.bonus)}</td><td>${money(k.age < 70 ? (k.bonus * Math.min(100, (70 - k.age) * 10)) / 100 : 0)}</td><td>Age ${k.vestedAge}</td></tr>`).join('')}</tbody>`;
}
const BONUS_TIP = {
  cash: (o) => `The tax is still paid in full; the bonus earns it back on paper as it vests. Bonus contracts grow less in strong markets and never lose value in down years.${o.bonus === 'ASB10E' ? " The 24% option's 0.95% yearly fee takes about 9% of the value over 10 years, so it usually ends behind the 17% option; it buys more penalty-free withdrawals (12% a year)." : ''}`,
  income: () => 'The 10% is a roll-up on the income account, not money the client can withdraw. It pays off as tax-free lifetime income from the Roth.',
  legacy: () => "The 35% goes to the Benefits Account, not the cash value. It pays off as a larger tax-free benefit for family, within the contract's limits.",
};
const rmdMoney = (v) => (v < 100 ? 'None' : money(v) + '/yr');
function rothChart(p, { dark = false, height = 240 } = {}) {
  const W = 900, H = height, L = 64, R = 12, T = 14, B = 30;
  const rows = p.without.rows, n = rows.length;
  const maxV = Math.max(1, ...rows.map((x) => x.pretax), ...p.with.rows.map((x) => x.pretax));
  const x = (i) => L + ((W - L - R) * i) / (n - 1);
  const y = (v) => T + (H - T - B) * (1 - v / maxV);
  const line = (arr) => arr.map((r0, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r0.pretax).toFixed(1)}`).join('');
  const ink = dark ? '#DDE0E3' : '#6B7480';
  const bw = ((W - L - R) / n) * 0.6;
  const ticks = [0, 0.5, 1].map((f) => `<text x="${L - 8}" y="${y(maxV * f) + 4}" text-anchor="end" font-size="12" fill="${ink}">${money(maxV * f)}</text><line x1="${L}" x2="${W - R}" y1="${y(maxV * f)}" y2="${y(maxV * f)}" stroke="${dark ? 'rgba(255,255,255,.12)' : '#E6E8EB'}"/>`).join('');
  const bars = p.with.rows.map((r0, i) => (r0.conversion ? `<rect x="${x(i) - bw / 2}" y="${y(r0.conversion)}" width="${bw}" height="${y(0) - y(r0.conversion)}" fill="${C.ppa}" opacity=".35"><title>Age ${r0.age}: convert ${money(r0.conversion)}</title></rect>` : '')).join('');
  const ages = rows.map((r0, i) => (r0.age % 5 === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="${ink}">${r0.age}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Pre-tax savings by age, with and without Roth conversions">${ticks}${bars}
    <path d="${line(rows)}" fill="none" stroke="${dark ? '#C1C4C8' : '#6B7480'}" stroke-width="3" stroke-dasharray="7 5"/>
    <path d="${line(p.with.rows)}" fill="none" stroke="${C.ppa}" stroke-width="4"/>${ages}</svg>
    <div class="legend"${dark ? ' style="color:#DDE0E3"' : ''}><span><i style="width:18px;border-top:3px dashed currentColor;display:inline-block"></i>Pre-tax savings, no conversions</span><span><i class="sw" style="background:${C.ppa}"></i>Pre-tax savings, with conversions</span><span><i class="sw" style="background:${C.ppa};opacity:.35"></i>Amount converted that year</span></div>`;
}
function rothHeadline(p) {
  const o = p.opts;
  if (!p.convYears.length) return { big: 'No conversion room', say: `Their income already reaches the top of the ${o.bracket}% bracket${o.irmaa ? ' or the Medicare surcharge line' : ''} in these years, or there is no pre-tax money to convert.` };
  const a = p.convYears[0].age, z = p.convYears[p.convYears.length - 1].age;
  return {
    big: `Convert about ${money(p.avgConversion)} a year`,
    say: `From age ${a} to ${z}, up to the top of the ${o.bracket}% tax bracket. That's ${money(p.with.converted)} moved to Roth in total, with about ${money(p.taxNow)} of tax paid along the way.${p.bonus ? ' ' + bonusLine(p) : ''}`,
  };
}
function rothTiles(p, dark = false) {
  const tile = (label, a, b, good, note = '') => `<div class="tile"${dark ? ' style="background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15);color:#fff"' : ''}><div class="lbl"${dark ? ' style="color:#DDE0E3"' : ''}>${label}</div>
    <div class="val" style="font-size:24px"><span style="opacity:.6;font-weight:500">${a}</span> → <span style="color:${good ? 'var(--sage)' : 'var(--warn)'}">${b}</span></div>${note ? `<div class="note"${dark ? ' style="color:#C1C4C8"' : ''}>${note}</div>` : ''}</div>`;
  return `<div class="tiles">
    ${tile(`Required withdrawal at ${p.window.rmdAge}`, rmdMoney(p.without.rmdFirst), rmdMoney(p.with.rmdFirst), p.with.rmdFirst <= p.without.rmdFirst, 'Forced out of pre-tax accounts, and taxed')}
    ${tile('Total taxes, you + your family', money(p.without.totalTax), money(p.with.totalTax), p.savings >= 0, p.savings >= 0 ? `${money(p.savings)} less in total` : `${money(-p.savings)} more: converting doesn't pay off here`)}
    ${tile('Left for family after taxes, at 95', money(p.without.leftForFamily), money(p.with.leftForFamily), p.familyGain >= 0, 'Roth money passes to heirs tax-free')}
  </div>`;
}
function renderRoth(view) {
  const c = current(), o = rothOpts(c), win = rothWindow(c);
  const p = rothPlan(c, c.market, o);
  const alt = ROTH_BRACKETS.map((bk) => [bk, rothPlan(c, c.market, { ...o, bracket: bk }).savings]);
  const best = alt.reduce((a, b) => (b[1] > a[1] ? b : a));
  const h = rothHeadline(p);
  const ages = []; for (let a = win.first; a <= Math.max(win.last, win.first); a++) ages.push(a);
  const setOpt = (patch) => { current().roth = { ...rothOpts(current()), ...patch }; save(); render(); };
  view.innerHTML = `
  <div class="head"><div><div class="kicker">Tax plan · ${esc(c.name)}</div><h1>Roth conversions</h1>
    <p class="lede">Move some pre-tax savings to a Roth in the low-tax years after retirement. They pay tax now at a lower rate, so less is forced out (and taxed) later, and their family inherits tax-free money.</p></div>
    <div class="row"><button type="button" class="btn ${o.inPresentation ? '' : 'primary'}" id="rothPresent" aria-pressed="${o.inPresentation}">${o.inPresentation ? '✓ In the client presentation · Remove' : 'Add to client presentation'}</button></div></div>
  <section class="card"><div class="row" style="gap:20px;align-items:flex-end">
    <div><div class="lbl" style="font-size:13px;font-weight:600;margin-bottom:6px">Fill each year up to the top of the</div>
      <div class="row">${alt.map(([bk, sv]) => `<button type="button" class="pill" data-bracket="${bk}" aria-pressed="${o.bracket === bk}">${bk}% bracket${bk === best[0] && sv > 0 ? ' ★' : ''}</button>`).join('')}</div></div>
    <label class="field" style="width:120px"><span>From age</span><select class="text-input" id="rFrom">${ages.map((a) => `<option${a === (o.startAge ?? win.first) ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <label class="field" style="width:120px"><span>To age</span><select class="text-input" id="rTo">${ages.map((a) => `<option${a === (o.endAge ?? win.last) ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" id="rIrmaa"${o.irmaa ? ' checked' : ''}>Stay under the Medicare surcharge line (${money(IRMAA_2026[c.filing])} income)</label></div>
    <div class="note">★ saves the most for this client. The best years are usually after work stops and before required withdrawals start at ${win.rmdAge}. Start planning 5 to 10 years before retirement.</div></section>
  <section class="card"><div class="row" style="gap:20px;align-items:flex-end">
    <label class="field" style="min-width:340px"><span>Annuity bonus on each conversion</span>
      <select class="text-input" id="rBonus"><option value="none"${p.bonus ? '' : ' selected'}>No bonus</option>
      ${Object.entries(BONUS_PRODUCTS).sort((x, y) => x[1].bonusPct - y[1].bonusPct).map(([k, bp]) => `<option value="${k}"${o.bonus === k ? ' selected' : ''}>${bp.bonusPct}% · ${bp.name}${bp.type === 'income' ? ' (income roll-up)' : bp.type === 'legacy' ? ' (legacy bonus)' : ''}</option>`).join('')}</select></label>
    <div class="note" style="flex:1;min-width:260px">Each year's conversion buys a new Roth annuity contract, so every conversion gets the product's first-year bonus.</div></div>
    ${p.bonus ? `${bonusHtml(p)}
    <table class="ledger" style="margin-top:12px">${bonusTable(p.bonus)}</table>
    <div class="note" style="margin-top:8px">${BONUS_TIP[p.bonus.type](o)}</div>` : ''}
  </section>
  <section class="summary" style="flex-direction:column;align-items:flex-start;gap:6px"><div class="lbl">Recommendation</div><div class="big sage">${h.big}</div><div style="font-size:16px;max-width:900px">${h.say}</div></section>
  ${rothTiles(p)}
  <section class="card"><h2>Pre-tax savings by age</h2><div class="note">Less pre-tax money means smaller required withdrawals and less taxable money left to heirs.</div>${rothChart(p)}</section>
  <details class="settings"><summary>Year by year</summary><div class="body" style="overflow-x:auto"><table class="ledger"><thead><tr><th>Age</th><th>Convert</th><th>Tax on it</th><th>Pre-tax savings</th><th>Required withdrawal</th><th>Total tax that year</th></tr></thead><tbody>
    ${p.with.rows.filter((x) => x.age <= win.rmdAge + 10).map((x) => `<tr><td>${x.age}</td><td>${x.conversion ? money(x.conversion) : '–'}</td><td>${x.conversionTax > 0.5 ? money(x.conversionTax) : '–'}</td><td>${money(x.pretax)}</td><td>${x.rmd ? money(x.rmd) : '–'}</td><td>${money(x.tax)}</td></tr>`).join('')}
  </tbody></table></div></details>
  <p class="fine">${ROTH_NOTE}${p.bonus ? ' ' + bonusNote(p.bonus.key) : ''} ${MARKET_NOTE}</p>`;
  view.querySelectorAll('[data-bracket]').forEach((b) => (b.onclick = () => setOpt({ bracket: Number(b.dataset.bracket) })));
  $('#rFrom', view).onchange = (e) => setOpt({ startAge: Number(e.target.value) });
  $('#rTo', view).onchange = (e) => setOpt({ endAge: Number(e.target.value) });
  $('#rIrmaa', view).onchange = (e) => setOpt({ irmaa: e.target.checked });
  $('#rothPresent', view).onclick = () => setOpt({ inPresentation: !o.inPresentation });
  $('#rBonus', view).onchange = (e) => setOpt({ bonus: e.target.value });
}

let slide = 1;
function renderMeeting(view) {
  const c = current(), r = result(), b = r.blueprint, first = b.rows[0], m = c.market;
  const total = first.income;
  const parts = [['Social Security', first.sources.ss, '#FFFFFF', '#20252D'], ['Pension', first.sources.pension, C.pension, '#fff'], ['Private Pension Account', first.sources.ppa, C.ppa, '#20252D'], ['Investments', first.fromInvestments, C.inv, '#20252D']].filter((p) => p[1] > 0);
  const pct = c.takeHome ? Math.round((total / c.takeHome) * 100) : null;
  const slides = [
    () => `<div class="eyebrow">Today</div><div class="huge">You take home ${money(c.takeHome)} a month.</div><div class="say">Let's make sure a paycheck keeps coming after work stops.</div>`,
    () => `<div class="eyebrow">Your retirement paycheck from ${c.retireAge}, ${basisWord(c)}</div><div class="huge">${money(total)}<span style="font-size:40px;font-weight:500"> a month</span></div>
      ${pct ? `<div class="say">That's ${pct}% of what you take home today.</div>` : ''}
      <div class="stack">${parts.map(([n, v, bg, fg]) => `<div style="width:${(v / total) * 100}%;background:${bg};color:${fg}">${money(v)}</div>`).join('')}</div>
      <div style="display:flex;margin-top:12px;font-size:18px;color:#DDE0E3">${parts.map(([n, v]) => `<div style="width:${(v / total) * 100}%">${n}</div>`).join('')}</div>`,
    () => `<div class="eyebrow">Your must-pay bills, paid by guaranteed income</div><div class="huge">${b.summary.coveredPct}% of Expenses Covered for Life.</div>
      <div class="say">Social Security${first.sources.pension ? ', your pension' : ''} and your Private Pension Account pay ${money(b.summary.guaranteedFirstYear)} a month. Your must-pay bills are ${money(c.bills)}.${b.summary.coveredPctLastYear < b.summary.coveredPct ? ` Part of that income is fixed in dollars, so we'll plan for rising prices too.` : ''}</div>`,
    () => `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">What if you retire into a rough decade?</div><div class="huge" style="font-size:44px">${m.start ? 'Real market returns, starting ' + m.start : 'A steady ' + m.growth + '% every year'}</div></div>
      <div class="row">${[[1966, 'Retire into 1966'], [2000, 'Retire into 2000'], [2008, 'Retire into 2008'], [0, 'Steady average']].map(([v, l]) => `<button type="button" class="pill" data-start="${v}" aria-pressed="${v === m.start}">${l}</button>`).join('')}</div></div>
      <div class="panels">${panelHtml('trad', r.traditional, c, r, scaleFor(r.traditional, r.blueprint), true)}${panelHtml('bp', r.blueprint, c, r, scaleFor(r.traditional, r.blueprint), true)}</div>
      <div style="margin-top:14px">${legend(true)}</div>`,
    () => `<div class="eyebrow">What you own and what family receives</div><div class="huge" style="font-size:44px">Traditional plan vs the proposed plan, over time</div><div style="margin-top:14px">${netWorthHtml(c, true)}</div>`,
    ...(rothOpts(c).inPresentation ? [() => { const p = rothPlan(c, c.market, rothOpts(c)), h = rothHeadline(p); return `<div class="eyebrow">Keep more of it after taxes: Roth conversions</div><div class="huge" style="font-size:52px">${h.big}</div><div class="say">${h.say}</div><div style="margin-top:22px">${p.bonus ? bonusHtml(p, true) : rothTiles(p, true)}</div>`; }] : []),
    ...(survivorResult() ? [() => { const sv = survivorResult(); return `<div class="eyebrow">If one of you passes away at ${sv.age}</div><div class="huge" style="font-size:52px">Will the one left behind still have their bills covered?</div><div style="margin-top:24px">${survivorCompare(sv, true)}</div>`; }] : []),
    () => `<div class="eyebrow">What you get with each plan</div><div class="huge" style="font-size:52px">Income first. Your money protected. Room to grow.</div><div style="margin-top:24px">${planSummaryHtml(c, true)}</div>`,
    () => `<div class="eyebrow">Your next step</div><div class="huge">Pick the Private Pension option that fits you.</div>
      <div class="row" style="margin-top:36px"><a class="btn primary" style="min-height:60px;font-size:20px;color:#20252D" href="${esc(safeUrl(profile?.booking) || 'https://booking.financekeem.com')}" target="_blank" rel="noopener">Book our follow-up</a></div>`,
  ];
  slide = Math.min(Math.max(1, slide), slides.length);
  view.innerHTML = `<div class="meeting" role="dialog" aria-label="Meeting mode">
    <div class="top"><div class="brand" style="font-size:22px;margin:0"><b>FK</b> MANAGEMENT</div><div style="color:#C1C4C8">${esc(c.name)} · Retirement plan review</div><a class="btn" href="#paycheck" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.3)">Exit meeting mode</a></div>
    <div class="stage">${slides[slide - 1]()}</div>
    <div class="bottom"><p class="fine">${slide === 4 ? MARKET_NOTE + ' ' : ''}${slide === 5 ? NW_NOTE + ' ' : ''}${rothOpts(c).inPresentation && slide === 6 ? ROTH_NOTE + ' ' + (BONUS_PRODUCTS[rothOpts(c).bonus] ? bonusNote(rothOpts(c).bonus) + ' ' : '') : ''}Hypothetical example in today's dollars. Not a carrier illustration or investment advice. A Private Pension Account is an annuity contract issued by an insurance company; its guarantees depend on the insurer's claims-paying ability.</p>
      <div class="nav"><button type="button" id="prev" aria-label="Previous slide">‹</button><div class="dots">${slides.map((_, i) => `<i class="${i + 1 === slide ? 'on' : ''}"></i>`).join('')}</div><button type="button" id="next" class="next" aria-label="Next slide">›</button></div></div></div>`;
  $('#prev', view).onclick = () => { slide--; render(); };
  $('#next', view).onclick = () => { slide++; render(); };
  view.querySelectorAll('[data-start]').forEach((btn) => (btn.onclick = () => { current().market.start = Number(btn.dataset.start); save(); render(); }));
  if (slide === 5) mountNetWorth(view, c, true, 400);
}
document.addEventListener('keydown', (e) => {
  if (route() !== 'meeting') return;
  if (e.key === 'ArrowRight') { slide++; render(); }
  if (e.key === 'ArrowLeft') { slide--; render(); }
  if (e.key === 'Escape') location.hash = '#paycheck';
});

// ---------- Account: sign-in gate, profile, welcome ----------
const PROFILE_FIELDS = [
  ['name', 'Your name', 'As clients should see it on reports', 'text'],
  ['title', 'Title', 'For example: Retirement Income Specialist', 'text'],
  ['company', 'Company', '', 'text'],
  ['phone', 'Phone', '', 'tel'],
  ['email', 'Email', '', 'email'],
  ['booking', 'Booking link', 'Optional: for example, booking.financekeem.com', 'text'],
  ['license', 'License line', 'Optional: for example, Licensed insurance agent, NPN 1234567', 'text'],
];
const firstName = () => (profile?.name || '').trim().split(/\s+/)[0] || 'your advisor';
// Accepts a link typed the way people type it ("booking.financekeem.com", "www.example.com/book"):
// adds https:// and drops a "www." put in front of a subdomain (www.booking.example.com).
function normalizeUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  if (/^http:\/\//i.test(u)) u = 'https://' + u.slice(7);
  if (!/^https:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  try {
    const url = new URL(u);
    if (!url.hostname.includes('.')) return '';
    const parts = url.hostname.split('.');
    if (parts[0] === 'www' && parts.length > 3) url.hostname = parts.slice(1).join('.');
    return url.href.replace(/\/$/, url.pathname === '/' && !url.search && !url.hash ? '' : '/');
  } catch { return ''; }
}
const safeUrl = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '');

function renderGate(view, kind) {
  document.body.classList.add('gate');
  if (kind === 'connecting') {
    view.innerHTML = `<div class="gate-card"><div class="brand-mark"><b>FK</b> MANAGEMENT</div><h1>Retirement Paycheck</h1><p class="lede">Signing you in…</p></div>`;
    return;
  }
  view.innerHTML = `<div class="gate-card"><div class="brand-mark"><b>FK</b> MANAGEMENT</div><h1>Sign in to open your clients</h1>
    <p class="lede">Your profile and clients are saved to your Claude account, so they're there on any device. Sign in to claude.ai, then open this page again.</p>
    <button type="button" class="btn" id="goLocal">Continue without signing in (saved in this browser only)</button></div>`;
  $('#goLocal', view).onclick = () => { mode = 'local'; state = load(); document.body.classList.remove('gate'); render(); };
}

function renderProfile(view) {
  const setup = !profile;
  if (setup) document.body.classList.add('gate');
  const p = profile || { name: account.name || '', company: 'FK Management' };
  view.innerHTML = `<div class="${setup ? 'gate-card wide' : ''}">
    ${setup ? '<div class="brand-mark"><b>FK</b> MANAGEMENT</div>' : ''}
    <div class="head"><div>${setup ? '<div class="kicker">Welcome</div>' : ''}<h1>${setup ? 'Create your profile' : 'My profile'}</h1>
      <p class="lede">${setup ? 'Takes a minute. Your name and contact details go on every client report.' : 'Shown on every client report you create.'} Only you can see your profile and clients.</p></div></div>
    <form id="profileForm" class="card" style="max-width:640px">
      ${PROFILE_FIELDS.map(([k, label, note, type]) => `<label class="field"><span>${label}</span><input class="text-input" type="${type}" name="${k}" value="${esc(p[k] || '')}"${k === 'name' ? ' required' : ''}>${note ? `<span class="note">${note}</span>` : ''}</label>`).join('')}
      <div class="row"><button type="submit" class="btn primary">${setup ? 'Create my profile' : 'Save profile'}</button><span class="note" id="profileMsg" role="status"></span></div>
    </form></div>`;
  $('#profileForm', view).onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), next = {};
    for (const [k] of PROFILE_FIELDS) next[k] = String(fd.get(k) || '').trim();
    if (next.booking) {
      const fixed = normalizeUrl(next.booking);
      if (!fixed || !safeUrl(fixed)) { $('#profileMsg', view).textContent = "That booking link doesn't look like a web address. Try booking.financekeem.com"; return; }
      next.booking = fixed;
    }
    const btn = e.target.querySelector('button'); btn.disabled = true; $('#profileMsg', view).textContent = 'Saving…';
    try {
      await store.saveProfile(next);
      profile = next;
      document.body.classList.remove('gate');
      location.hash = '#clients';
      render();
    } catch (err) {
      btn.disabled = false;
      $('#profileMsg', view).textContent = err?.code === 'invalid_argument' ? "Your access to this app doesn't allow saving. Ask the owner to make you a Contributor or Editor." : "Couldn't save. Check your connection and try again.";
    }
  };
}

const localClients = () => { try { return JSON.parse(localStorage.getItem(KEY))?.clients || []; } catch { return []; } };
const importable = () => (mode === 'cloud' ? localClients().filter((c) => c.id !== 'sample' && !state.clients.some((x) => x.id === c.id)) : []);
function importLocal() {
  for (const c of importable()) {
    const full = { ...SAMPLE_CLIENT, ...c, market: { ...DEFAULT_MARKET, ...c.market } };
    state.clients.push(full);
    store.saveClient(full);
  }
}
function newClientData(sample) {
  const id = 'c' + Date.now();
  return sample ? { id, ...SAMPLE_CLIENT, market: blankMarket() } : { id, ...SAMPLE_CLIENT, name: 'New client', ss: 0, ssAtFra: 0, spouseSsAtFra: 0, pension: 0, invest: 0, ppaAmount: 0, ppaPayout: 0, takeHome: 0, bills: 0, goal: 0, market: blankMarket() };
}
function addClient(sample) {
  const c = newClientData(sample);
  state.clients.push(c); state.current = c.id; save(); location.hash = '#numbers'; render();
}

// Clients tab: the starting page. Start a new client or open a saved one.
const fmtDate = (t) => (t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');
function renderClients(view) {
  const n = importable().length;
  const q = (clientsQuery || '').toLowerCase();
  const list = [...state.clients].sort((a, b) => (b.updated || 0) - (a.updated || 0)).filter((c) => !q || (c.name || '').toLowerCase().includes(q));
  view.innerHTML = `<div class="head"><div><div class="kicker">${profile?.name ? 'Welcome, ' + esc(firstName()) : 'Clients'}</div><h1>Who are we planning for?</h1>
    <p class="lede">Start a new client, or open a saved one to pick up where you left off.${mode === 'cloud' ? ' Clients are saved to your account.' : ''}</p></div></div>
    <div class="start-grid">
      <button type="button" class="start-card primary" id="wNew"><span class="plus">+</span><b>New client</b><span>Start with a blank plan</span></button>
      <button type="button" class="start-card" id="wSample"><span class="plus">★</span><b>Sample household</b><span>A filled-in example to practice or demo with</span></button>
      ${n ? `<button type="button" class="start-card" id="wImport"><span class="plus">↓</span><b>Bring in ${n} client${n > 1 ? 's' : ''}</b><span>Saved earlier in this browser</span></button>` : ''}
    </div>
    <section class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <h2 style="margin:0">Saved clients <span class="note">(${state.clients.length})</span></h2>
      ${state.clients.length > 4 ? `<input class="text-input" id="clientSearch" type="search" placeholder="Search by name" aria-label="Search clients by name" value="${esc(clientsQuery || '')}" style="max-width:260px">` : ''}</div>
      ${state.clients.length ? `<ul class="client-list">${list.map((c) => `<li class="${c.id === state.current ? 'on' : ''}">
        <button type="button" class="open" data-open="${esc(c.id)}"><b>${esc(c.name || 'Unnamed client')}</b>
          <span>${esc(EMPLOYERS[c.employer]?.label || '')} · retires at ${esc(String(c.retireAge))}${c.updated ? ' · updated ' + fmtDate(c.updated) : ''}</span></button>
        <button type="button" class="ghost-d" data-open="${esc(c.id)}">Open</button>
        <button type="button" class="ghost-d" data-del="${esc(c.id)}" aria-label="Delete ${esc(c.name || 'this client')}">Delete</button></li>`).join('')}</ul>
        ${list.length ? '' : '<p class="note">No client matches that name.</p>'}`
      : '<p class="note">No saved clients yet. Start a new client above.</p>'}</section>`;
  $('#wNew', view).onclick = () => addClient(false);
  $('#wSample', view).onclick = () => addClient(true);
  if (n) $('#wImport', view).onclick = () => { importLocal(); state.current = state.clients[0]?.id; save(); render(); };
  view.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => { state.current = b.dataset.open; save(); location.hash = '#numbers'; }));
  view.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => deleteClient(b.dataset.del)));
  const s = $('#clientSearch', view);
  if (s) s.oninput = () => { clientsQuery = s.value; const pos = s.selectionStart; render(); const s2 = $('#clientSearch'); if (s2) { s2.focus(); s2.setSelectionRange(pos, pos); } };
}
let clientsQuery = '';
async function deleteClient(id) {
  const c = state.clients.find((x) => x.id === id);
  if (!c || !confirm(`Delete ${c.name || 'this client'}? This can't be undone.`)) return;
  state.clients = state.clients.filter((x) => x.id !== id);
  if (state.current === id) state.current = state.clients[0]?.id;
  if (mode === 'cloud') { try { await store.deleteClient(id); } catch { alert("Couldn't delete it from your account. Try again."); } }
  save(); render();
}

function renderAccountBox() {
  const box = $('#accountBox');
  if (!box) return;
  if (mode === 'cloud') {
    box.innerHTML = `<div class="who">${esc(profile?.name || account.name || 'Signed in')}</div><a href="#profile" data-route="profile">My profile</a><span class="save-status" id="saveStatus" role="status">Saved to your account</span>`;
  } else if (mode === 'local') {
    box.innerHTML = `<span class="save-status">Not signed in: saved in this browser only.</span>`;
  } else box.innerHTML = '';
  const n = importable().length;
  if (n) box.insertAdjacentHTML('beforeend', `<button type="button" class="ghost" id="importBtn">Bring in ${n} client${n > 1 ? 's' : ''} from this browser</button>`);
  const ib = $('#importBtn'); if (ib) ib.onclick = () => { importLocal(); render(); };
}
store.onSaveStatus((st) => {
  const el = $('#saveStatus');
  if (el) el.textContent = st === 'saving' ? 'Saving…' : st === 'error' ? "Couldn't save the last change: check your connection" : 'Saved to your account';
});

// ---------- Shell ----------
function renderClientList(r) {
  const box = $('#clientNow');
  const c = current();
  const inClient = r !== 'clients' && c;
  box.innerHTML = inClient ? `<span class="lbl">Working on</span><b>${esc(c.name || 'Unnamed client')}</b>` : '';
  // the plan pages need a client: hide them on the Clients tab until one is open
  document.querySelectorAll('.side a[data-route]').forEach((a) => { if (a.dataset.route !== 'clients') a.hidden = !inClient; });
}

const route = () => (location.hash.slice(1) || 'clients');
function render() {
  const view = $('#view');
  let r = route();
  view.replaceWith(view.cloneNode(false)); // drop old listeners
  const fresh = $('#view');
  document.body.classList.remove('gate');
  if (mode === 'connecting') return renderGate(fresh, 'connecting');
  if (mode === 'signin') return renderGate(fresh, 'signin');
  if (mode === 'cloud' && (!profile || r === 'profile')) { renderAccountBox(); return renderProfile(fresh); }
  if (r === 'welcome' || (r !== 'clients' && !current())) r = 'clients';
  document.querySelectorAll('.side a[data-route]').forEach((a) => a.classList.toggle('on', a.dataset.route === r));
  renderClientList(r);
  renderAccountBox();
  ({ clients: renderClients, numbers: renderNumbers, paycheck: renderPaycheck, compare: renderCompare, report: renderReport, roth: renderRoth, meeting: renderMeeting }[r] || renderNumbers)(fresh);
}
window.addEventListener('hashchange', () => { if (route() === 'meeting') slide = 1; render(); });

// Start: sign in through Claude when the page runs on claude.ai; otherwise this browser only.
async function boot() {
  history.replaceState(null, '', '#clients'); // every visit starts on the Clients tab
  if (!window.claude || typeof window.claude.use !== 'function') { mode = 'local'; render(); return; }
  render(); // "Signing you in…"
  const acct = await store.connect();
  if (!acct) { mode = 'signin'; render(); return; }
  account = acct;
  try {
    const [p, list] = await Promise.all([store.getProfile(), store.listClients()]);
    profile = p;
    state = { clients: list.clients.map((c) => ({ ...SAMPLE_CLIENT, ...c, market: { ...DEFAULT_MARKET, ...c.market } })), current: null };
    let cur = null; try { cur = localStorage.getItem(CUR_KEY); } catch { /* fine */ }
    state.current = state.clients.some((c) => c.id === cur) ? cur : state.clients[0]?.id;
    mode = 'cloud';
  } catch {
    mode = 'signin';
  }
  render();
}
boot();
