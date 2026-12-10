# Architecture of Financial / Retirement Planning Software (eMoney, MoneyGuide, RightCapital, Income Lab, open-source engines), US, as of Dec 2026

Research method note: web search worked, but full-page fetches to several key hosts (kitces.com, help.incomelaboratory.com) were blocked by this session's network policy, and the MoneyGuide PDF found was an image-only brochure. Most findings below come from search-result summaries of vendor help centers, vendor blogs and regulator pages. Vendor-published performance claims are flagged as such. No vendor publishes its internal code architecture; "how it is built" is reconstructed from methodology docs, integration docs and open-source analogues.

## 1. Engines: deterministic cash-flow vs goals-based, and how "probability of success" is computed (MoneyGuide vs eMoney)

### Takeaway
All three major advisor platforms run a year-by-year projection (the "baseline"/"straight-line" case) and then a ~1,000-trial Monte Carlo that re-runs that same projection with randomized returns; "probability of success" = share of trials in which every funded goal is met without assets hitting zero. MoneyGuide is goals-first (goals tiered Needs/Wants/Wishes, scored against a "confidence zone"); eMoney is cash-flow-first (detailed annual ledger, Monte Carlo on top) and has moved toward an age-by-age "Confidence Age" view.

### Cited Findings
- MoneyGuide: probability of success is described as the share of simulated trials that fund all goals; a sample plan shows 71% against a 70%–90% "confidence zone"; vendor disclaimers state outputs are hypothetical, not guarantees — [MoneyGuide/Envestnet material](https://s3.amazonaws.com/static.contentres.com/media/documents/11b126c5-2267-4ecf-9893-79b65cb81913.pdf); [Envestnet eBook](https://resources.envestnet.com/i/1532497/3)
- MoneyGuide's result reflects 1,000 simulated retirements ("a client only lives one") — [Envestnet eBook](https://resources.envestnet.com/i/1532497/3); 1,000 scenarios generate the "Probability of Success" — [Kiplinger](https://kiplinger.com/article/retirement/t037-c032-s014-how-monte-carlo-analysis-can-calm-retirement-fears.html)
- MoneyGuide goals are tiered Needs / Wants / Wishes; confidence in funding all goals is lower than confidence in needs+wants, which is lower than needs only (i.e., the engine scores nested goal sets) — [Sound Mind Investing](https://soundmindinvesting.com/articles/view/easing-your-financial-fears-with-moneyguidepro); [MoneyGuide FAQ](https://www.moneyguidepro.com/ifa/home/faqs)
- MoneyGuide's "What Are You Afraid Of?" stress tests model a Great Recession loss, low returns, Social Security cuts and health-care costs, showing impact on Needs/Wants/Wishes — [Sound Mind Investing](https://soundmindinvesting.com/articles/view/easing-your-financial-fears-with-moneyguidepro)
- Confidence-zone bands are tool-specific: MoneyGuide example 70–90%; T. Rowe Price uses 80–95% — [T. Rowe Price](https://www.troweprice.com/en/us/insights/how-monte-carlo-analysis-could-improve-your-retirement-plan.html)
- eMoney: runs 1,000 trials with randomized growth rates and reports Probability of Success; if 600 of 1,000 pass, that is 60% — [eMoney blog](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/); [eMoney blog](https://emoneyadvisor.com/blog/securing-client-confidence-with-monte-carlo-simulation-in-financial-planning/)
- eMoney Goal Planner "worst" and "likely" case views analyze the bottom 80% of trials, leaving out the top 20% — [eMoney blog](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/)
- eMoney "Confidence Age": instead of a single probability at one end age, shows a score at each age across the client's life; eMoney itself calls traditional Monte Carlo "binary" (each trial pass/fail) — [eMoney thought leadership](https://emoneyadvisor.com/blog/?p=4500); [InvestmentNews](https://www.investmentnews.com/the-next-evolution-of-monte-carlo-analysis-211915)
- RightCapital: 1,000 trials; baseline projection always uses geometric mean returns — [RightCapital help: Monte Carlo Scenario Generation](https://help.rightcapital.com/knowledge-base/assumptions/monte-carlo-scenario-generation); [Probability tab](https://help.rightcapital.com/knowledge-base/retirement/analysis/probability-tab-retirement-analysis)
- Morningstar's advisor workstation documents a separate "probability calculation" and "wealth forecasting" methodology (another example of the pattern) — [Morningstar probability methodology](https://awgmain.morningstar.com/webhelp/Practice/Plans/Plan_Methodologies/Probability_calculation.htm); [Wealth forecasting methodology](https://awgmain.morningstar.com/webhelp/Practice/Plans/Plan_Methodologies/Wealth_Forecasting_Methodology.htm)
- Critique: Kitces argues calling a shortfall "failure" misreads how retirees actually adjust spending — [Kitces](https://www.kitces.com/blog/monte-carlo-one-time-vs-ongoing-retirement-planning-probability-of-success-guardrails/)

### Inferences
- Architecturally, the "goals-based vs cash-flow" difference is mostly in the data model and UI, not the math: both need (a) an annual (sometimes monthly) projection kernel that applies inflows, outflows, taxes, withdrawals-order and returns per account, and (b) a loop that calls that kernel N=1,000 times with sampled returns. Goals-based tools add a goal object with priority and a "fund needs before wants" solver; cash-flow tools expose the full ledger per year.
- A reasonable engine design: pure function `project(plan, returnPath[years][assetClass], inflationPath) -> yearlyLedger + successFlag + shortfallYear`; Monte Carlo = map over sampled paths; percentiles (10/50/90) and success rate are reductions over results. Deterministic and stochastic views share the same kernel, which is what keeps them consistent.

### Gaps
- MoneyGuide's own methodology white paper (return generation, how the zone boundaries are set, how "Needs" vs "Wants" are prioritized inside a single trial) was not retrievable; the PDF found was an image brochure.
- eMoney's correlation matrix values and exact sampling procedure are not public.

## 2. Monte Carlo methods: trials, distributions, sequence risk, historical vs stochastic, risk-based guardrails

### Takeaway
Industry default is 1,000 trials of independently drawn annual returns from a (log)normal distribution parameterized by capital market assumptions (CMAs: mean, standard deviation, correlation matrix). Income Lab instead uses historical sequences plus Monte Carlo to set spending and portfolio-value "guardrails" (default 20th percentile / 80% target), recalculated monthly. Sequence-of-returns risk is captured implicitly because each trial is a path.

### Cited Findings
- eMoney: each index has an arithmetic mean and standard deviation; uses a proprietary correlation matrix; does not replay historical periods like 2008–09 — rates are randomized from user-entered return/SD — [eMoney blog](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/)
- RightCapital: default "Standard" model is log-normal; "Legacy" option is a stochastic-volatility model; default calculation is Geometric, Arithmetic option yields higher MC returns; RightCapital calls Standard+Geometric the industry standard — [RightCapital Misc Assumptions](https://help.rightcapital.com/knowledge-base/assumptions/misc-assumptions); [FAQ](https://help.rightcapital.com/faq/advisor-portal/assumptions/misc/misc-assumptions3)
- RightCapital CMAs: default historical assumptions from 20–50 years of index data, updated annually (fixed income uses 20 years because many indices lack 50); a forward-looking set derived from J.P. Morgan Long-Term Capital Market Assumptions — [RightCapital Asset Return Assumptions](https://help.rightcapital.com/knowledge-base/assumptions/asset-return-assumptions); [Default Return Scenarios](https://help.rightcapital.com/knowledge-base/advisor-portal/models/scenarios/default-return-scenarios)
- Income Lab: evaluates 1,000+ return-and-inflation scenarios; default risk setting = 20th-percentile spending outcome (20% "risk of overspending" / 80% "risk of underspending") — [Income Lab methodology](https://help.incomelaboratory.com/en_US/methodology)
- Income Lab guardrails are expressed as portfolio balances (not withdrawal rates), derived from the whole plan (assets, income/expenses, SS timing, inflation, longevity, goals); hitting the upper guardrail raises spending back to target risk; guardrails recalculated as the plan updates monthly — [Income Lab guardrails](https://incomelaboratory.com/retirement-withdrawal-guardrails-method/); [Income Lab guide](https://incomelaboratory.com/retirement-income-guardrails-complete-guide/)
- Income Lab says its guardrails differ from Guyton-Klinger; vendor backtest claims a 3% income cut in 2008 vs 28% for Guyton-Klinger (vendor-reported, unverified) — [Income Lab guide](https://incomelaboratory.com/retirement-income-guardrails-complete-guide/)
- Foundational research: Fitzpatrick & Tharp, "Improving Retirement Distribution with Risk-Based Guardrails" (2021) — [Income Lab guide](https://incomelaboratory.com/retirement-income-guardrails-complete-guide/)
- Income Lab stresses using historical periods (2000, 2008, 1970s) vs MoneyGuide's Monte-Carlo-based stress testing (competitor framing) — [Income Lab vs MoneyGuidePro](https://incomelaboratory.com/income-lab-vs-moneyguidepro/)
- Income Lab research (summarized by Kitces) measured forecast error (Brier score) and found traditional single-CMA Monte Carlo the most error-prone; regime-based/historical approaches did better — [Kitces](https://www.kitces.com/blog/monte-carlo-models-simulation-forecast-error-brier-score-retirement-planning/) (full text not retrievable this session; summary from search)
- Kitces discusses using Monte Carlo with historical returns to address sequence risk in sustainable spending — [Kitces](https://www.kitces.com/blog/monte-carlo-simulation-historical-returns-sequence-risk-calculate-sustainable-spending-levels/)
- Critics argue Monte Carlo doesn't measure bear markets well — [WealthManagement.com](https://www.wealthmanagement.com/practice-management/why-some-advisors-just-say-no-monte-carlo-simulations)

### Inferences
- Implementation building blocks: Cholesky decomposition of the CMA covariance matrix to draw correlated normal shocks, exponentiate for log-normal; optionally a stochastic inflation series; seed control for reproducibility (needed for compliance replay). Historical mode = rolling-window or block bootstrap over annual return history (e.g., Shiller-style data as cFIREsim/FI Calc use).
- 1,000 trials x ~40 years x ~10 asset classes is cheap (well under a second in a compiled or vectorized engine); vendors run it server-side on each plan change. Income-Lab-style guardrails require a solver (bisection over spending level until the target percentile/probability is hit), i.e., many MC runs per recalculation, which argues for vectorized numerics (NumPy/Rust/Go).
- A planning MVP for a single-advisor practice could offer: deterministic projection + 1,000-trial lognormal MC + historical backtest + a spending-guardrail solver.

### Gaps
- Exact Income Lab guardrail formulas (help-center page blocked here).
- Whether eMoney/MoneyGuide support fat-tailed or regime-switching distributions in 2026 (not found).

## 3. Data aggregation, custodian feeds, CRM integrations, APIs

### Takeaway
Planning tools buy aggregation rather than build it: MoneyGuide offers MX or Yodlee; RightCapital uses Yodlee (with its own lower-cost bundling); eMoney bundles aggregation. Custodian data arrives through custodian APIs/daily files (e.g., Schwab OpenView Gateway). CRM integrations are typically contact/household sync plus notes/tasks (Redtail, Wealthbox), with Salesforce mostly via enterprise packages.

### Cited Findings
- MoneyGuide offers two aggregation options, MX or Yodlee, priced the same — [MoneyGuide Aggregation](https://www.moneyguidepro.com/fpa/Home/Aggregation)
- eMoney no longer charges separately for aggregation; RightCapital built its own lower-cost aggregation into its software — [InvestmentNews data aggregation guide](https://www.investmentnews.com/annual-guides/data-aggregation-analytics-platforms/265919)
- RightCapital uses Yodlee for account connections and reportedly does not store linked-account login credentials — [RightCapital data security](https://help.rightcapital.com/article/114-data-security); [advisor.com summary](https://help.advisor.com/rightcapital-data-security)
- Yodlee markets Wealth Aggregation APIs for embedding in advisor portals, CRM and planning platforms (vendor marketing) — [Yodlee](https://www.yodlee.com/data-aggregation/asset-aggregation-software)
- Plaid positioned as developer-friendly broad connectivity; Yodlee as aggregation + enrichment for banks/wealth firms; Plaid claims 12,000+ institutions (self-reported) — [SnapTrade comparison](https://snaptrade.com/comparison-plaid); [Yodlee vs Plaid](https://www.yodlee.com/company/yodlee-vs-plaid)
- MX's list of US data aggregators (Plaid, MX, Finicity, Akoya etc.) — [MX blog](https://www.mx.com/blog/a-list-of-financial-data-aggregators-in-the-united-states/)
- Schwab: API integration via Schwab OpenView Gateway (provided by Performance Technologies, Inc.); daily data files and trading integration via Charles Schwab & Co. — [Schwab Advisor Services RightCapital listing](https://advisorservices.schwab.com/provider-solutions/RightCapital)
- Redtail–RightCapital: syncs household contact info only; no account data; import fails if a household doesn't have exactly one head of household — [RightCapital help: Redtail](https://help.rightcapital.com/integrations/crm/redtail)
- Wealthbox–RightCapital: credential-based setup; notes and tasks sync in real time; households must be linked — [RightCapital help: Wealthbox notes/tasks](https://help.rightcapital.com/integrations/crm/rightcapital-notes-tasks-in-wealthbox); [Wealthbox KB](https://help.wealthbox.com/hc/en-us/articles/29980409889819-The-RightCapital-Integration)
- RightCapital lists direct CRM integrations with Wealthbox, Redtail, SmartOffice and Advyzon (Salesforce not listed) — [RightCapital blog](https://rightcapital.com/blog/best-crm-for-financial-advisors); [RightCapital integrations](https://www.rightcapital.com/integrations/)

### Inferences
- Data model implication: separate "held-away/aggregated" accounts (refreshed daily, read-only, with holdings + balances + transactions) from "advisor-entered" assets; map aggregated holdings to asset classes (security master / classification) so the MC engine can use them.
- Quovo (formerly a wealth aggregator) was acquired by Plaid in 2019 and is no longer a standalone option; ByAllAccounts (Morningstar) is the wealth-specialized custodial-feed aggregator. (Not re-verified this session; treat as background.)
- For a small practice (like FK Management), integrating a CRM is likely the cheaper win: household/contact sync + push of plan PDFs/notes; aggregation can be bought via Plaid (Investments product) or Yodlee.

### Gaps
- ByAllAccounts, Quovo status, and eMoney/MoneyGuide Salesforce integrations were not confirmed by sources in this session.
- Public APIs of eMoney/MoneyGuide (whether they expose plan-data APIs to third parties) not found.

## 4. Tax engine, Social Security, Medicare IRMAA, RMDs

### Takeaway
A planning tax engine is a per-year, per-household calculation: ordinary brackets + standard/senior deductions + preferential capital-gains stacking + taxable portion of Social Security + state tax, with feedback loops (withdrawals raise taxes, which raise withdrawals; MAGI two years back sets IRMAA). Parameters change annually (and under the 2025 OBBBA), so they must be data tables, not code.

### Cited Findings
- 2026 standard deduction: $32,200 MFJ, $16,100 single, $24,150 HoH — [IRS OBBB provisions](https://www.irs.gov/newsroom/one-big-beautiful-bill-provisions-individuals-and-workers); [Becker](https://www.becker.com/blog/cpe/2026-tax-brackets-and-standard-deduction-for-returns-filed-in-2027); [Kiplinger](https://www.kiplinger.com/taxes/new-tax-deduction-change-over-65)
- Senior deduction: extra $6,000 per filer 65+ for 2025–2028, stacks on the existing $1,650/$2,050 add-on, available whether or not itemizing; phases out above $75,000 MAGI single / $150,000 joint at 6% of excess — [IRS](https://www.irs.gov/newsroom/one-big-beautiful-bill-provisions-individuals-and-workers); [Becker](https://www.becker.com/blog/cpe/2026-tax-brackets-and-standard-deduction-for-returns-filed-in-2027); [Tax Foundation](https://taxfoundation.org/data/all/federal/2026-tax-brackets/)
- 2026 top 37% bracket starts above $640,600 single / $768,700 MFJ — [Becker](https://www.becker.com/blog/cpe/2026-tax-brackets-and-standard-deduction-for-returns-filed-in-2027); full table at [Tax Foundation](https://taxfoundation.org/data/all/federal/2026-tax-brackets/)
- OBBBA did not eliminate tax on Social Security benefits (claims otherwise are from non-authoritative sources) — [AOL](https://www.aol.com/big-tax-changes-are-coming-that-may-boost-your-refund-or-shrink-it-183852473.html)
- 2026 Medicare Part B standard premium $202.90/month; 2026 IRMAA based on 2024 MAGI; IRMAA starts above $109,000 single / $218,000 joint; Part B surcharges $81.20–$487.00, total $284.10–$689.90; one dollar over a threshold triggers the full-year surcharge — [SSA POMS HI 01101.020](https://secure.ssa.gov/poms.nsf/lnx/0601101020); [Kiplinger](https://www.kiplinger.com/retirement/medicare/medicare-premiums-2026-irmaa-brackets-and-surcharges-for-parts-b-and-d); [NerdWallet](https://www.nerdwallet.com/insurance/medicare/learn/what-is-the-medicare-irmaa)
- Top IRMAA tier ($689.90) applies at $500,000+ single / $750,000+ joint per SSA POMS; one Yahoo article's "$321,000" conflicts and should be disregarded in favor of SSA — [SSA POMS](https://secure.ssa.gov/poms.nsf/lnx/0601101020); conflicting [Yahoo Finance](https://finance.yahoo.com/news/why-retirees-pay-689-90-130456528.html)
- First four IRMAA brackets are inflation-indexed annually; the top bracket is frozen until indexing begins in 2028 — [Kiplinger](https://www.kiplinger.com/retirement/medicare/medicare-premiums-2026-irmaa-brackets-and-surcharges-for-parts-b-and-d)
- RMD start age 73 (from 2023), rising to 75 in 2033; final regs (July 18, 2024) contain a placeholder for those born 1959 (proposed regs would set 73); beneficiaries under the 10-year rule must take annual RMDs where the decedent had begun RMDs — [Morningstar](https://www.morningstar.com/financial-advisors/irs-finalizes-rmd-regulations-key-takeaways-10-year-rule-beneficiaries); [EY](https://taxnews.ey.com/news/2024-1945); [Milliman](https://us.milliman.com/en/insight/irs-final-rmd-regulation-secure-act)
- IRS Announcement 2026-7 further delayed applicability of certain SECURE Act RMD regulations to no earlier than six months after final regs are published — [Nasdaq](https://nasdaq.com/articles/3-required-minimum-distribution-rmd-rule-changes-you-need-know-2026)
- MoneyGuide markets a "bracket maximization" tax feature (filling brackets via Roth conversions) — [Journal of Accountancy PDF](https://www.journalofaccountancy.com/wp-content/uploads/sites/3/2025/10/moneyguide-bracket-maximization.pdf)
- Social Security benefit computation: SSA publishes the source code of its own benefit calculator (ANYPIA) — [SSA](https://www.ssa.gov/oact/anypia/source.html)

### Inferences
- Engine sequence per projection year: (1) earned income, pensions, SS benefit (PIA x claiming-age factor, COLA); (2) RMD = prior-12/31 balance / Uniform Lifetime Table divisor; (3) spending need vs income gap → withdrawal order (taxable → tax-deferred → Roth, or bracket-filling); (4) compute tax (iterate/gross-up because withdrawals are taxable); (5) record MAGI and apply IRMAA two years later; (6) apply returns.
- Social Security taxation uses "provisional income" (AGI + tax-exempt interest + 50% of benefits) against fixed, non-indexed thresholds of $25,000/$34,000 single and $32,000/$44,000 joint, taxing up to 50% then 85% of benefits. This is long-standing statute (IRS Pub 915) but was not re-verified with a fetched source in this session.
- For federal employees (FK's TSP audience): TSP is a 401(k)-like plan, so RMD and withdrawal-order logic apply; FERS pension and FERS supplement would need custom income objects (not researched here).
- Open-source tax engines (PolicyEngine-US, Tax-Calculator, section 5) can be called as libraries to avoid hand-coding brackets, at the cost of speed inside a 1,000-trial loop; a common pattern is a precomputed/simplified tax function for MC and the full engine for the deterministic year-1 detail.

### Gaps
- How RightCapital/eMoney model state taxes in detail (not found).
- 2026 ordinary bracket table and capital-gains breakpoints were not captured in full (see Tax Foundation link).

## 5. Open-source references: what they show about building blocks

### Takeaway
Open-source projects map cleanly onto the components: PolicyEngine-US and Tax-Calculator = tax/benefit rules engines (parameterized, Python); Open Social Security = claiming-strategy optimizer (TypeScript); cFIREsim/FI Calc = historical-sequence backtesting engines (JavaScript); SSA's ANYPIA = official benefit formula.

### Cited Findings
- PolicyEngine-US: tax and benefit microsimulation model of US federal and state systems; built on the OpenFisca framework; `pip install policyengine-us`; frequent releases (0.2xx versions on PyPI) — [PyPI policyengine-us](https://pypi.org/project/policyengine-us/0.287.0); docs at policyengine.github.io/policyengine-us
- Tax-Calculator (PSLmodels): open-source microsimulation of US federal income and payroll taxes; 200+ policy parameters editable without programming; computes marginal tax rates across 18 income types; validated against NBER TAXSIM; installable via PyPI/conda (6.x releases) — [PyPI taxcalc](https://pypi.org/project/taxcalc/6.6.0/); [Tax-Calculator docs on GitHub](https://www.github.com/PSLmodels/Tax-Calculator/blob/f85c31510e457da6feab8f8a8ead3296981b510a/docs/index.md)
- Open Social Security (Mike Piper): open-source tool to estimate the best Social Security claiming age(s), written in TypeScript (seen via a fork) — [GitHub fork listing](https://github.com/brian-courts)
- cFIREsim: retirement backtesting calculator; an open JavaScript rewrite (cFIREsim-open) is on GitHub under Apache 2.0, last updated ~3 years ago — [GitHub cFIREsim-open](https://github.com/christopherbauer/cFIREsim-open); [Rob Berger](https://robberger.com/tools/cfiresim/)
- FI Calc (ficalc.app) author describes it as one of the most-relied-upon FIRE calculators (license not confirmed) — [author gist](https://gist.github.com/jamesplease/a3f8617349e5db5c8127a78a8e48f880)
- SSA publishes ANYPIA benefit-calculator source code — [SSA](https://www.ssa.gov/oact/anypia/source.html)

### Inferences
- Pattern worth copying: rules as versioned parameter files (YAML in PolicyEngine/Tax-Calculator) keyed by year, separate from calculation code; this is how vendors survive annual IRS/SSA/CMS updates.
- A credible MVP can assemble: PolicyEngine-US or Tax-Calculator for tax, Open Social Security logic for claiming, a cFIREsim-style historical engine + lognormal MC for returns.

### Gaps
- Licenses for PolicyEngine-US (believed AGPL) and Open Social Security were not confirmed this session; licensing matters if code is embedded in a commercial SaaS.

## 6. Security and compliance expectations

### Takeaway
Advisor-facing planning vendors are expected to show a SOC 2 (Type II) report, AES-256 encryption at rest + TLS in transit, cloud hosting on a SOC-audited provider, and no storage of aggregation credentials. RIAs/broker-dealers using the tool carry Reg S-P duties (amended 2024: incident-response program, service-provider oversight, 30-day customer breach notice; compliance by Dec 3, 2025 large / June 3, 2026 smaller). Broker-dealer use of Monte Carlo outputs falls under FINRA Rule 2214.

### Cited Findings
- RightCapital security page lists SOC 1/SSAE 16/ISAE 3402, SOC 2, SOC 3 and points to AWS infrastructure; PII including uploaded documents encrypted with AES-256; HTTPS in transit — [RightCapital security](https://rightcapital.com/security); [RightCapital data security](https://help.rightcapital.com/article/114-data-security)
- RightCapital: a SOC 2 Type 2 report is generally expected to be refreshed annually — [RightCapital blog](https://www.rightcapital.com/blog/soc-2-security/)
- Reg S-P amendments adopted May 16, 2024; effective Aug 2, 2024; larger entities comply by Dec 3, 2025, others by June 3, 2026 — [Goodwin](https://www.goodwinlaw.com/en/insights/publications/2025/11/alerts-practices-dpc-approaching-effective-date-for-regulation); [SEC fact sheet](https://www.sec.gov/files/34-100155-fact-sheet.pdf); [SEC release 34-100155](https://www.sec.gov/rules/final/2024/34-100155.pdf)
- Amendments require incident response programs, service-provider oversight and customer notification of sensitive-information breaches (30 days); notice may be skipped only if investigation shows the information is not reasonably likely to be used to cause substantial harm — [Simpson Thacher](https://www.stblaw.com/sec-adopts-significant-amendments-to-regulation-s-p-requiring-notification-of-sensitive-customer-information-breaches-service-provider-oversight/); [KPMG](https://kpmg.com/us/en/articles/2024/regulation-sp-sec-final-amendments-reg-alert.html)
- FINRA Rule 2214: limited exception to Rule 2210's projection ban for investment analysis tools producing probability outcomes; firm must give FINRA access to the tool on request; may not imply FINRA endorsement; recommendations must still comply with suitability and Rule 2210 — [FINRA Rule 2214](https://www.finra.org/rules-guidance/rulebooks/finra-rules/2214)
- FINRA has a 2026 proposal on projections and an ongoing retrospective review of Rules 2210/2213/2214 — [SEC filing 34-104877](https://www.sec.gov/files/rules/sro/finra/2026/34-104877.pdf); [FINRA retrospective review](https://www.finra.org/rules-guidance/rulemaking-process/retrospective-rule-review)

### Inferences
- Build implications: per-tenant encryption, audit log of every plan version and assumption set (to reproduce a client illustration later; ties into SEC Rule 204-2 books-and-records retention for RIAs, typically 5 years, not re-verified here), MFA/SSO, role-based access, vendor-due-diligence pack (SOC 2 report, pen-test summary, incident-response plan) since RIAs must now oversee service providers under Reg S-P.
- For an insurance-licensed practice like FK Management, illustrations of insurance/annuity products follow carrier/state illustration rules; FINRA 2214 applies only to FINRA members. Disclaimers ("hypothetical, not guaranteed, depends on insurer claims-paying ability") should be built into report templates.

### Gaps
- Exact Rule 2214 disclosure list (assumptions, limitations, "results may vary with each use") not extracted verbatim.
- eMoney/MoneyGuide SOC 2 status not checked.

## 7. Typical tech stack and build effort for a planning MVP

### Takeaway
No vendor publishes its stack, but public signals point to cloud-hosted (AWS) SaaS with a web front end, a server-side calculation engine, and third-party aggregation. Vendor-marketing estimates put a wealth/robo MVP at roughly $60k–$200k, 2–6 months, 6–10 people; compliance adds 15–25%.

### Cited Findings
- RightCapital infrastructure hosted on AWS — [RightCapital security](https://rightcapital.com/security)
- Wealth-management/robo MVP: $100k–$200k (Bacancy) vs $60k–$100k (GMTA) — vendor estimates — [Bacancy](https://www.bacancytechnology.com/blog/fintech-app-development-cost); [GMTA](https://www.gmtasoftware.com/blog/fintech-app-development-cost/)
- Timelines: basic MVP 8–16 weeks; full fintech app 5.5–11 months; personal-finance apps 3–5 months — [Netguru timeline](https://netguru.com/blog/fintech-app-development-timeline); [Netguru cost](https://www.netguru.com/blog/fintech-app-development-cost)
- Team: 6–10 for MVP, 20–30+ for institutional builds; compliance adds 15–25% of cost; testing 15–20% — [SPD Tech](https://spd.tech/fintech-development/fintech-app-development-cost/); [Netguru](https://www.netguru.com/blog/fintech-app-development-cost)

### Inferences
- Reasonable stack for an MVP: TypeScript/React (or Next.js) web app + client portal; Python (NumPy, plus PolicyEngine/Tax-Calculator) or Rust/Go calculation service; Postgres with JSONB for plan documents and versioned assumption sets; object storage for PDF reports (headless-Chrome HTML→PDF); Plaid/Yodlee for aggregation; Redtail/Wealthbox APIs for CRM sync; Auth0/Cognito with MFA; AWS with KMS encryption; SOC 2 via a compliance-automation tool.
- Core components list for the blueprint: (1) household data model (people, ages, accounts by tax type, holdings → asset classes, income streams incl. SS/pension/annuity, expenses/goals with priority, insurance policies, assumptions); (2) deterministic projection kernel; (3) Monte Carlo + historical backtest + guardrail solver; (4) tax module (federal/state/cap gains/SS taxation/IRMAA/RMD); (5) aggregation & custodian ingestion; (6) CRM sync; (7) reporting (PDF + interactive charts); (8) client portal (read-only plan view, document vault, data-entry questionnaire); (9) security/compliance layer (audit trail, retention, disclosures).
- A focused single-advisor retirement-income tool (not a full eMoney competitor) is plausibly within the low end of these ranges; a full multi-advisor platform with aggregation, CRM and SOC 2 is a multi-year, larger-team effort (inferred from vendor ranges, not a cited figure).

### Gaps
- No independent (non-agency-marketing) data on build cost/team size for planning software specifically.
- No public information on eMoney, MoneyGuide or RightCapital internal languages/frameworks.
