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
- `products.js`: American Equity IncomeShield 10, EstateShield 10, AssetShield 7 and AssetShield 10.
  Pick one under Savings → Product. IncomeShield: income amount = premium × (1 + roll-up % × years until
  income, up to 10), payout = income amount × payout %. EstateShield: Benefits Account = premium × 1.35,
  growing at 150% of the index credit; payout % must come from the rate sheet. AssetShield: no lifetime
  income; in the projection it earns the market's return floored at 0% and capped (assumed 6%), and is
  drawn on like savings. A contract table shows account value, income amount, rider fee, surrender
  charge, cash-out value and death benefit for 15 years. **All product figures are from third-party
  reviews and a 2024 product sheet (gathered 2026-12-12), not the current rate sheet: confirm them.**
  Surrender schedules for IncomeShield and EstateShield, and EstateShield's rider fee, were not public and
  show as "confirm".
- `stateTax.js` + `stateBrackets.js`: every state's 2026 brackets, deductions and exemptions (generated from the
  Tax Foundation table) plus simplified retirement breaks (Social Security, pension and IRA exclusions).
- `tax.js`: 2026 federal brackets and standard deductions (with the 65+ extra), the IRS Publication 915
  formula for taxable Social Security (thresholds not indexed, so they shrink with inflation), the
  exclusion ratio for a Private Pension bought with after-tax money, and the RMD table. Plus a flat
  state rate on income other than Social Security. Update the tables every year.

```bash
npm test
```

## Not built yet

- American Equity's current rate sheets (payout table by age, roll-up, caps, surrender schedules) to replace the estimates in `products.js`.
- Spouses of different ages, survivor benefits claimed early, Roth conversions, capital gains, Medicare surcharges (IRMAA).
- Statement upload, logins and a shared database.
- Compliance review of names, disclosures and method before any client sees it.
