// State income tax for a retiree household. Brackets come from stateBrackets.js (Tax Foundation 2026).
// The retirement rules below are simplified estimates of each state's main breaks for retirees:
// they leave out income limits, phase-outs and local taxes. Confirm with the state's revenue
// department or a CPA before relying on a number, and review these rules every January.
import { STATE_BRACKETS } from './stateBrackets.js';

// Social Security: taxed (as on the federal return) only in these states (2026). Most of them exempt
// retirees under an income limit, so this overstates tax for modest incomes.
const TAXES_SOCIAL_SECURITY = { CO: 'Taxed under 65 only', CT: 'Exempt below an income limit', MN: 'Partly exempt below an income limit', MT: 'Taxed', NM: 'Exempt below an income limit', RI: 'Exempt below an income limit at full retirement age', UT: 'Taxed, with a credit that phases out', VT: 'Exempt below an income limit' };
const SS_INCOME_LIMIT_STATES = new Set(['CT', 'NM', 'RI', 'VT']); // treated as exempt (most retirees qualify)

// Retirement income breaks. Kinds of income: 'pension' (employer pension), 'ira' (401(k), IRA, annuity payouts).
//   all: every kind exempt; govOnly: government pensions exempt; perPerson: dollars exempt per person,
//   minAge: age to qualify, covers: kinds it applies to.
export const RETIREMENT_RULES = {
  AL: { pensionExempt: true, perPerson: 6000, minAge: 65, covers: ['ira'], note: 'Employer pensions exempt; $6,000 a person of 401(k)/IRA income exempt at 65+' },
  AR: { perPerson: 6000, minAge: 0, covers: ['pension', 'ira'], note: '$6,000 a person of retirement income exempt' },
  CO: { perPerson: 24000, minAge: 65, covers: ['pension', 'ira', 'ss'], note: '$24,000 a person of retirement income exempt at 65+ (Social Security fully exempt at 65+)' },
  DE: { perPerson: 12500, minAge: 60, covers: ['pension', 'ira'], note: '$12,500 a person of retirement income exempt at 60+' },
  GA: { perPerson: 65000, minAge: 65, covers: ['pension', 'ira'], note: '$65,000 a person of retirement income exempt at 65+ ($35,000 at 62–64)' },
  HI: { pensionExempt: true, note: 'Employer pensions exempt; 401(k)/IRA withdrawals taxed' },
  IL: { all: true, note: 'All retirement income exempt' },
  IA: { all: true, minAge: 55, note: 'All retirement income exempt at 55+' },
  KS: { govOnly: true, note: 'Government pensions exempt; private pensions and IRAs taxed' },
  KY: { perPerson: 31110, minAge: 0, covers: ['pension', 'ira'], note: '$31,110 a person of retirement income exempt' },
  LA: { govOnly: true, perPerson: 6000, minAge: 65, covers: ['pension', 'ira'], note: 'Government pensions exempt; $6,000 a person of other retirement income exempt at 65+' },
  MA: { govOnly: true, note: 'Government pensions exempt; private pensions and IRAs taxed' },
  MD: { perPerson: 41200, minAge: 65, covers: ['pension'], note: 'About $41,200 a person of employer-plan income exempt at 65+ (IRAs not included)' },
  MI: { household: { single: 65987, joint: 131794 }, covers: ['pension', 'ira'], note: 'Retirement income exempt up to $65,987 single / $131,794 joint' },
  MO: { govOnly: true, perPerson: 6000, minAge: 62, covers: ['pension'], note: 'Government pensions exempt; $6,000 a person of private pension exempt at 62+' },
  MS: { all: true, note: 'All retirement income exempt' },
  MT: { perPerson: 5500, minAge: 65, covers: ['pension', 'ira'], note: '$5,500 a person subtraction at 65+' },
  NJ: { household: { single: 75000, joint: 100000 }, covers: ['pension', 'ira'], incomeLimit: 150000, note: 'Up to $75,000 single / $100,000 joint of retirement income exempt if income is under $150,000' },
  NY: { govOnly: true, perPerson: 20000, minAge: 59, covers: ['pension', 'ira'], note: 'Government pensions exempt; $20,000 a person of other retirement income exempt at 59½+' },
  OK: { perPerson: 10000, minAge: 0, covers: ['pension', 'ira'], note: '$10,000 a person of retirement income exempt' },
  PA: { all: true, note: 'Retirement income exempt' },
  SC: { perPerson: 10000, minAge: 65, covers: ['pension', 'ira'], note: '$10,000 a person retirement deduction at 65+' },
  VA: { perPerson: 12000, minAge: 65, covers: ['pension', 'ira'], note: '$12,000 a person age deduction at 65+ (reduced at higher incomes)' },
};

// States that exempt military retirement pay (2026, simplified).
const MILITARY_EXEMPT = new Set(['AL', 'AZ', 'AR', 'CT', 'GA', 'HI', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MA', 'MI', 'MN', 'MS', 'MO', 'NE', 'NJ', 'NY', 'NC', 'ND', 'OH', 'OK', 'PA', 'RI', 'SC', 'WV', 'WI']);

export const STATES = Object.entries(STATE_BRACKETS)
  .map(([code, s]) => ({ code, name: s.name }))
  .sort((a, b) => a.name.localeCompare(b.name));

function bracketTax(income, brackets) {
  let tax = 0;
  for (let i = 0; i < brackets.length; i++) {
    const [lower, rate] = brackets[i];
    const upper = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity;
    if (income > lower) tax += (Math.min(income, upper) - lower) * rate;
  }
  return tax;
}

/** Plain-language summary of how the state treats a retiree, for the screen. */
export function stateSummary(code) {
  const s = STATE_BRACKETS[code];
  if (!s) return '';
  if (s.none) return code === 'WA' ? 'No income tax on wages or retirement income (Washington taxes only large capital gains).' : 'No state income tax.';
  const top = s.joint[s.joint.length - 1][1] * 100;
  const rates = s.joint.length === 1 ? `Flat ${(s.joint[0][1] * 100).toFixed(2)}%` : `${(s.joint[0][1] * 100).toFixed(2)}%–${top.toFixed(2)}%`;
  const ss = TAXES_SOCIAL_SECURITY[code] ? `Social Security: ${TAXES_SOCIAL_SECURITY[code].toLowerCase()}.` : 'Social Security not taxed.';
  const rule = RETIREMENT_RULES[code]?.note ?? 'Pensions and 401(k)/IRA withdrawals taxed';
  return `${rates}. ${ss} ${rule}.`;
}

/**
 * Yearly state tax.
 * income: { ssTaxableFederal, pension, ira } yearly dollars (ira = 401(k)/IRA withdrawals and annuity payouts)
 * who: { code, filing: 'single'|'joint', age, people, government (pension is a government pension), military }
 */
export function stateTax(income, who) {
  const s = STATE_BRACKETS[who.code];
  if (!s || s.none) return 0;
  const rule = RETIREMENT_RULES[who.code] ?? {};
  const people = who.filing === 'joint' ? who.people ?? 2 : 1;
  let { pension, ira } = income;
  let ss = TAXES_SOCIAL_SECURITY[who.code] && !SS_INCOME_LIMIT_STATES.has(who.code) ? income.ssTaxableFederal : 0;
  if (who.code === 'CO' && who.age >= 65) ss = 0;
  const gross0 = pension + ira + income.ssTaxableFederal;
  const ageOk = who.age >= (rule.minAge ?? 0);
  if (who.military && MILITARY_EXEMPT.has(who.code)) pension = 0;
  if (rule.all && ageOk) { pension = 0; ira = 0; }
  if (rule.pensionExempt) pension = 0;
  if (rule.govOnly && who.government) pension = 0;
  let allowance = 0;
  if (rule.perPerson && ageOk) allowance = rule.perPerson * people;
  if (rule.household && !(rule.incomeLimit && gross0 > rule.incomeLimit)) allowance = rule.household[who.filing];
  if (allowance) {
    const covers = rule.covers ?? ['pension', 'ira'];
    for (const k of ['pension', 'ira']) {
      if (!covers.includes(k)) continue;
      const take = Math.min(allowance, k === 'pension' ? pension : ira);
      if (k === 'pension') pension -= take; else ira -= take;
      allowance -= take;
    }
  }
  const brackets = s[who.filing];
  const std = s.std[who.filing], ex = s.exemption[who.filing];
  const taxable = Math.max(0, pension + ira + ss - (std.amount ?? 0) - (ex.amount ?? 0));
  const tax = bracketTax(taxable, brackets) - (std.credit ?? 0) - (ex.credit ?? 0);
  return Math.max(0, tax);
}
