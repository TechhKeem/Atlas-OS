# FK Retirement Paycheck (prototype)

A working first version of the retirement planning app for FK Management client meetings.
One client's numbers flow through every screen.

## Screens

1. **Client's numbers**: about them (name, employer type, birth year, retirement age), income for life
   (Social Security at full retirement age, pension, COLA yes/no), savings (investments, amount into the
   Private Pension Account, its monthly payout, inflation rider yes/no), monthly budget (take-home pay,
   must-pay bills, paycheck goal).
2. **Retirement paycheck**: today's take-home pay next to the retirement paycheck, % of Expenses Covered
   for Life, where each dollar comes from, and every year from retirement to 95.
3. **Compare plans**: Traditional (invest it all, take 4% a year) vs the Bulletproof Retirement Blueprint
   (part into a Private Pension Account), on real market history 1928–2025 or a steady average.
4. **Present to client**: full-screen meeting mode (arrow keys move between slides, Esc exits).

Clients are saved in the browser (localStorage) only. Nothing is sent anywhere.

## Run it

```bash
cd retirement-app && python3 -m http.server 8080
```

Then open http://localhost:8080/.

## Sign-in and profile

On claude.ai the app uses the viewer's Claude sign-in (no separate passwords). First visit: **Create your
profile** (name, title, company, phone, email, booking link, license line), shown on every client report.
Profile and clients are saved privately per advisor (`store.js`: `data/users/<id>/profile` and
`data/users/<id>/lists/clients/<clientId>`), so they work on any device; nobody else can read them, the
artifact's owner included. Other advisors need Contributor access to the artifact to save. Opened outside
claude.ai (e.g. `python3 -m http.server`), the app saves in that browser only. Clients saved in the browser
before sign-in can be brought in with one click.

## Client report

`#report` (4 · Client report): a printable plan for the client: paycheck, comparison graphs, survivor case,
contract table, the numbers used, next steps and every disclosure. **Download PDF** opens the browser's print
window (Save as PDF). `sample-client-report.pdf` is the sample household.

## Calculation engine (`engine/`)

- `history.js`: actual real returns of a 60/40 portfolio (60% S&P 500 with dividends, 40% 10-year
  Treasury) and CPI inflation, 1928–2025, from Aswath Damodaran, NYU Stern (`histretSP.xls`, Aug 2026).
- `socialSecurity.js`: full retirement age by birth year and the SSA claiming-age adjustments
  (5/9% a month for the first 36 months early, 5/12% beyond, 8% a year delayed credits to 70).
- `plan.js`: the year-by-year projection in today's dollars. Social Security rises with inflation; a
  pension or Private Pension payout without a COLA/rider is fixed in dollars and loses value to actual
  inflation. Withdrawals are either a % of each year's balance or whatever fills the gap to the goal
  (grossed up for tax). Required minimum distributions from pre-tax accounts start at 73 or 75.
  Survivor scenario: when the spouse with the pension dies, the survivor keeps the larger Social
  Security check, the pension's survivor share and a joint-life Private Pension payout, files single,
  and has a lower bill (a % of the couple's).
- `products.js` + `is10PayoutFactors.js`: American Equity IncomeShield 10, EstateShield 10, AssetShield 7 and 10,
  from American Equity's published rate sheets (downloaded 2026-12-12): IncomeShield 10% simple roll-up for
  10 years, 1.20% rider fee, the full Lifetime Payout Factor table (form 01RS1164-LPF-10, effective 11.04.26,
  issue age x completed years, single and joint); EstateShield 35% Benefits Account bonus, 150% multiplier,
  income after 10 years at 4.5%-6.0% by age (brochure 01SB1167-10), no rider fee; surrender schedules for all
  four (AssetShield 10 by state). Replace the tables when American Equity publishes new sheets.
- `stateTax.js` + `stateBrackets.js`: every state's 2026 brackets, deductions and exemptions (generated from the
  Tax Foundation table) plus simplified retirement breaks (Social Security, pension and IRA exclusions).
- `tax.js`: 2026 federal brackets and standard deductions (with the 65+ extra), the IRS Publication 915
  formula for taxable Social Security (thresholds not indexed, so they shrink with inflation), the
  exclusion ratio for a Private Pension bought with after-tax money, and the RMD table. Plus a flat
  state rate on income other than Social Security. Update the tables every year.

```bash
npm test
```

## Net worth over time (3D)

On Compare plans (below the monthly income charts) and as a meeting slide: a 3D bar chart (`chart3d.js`, plain canvas,
no library) by age, from the client's age today to 95. Drag to turn, hover for numbers, double-click to reset.

- **Traditional plan:** everything stays in the investment accounts.
- **Proposed plan, stacked:** the Private Pension annuity (the Private Pension Account plus any EstateShield 10), the
  investment accounts left after buying them and paying life insurance premiums, and life insurance.
- **Two views:** "Value to family" (default: annuity death benefits and the life insurance death benefit; a term policy
  only while the term lasts) and "What they own" (account values and a permanent policy's cash value).
- **Before retirement:** investments grow at the steady growth rate with the yearly contributions; contracts bought
  today earn capped index credits. The income charts start from these grown balances.

`engine/networth.js` tracks each contract with the plan's market years (index credits floored at 0% and capped, less
rider fees and lifetime income paid out). EstateShield 10: Benefits Account = premium + 35% plus 150% of the interest
credited; death benefit = 75% of it within the contract limits. Permanent life cash value grows at the net rate from the
carrier illustration. A typed-in quote has no cash value. Before taxes owed on pre-tax money and without surrender charges.

## Roth conversions (page 4)

A simple planner for moving pre-tax savings to a Roth in the low-tax years between retirement and required withdrawals
(`engine/roth.js`, tested in `test/engine.test.js`).

- **Choices:** fill each year up to the top of the 12%, 22% or 24% bracket (★ marks the one that saves the client the
  most, and it's the default until one is picked); from / to age (default: retirement age to the year before RMDs);
  stay under the 2026 Medicare surcharge (IRMAA) line, $109,000 single / $218,000 joint, from age 63.
- **Results, no conversions → with conversions:** required withdrawal at the first RMD age, total taxes for the client
  plus heirs (heirs assumed to pay 24% on inherited pre-tax money), and what's left for family at 95.
- Runs on the Bulletproof Retirement Blueprint plan. Conversion tax is paid from after-tax savings.
- **Add to client presentation** adds a "Keep more of it after taxes" slide to meeting mode and a "Tax plan: Roth
  conversions" page to the client report. It's saved with the client.
- **Annuity bonus dropdown** (No bonus, 10%, 17%, 24%, 35%): each year's conversion buys a new AssetShield BONUS 10 Roth contract (17% bonus, or 24%
  with the EBLR for 0.95% a year for 10 years; rate sheet 01RS1165-10B, effective 10.14.26), so every conversion gets
  the first-year bonus. Shows tax paid, bonus credited, and the net cost (or how much larger the bonus is), with each
  contract's bonus vesting (0% in year 1, +10% a year, full after year 10) and surrender end age. Contracts are credited
  the market return floored at 0% and capped at 6%, less any rider fee, then move back to the investment mix after 10
  years. The tax is still owed in full; the screens never say the bonus pays it.
  Two more options follow the product chosen: **10% income roll-up (IncomeShield 10)**, which doubles each contract's
  Income Account Value over 10 years and then pays tax-free lifetime income at the official payout factor; and **35%
  legacy bonus (EstateShield 10)**, added to the Benefits Account Value and paid to family as the enhanced death benefit
  (75% of the BAV, within the contract's limits). Neither is cash. The disclaimer changes with the option.
- Not included: survivor years, capital gains, the 2025–2028 senior deduction. General information, not tax advice.

## Not built yet

- Spouses of different ages, survivor benefits claimed early, capital gains, Medicare surcharges (IRMAA) outside the
  Roth planner.
- Statement upload.
