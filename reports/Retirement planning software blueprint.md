# Build the paycheck planner incumbents skip

The three platforms that dominate advisor financial planning are **eMoney (Fidelity), MoneyGuide (Envestnet) and RightCapital**, which together hold **roughly 80% of the market**. Each wins with a different strength. eMoney has the deepest cash-flow modeling and a client "financial home". MoneyGuide has goals-based probability of success that clients understand. RightCapital has the best price, ease of use, and tax-aware retirement distributions. None of them models real annuity contracts well. They reduce a fixed indexed annuity to a stock-market proxy, make advisors type rider payout factors in by hand, and tell users a planning projection does not replace a carrier illustration. That is the opening for Hakeem. Estate flowcharts, budgeting, document vaults and client portals that clients rarely log into are the least-used or lowest-satisfaction parts of these suites, so he can skip them. The product worth building is a narrow federal-retiree income planner. It treats the FERS pension as an annuity the client already owns. It measures how much of essential spending is covered by guaranteed income, and models each annuity as its own contract with separate account value, income base, rider fee, surrender schedule and payout factors. It compares the TSP annuity with private annuities on identical terms and produces a one-page "monthly paycheck" output with compliance language built into the template. The research behind this report could search the web but not open most primary pages. Market shares, satisfaction scores, prices and several product claims therefore come from search-result summaries, and many come from vendors describing themselves or their competitors. These are flagged throughout and should be checked before any figure is used publicly.

## Three platforms split 80% of the market, and RightCapital is gaining

Both major independent surveys agree on the top three; they disagree only on the order of #2 and #3. The **T3/Inside Information 2026 survey** (2,906 respondents, fielded Nov 2025 to Feb 2026) puts eMoney at **35.6%**, MoneyGuidePro at **24.2%** and RightCapital at **21.4%** ([T3 survey PDF](https://t3technologyhub.com/wp-content/uploads/2026/03/2026-T3_Inside-Information-Software-Survey.pdf); [InvestmentNews](https://investmentnews.com/fintech/ai-moves-from-novelty-to-backbone-as-advisors-reshape-fintech-stacks/265643)). The **Kitces AdvisorTech study (Aug 2025)** puts eMoney at **31.1%**, RightCapital at **25.4%** and MoneyGuide at **18.6%**. It was the first time RightCapital passed MoneyGuide in that report's history ([Camellia VC, a RightCapital investor](https://www.camelliavc.com/news-insights/rightcapital-achieves-2-market-position-in-financial-planning-software/); [Kitces Oct 2026](https://www.kitces.com/blog/the-latest-in-financial-advisortech-october-2026-claude-anthropic-hazel-ai-emoney-rightcapital-moneyguidepro-savvy/)). The difference probably reflects who answers each survey. T3 leans toward larger, broker-dealer-affiliated firms, where MoneyGuide is entrenched. Kitces leans toward independent RIAs, where RightCapital is strong. Planning software ranks **second only to CRM** in the value advisors place on it ([AICPA-CIMA summary](https://www.aicpa-cima.com/resources/download/tax-and-financial-planning-business-annual-software-survey-results)).

Satisfaction points the same way as share. In T3 2026, RightCapital rates **8.4**, eMoney **8.14** and MoneyGuidePro **7.62** out of 10. These figures come from RightCapital's own write-up, and a competitor repeats MoneyGuide's number ([RightCapital, vendor](https://www.rightcapital.com/blog/rightcapital-in-the-t3-software-survey/); [Income Lab, competitor](https://incomelaboratory.com/switching-from-moneyguidepro/)). The same competitor says MoneyGuide's T3 share fell from **33% in 2024 to 24.2% in 2026** ([Income Lab](https://incomelaboratory.com/switching-from-moneyguidepro/)). The published Kitces satisfaction figures conflict. RightCapital is reported at 8.6 against eMoney at 8.2 ([RightCapital, vendor](https://www.rightcapital.com/blog/rightcapital-vs-emoney-differences/)), but another summary gives 8.7 and 8.5 ([Scribbl](https://scribbl.co/post/registered-investment-advisor-ria-software-the-ultimate-guide-for-2025)). MoneyGuide appears as both 7.9 and 7.4 on different RightCapital pages. The direction is clear even though the decimals are not: **RightCapital leads satisfaction, eMoney sits in the middle, and MoneyGuide is losing both share and goodwill.**

| | eMoney (Fidelity) | MoneyGuide (Envestnet) | RightCapital (independent) |
|---|---|---|---|
| Share, T3 2026 / Kitces 2025 | 35.6% / 31.1% | 24.2% / 18.6% | 21.4% / 25.4% |
| Core philosophy | Cash-flow-first, detailed annual ledger | Goals-based: Needs/Wants/Wishes, probability of success | Hybrid cash-flow and goals |
| Price (unverified) | Quote-only; third-party estimates of about $2,600 to $5,000+ a year | Conflicting: about $1,250 to $3,000 per advisor a year plus aggregation | Published: $149.95 to $254.95 per advisor a month |
| Signature strength | Depth, Decision Center what-ifs, portal plus aggregation | Simple client story, one probability number, broker-dealer distribution | Tax-aware withdrawals, Roth and Social Security optimizer, ease of use, support |
| 2026 AI | CoPlanner Chat slated for 2027 | AI Summarize, AI explanations | Iris planning agent (June 2026) |

Sources for the table: eMoney pricing estimates from [Spendflo](https://www.spendflo.com/vendors/emoney) and [Hackceleration](https://hackceleration.com/labs/use-case/financial-planning-software). MoneyGuide pricing from [ustechautomations](https://ustechautomations.com/resources/blog/envestnet-vs-rightcapital-2027). RightCapital tiers from [gappsy](https://www.gappsy.com/tools/rightcapital/) and [checkthat.ai](https://checkthat.ai/brands/rightcapital). AI roadmaps from [InvestmentNews on eMoney](https://www.investmentnews.com/goria/technology/emoney-platform-preps-ai-assistant-for-coplanner-tool/268840), [Envestnet's spring 2026 release](https://www.envestnet.com/product-release/our-spring-2026-moneyguide-release) and [InvestmentNews on Iris](https://www.investmentnews.com/fintech/rightcapital-claims-industry-first-with-ai-agent-for-financial-planning/267144).

### What actually makes each one win

**eMoney** wins on depth and lock-in more than on delight. Fidelity bought it in 2015 for a reported **$250M+**, when it served about 25,000 advisors ([RIABiz](https://riabiz.com/a/2015/2/12/what-to-make-of-fidelity-investments-paying-250-million-out-of-the-blue-for-emoney)). Reviewers say it can "model extremely specific financial scenarios" but has a steep learning curve ([G2](https://g2.com/products/emoney)). Kitces data rates it below peers on simplicity ([G2 compare](https://www.g2.com/compare/rightcapital-vs-emoney)). Switching away is costly enough that RightCapital built a dedicated OCR importer for eMoney PDF plans ([Barchart](https://www.barchart.com/story/news/35432914/rightcapital-unveils-cutting-edge-ocr-solution-to-automate-financial-plan-transitions-from-the-emoney-platform-to-rightcapital)).

**MoneyGuide** wins because its story is easy to tell a client. Goals are ranked Needs, Wants and Wishes, and 1,000 Monte Carlo trials produce a "probability of success" for each nested set of goals. Play Zone lets the advisor test "retire two years earlier" live in a meeting ([MoneyGuide FAQ](https://moneyguidepro.com/ii/home/faqs)). It is losing on modernity and reliability. Trade press reported its Monte Carlo meter giving different answers with no change in inputs ([WealthManagement.com](https://www.wealthmanagement.com/financial-technology/technology-problems-at-envestnet-frustrate-advisors)), and its Kitces support score of **7.8** trails RightCapital's **9.1** (as cited by competitor [Income Lab](https://incomelaboratory.com/switching-from-moneyguidepro/)).

**RightCapital** wins on price-to-value and on the things retirement planners use most. That means tax-aware withdrawal sequencing, Roth conversion modeling, a decumulation module ([Kitces review](https://www.kitces.com/blog/rightcapital-financial-planning-software-review-tax-sensitive-decumulation-planning-and-a-collaborative-planning-interface/)), and a Social Security optimizer that applies the best claiming strategy to the plan ([RightCapital help](https://help.rightcapital.com/article/95-optimizing-social-security)). It also has the highest G2 scores for ease of use (**9.0**) and support (**9.6**) ([G2](https://www.g2.com/compare/rightcapital-vs-emoney)).

Across all three, the lesson is that **integration and ease of use beat raw feature count**. Kitces' 2025 study found tech use up but satisfaction down in all but three of 23 comparable categories ([ThinkAdvisor](https://www.thinkadvisor.com/amp/2025/09/08/advisors-tech-use-is-up-but-satisfaction-is-down-kitces/)). It also found that advisors who are short on time get no faster with "better" software.

## Breadth goes unused while specialist tools win satisfaction

No published study measures module-by-module usage. That is the largest evidence gap in this report, so the "least used" list below is an informed inference, not a measurement. The indirect evidence is consistent, though. Kitces found **no relationship between using more efficient planning software and saving time**, and the best-rated software tends to be the most comprehensive and slowest. Building and delivering a comprehensive plan still takes a **median of about 10 hours** ([Kitces](https://www.kitces.com/blog/financial-planning-software-user-preferences-efficiency-time-better-faster-comprehensive-depth/)). Close to **90% of advisors deliver plans in person** (pre-2024 data; [Kitces Research](https://www.kitces.com/blog/second-kitces-research-study-real-financial-planning-process-2020/)). A Capterra reviewer calls eMoney's breadth "overwhelming and ultimately underutilized" ([Capterra](https://www.capterra.com/p/119135/emX/reviews/)). Kitces notes that estate modules have been shrinking as fewer households face estate tax ([Kitces](https://www.kitces.com/blog/is-financial-planning-software-preventing-the-growth-of-real-financial-planning-advice/)). Advisors buy stand-alone tools for the hardest single jobs, and those tools score higher than the suites' built-in modules ([Kitces 2025](https://www.kitces.com/blog/kitces-wealthtech-advisortech-trends-adoption-satisfaction-disruption/)). Holistiplan reads a tax return in minutes and holds about **39%** of the tax-planning category per T3 (from the vendor's own press release, [AccessNewswire](https://www.accessnewswire.com/newsroom/en/banking-and-financial-services/holistiplan-leads-tax-planning-software-category-with-39-market-shar-1148011)).

Client portals are the clearest case of something bought but not used. About **76% of firms offer one** (Kitces 2025 as cited by [SmartAsset](https://www.smartasset.com/financial-advisor/client-portal-for-financial-advisors)). The only engagement figure found, about **10% of clients logging in**, comes from Blueleaf, a vendor selling an alternative ([Blueleaf](https://www.blueleaf.com/blog/90-of-your-clients-never-log-into-your-portal/)). Account aggregation, the data feed behind portals, had the **lowest satisfaction of commonly used AdvisorTech categories** in Kitces' latest research ([Kitces May 2026](https://www.kitces.com/blog/the-latest-in-financial-advisortech-may-2026-morningstar-byallaccounts-data-aggregation-finny-advisor360-wealth/)).

The complaints form a pattern. Data entry is heavy. Reports run to 40 to 75 pages that clients do not read ([Financial Planning on Asset-Map](https://www.financial-planning.com/news/asset-map-uses-visuals-to-plan-financial-lifecycles)). Probability-of-success scores stress clients without telling them what to do ([Kitces](https://www.kitces.com/blog/retirement-income-guardrails-monte-carlo-client-communication/)). Income Lab research summarized by Kitces found single-assumption Monte Carlo the most error-prone forecasting method ([Kitces](https://www.kitces.com/blog/monte-carlo-models-simulation-forecast-error-brier-score-retirement-planning/)).

The split looks like this. **Probably heavily used:** retirement cash-flow and goal projection, a probability or spending-confidence output, Social Security timing, Roth and withdrawal-order tax modeling, and live what-if changes in a meeting. **Probably least used or lowest value:** detailed estate flowcharts outside high-net-worth practices, education planning beyond a simple goal, client-side budgeting and transaction tagging, document vaults, client mobile apps, long PDF reports, and client self-service portals. The winning point-tool formula is **one painful job, minimal data entry, a short visual answer, and a clear next action.**

## Under the hood: one projection kernel, a thousand trials, and tables of rules

No vendor publishes its code, but their methodology and help pages show a common architecture. The core is a **year-by-year projection kernel**. Each year it applies income, expenses, taxes, withdrawal order and returns to every account. A **Monte Carlo layer** re-runs that same kernel about **1,000 times** with randomized returns. "Probability of success" is simply the share of trials in which every funded goal is met before assets run out. MoneyGuide, eMoney and RightCapital all document 1,000 trials ([eMoney blog](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/); [RightCapital help](https://help.rightcapital.com/knowledge-base/assumptions/monte-carlo-scenario-generation); [Kiplinger on MoneyGuide](https://kiplinger.com/article/retirement/t037-c032-s014-how-monte-carlo-analysis-can-calm-retirement-fears.html)).

The "goals-based vs cash-flow" difference lives mostly in the data model and the screens, not the math. MoneyGuide scores nested goal sets and shows a 70% to 90% "confidence zone" ([Envestnet eBook](https://resources.envestnet.com/i/1532497/3)). eMoney exposes the full ledger and now shows a "Confidence Age" score at every age rather than one pass/fail number ([InvestmentNews](https://www.investmentnews.com/the-next-evolution-of-monte-carlo-analysis-211915)).

Return generation is mostly standard. eMoney draws randomized returns from user-entered means, standard deviations and a proprietary correlation matrix, and does not replay history ([eMoney blog](https://blog.emoneyadvisor.com/best-practices/monte-carlo-analysis-in-emoney/)). RightCapital defaults to a log-normal model using geometric returns. Its capital market assumptions come from 20 to 50 years of index history, with an optional forward-looking set based on J.P. Morgan's long-term assumptions ([RightCapital assumptions](https://help.rightcapital.com/knowledge-base/assumptions/asset-return-assumptions)).

Income Lab takes the most modern approach. It runs 1,000+ return-and-inflation scenarios, including historical sequences. It sets spending at a target risk level (by default the 20th-percentile outcome) and expresses guardrails as **portfolio balances** that trigger a raise or a cut, recalculated monthly ([Income Lab methodology](https://help.incomelaboratory.com/en_US/methodology); [Income Lab guardrails](https://incomelaboratory.com/retirement-withdrawal-guardrails-method/)). Guardrails require a solver that runs many Monte Carlo passes to find the spending level that hits the target. That is the main reason to write the engine in vectorized code.

The tax layer is a per-household, per-year calculation with feedback loops: withdrawals raise taxes, which raise withdrawals. MAGI from two years earlier sets Medicare IRMAA. The parameters change every year, and the 2025 OBBBA changed them again. For 2026 the **standard deduction is $32,200 for married filing jointly**. There is an **extra $6,000 senior deduction per filer 65+ for 2025 to 2028**, phasing out above $150,000 joint MAGI ([IRS](https://www.irs.gov/newsroom/one-big-beautiful-bill-provisions-individuals-and-workers)). The **Part B premium is $202.90 a month**, and IRMAA starts above $218,000 joint, based on 2024 MAGI. One dollar over a threshold triggers the full-year surcharge ([SSA POMS](https://secure.ssa.gov/poms.nsf/lnx/0601101020)). **RMDs start at 73, rising to 75 in 2033** ([Morningstar](https://www.morningstar.com/financial-advisors/irs-finalizes-rmd-regulations-key-takeaways-10-year-rule-beneficiaries)). Open-source projects show the right pattern: keep rules as **versioned parameter files keyed by year**, separate from calculation code. PolicyEngine-US and PSL Tax-Calculator do this for tax ([PyPI policyengine-us](https://pypi.org/project/policyengine-us/0.287.0); [Tax-Calculator](https://pypi.org/project/taxcalc/6.6.0/)), and SSA publishes its own benefit-calculator source, ANYPIA ([SSA](https://www.ssa.gov/oact/anypia/source.html)).

Around the engine, the vendors buy rather than build. Aggregation comes from Yodlee or MX ([MoneyGuide](https://www.moneyguidepro.com/fpa/Home/Aggregation); [RightCapital](https://help.rightcapital.com/article/114-data-security)), custodian data from APIs and daily files ([Schwab](https://advisorservices.schwab.com/provider-solutions/RightCapital)), and CRM sync is shallow. RightCapital's Redtail link syncs household contact information only ([RightCapital help](https://help.rightcapital.com/integrations/crm/redtail)). Hosting is SOC-audited cloud; RightCapital runs on AWS with AES-256 encryption at rest ([RightCapital security](https://rightcapital.com/security)).

## Annuities are the blind spot of mainstream planning software

This is the finding that matters most for FK Management. David Blanchett (PGIM) has said it is "incredibly difficult to include annuities, especially anything more complex than a basic fixed annuity, in most popular financial planning programs" ([FA Magazine, Nov 2023](https://digitalmagazine.fa-mag.com/fa-magazine-november-2023/0780851001698161506/p54)). Kitces wrote that advisors cannot judge fit "when no planning software can actually illustrate specific annuity products" ([Kitces](https://www.kitces.com/blog/is-financial-planning-software-preventing-the-growth-of-real-financial-planning-advice/)).

The vendors' own documentation confirms it. RightCapital projects an indexed annuity using **the Large Blend equity index return**, with no cap, participation rate, spread or 0% floor ([RightCapital help](https://help.rightcapital.com/data-entry/profile/net-worth/indexed-annuities)). eMoney makes the advisor **type in by hand the guaranteed payout factor** from the rider for the age income begins, and says it "doesn't model specific products" ([eMoney blog](https://blog.emoneyadvisor.com/best-practices/breaking-down-the-annuities-guarantees-tab/)). Carriers such as Allianz run webinars to teach advisors that data entry ([eMoney webinar](https://emoneyadvisor.com/resources/webinars/allianz-modeling-guaranteed-income-with-annuities-in-emoney/)). MoneyGuide models "generic" SPIAs and DIAs and warns that this "will not replace the need for a product illustration" ([Envestnet eBook](https://resources.envestnet.com/i/1532497/7)).

The industry's partial fix is the **IRI–CANNEX "Baseline Values"**, a standard, quarterly-updated set of assumptions for modeling deferred annuities in planning tools ([IRI brochure](https://irionline.org/wp-content/uploads/2024/12/Its-Never-Been-Easier-to-Model-Annuities-Brochure.pdf)). Specialists fill the rest. Income Lab added head-to-head annuity comparison covering roll-ups, caps and benefit bases in 2024 ([ThinkAdvisor](https://thinkadvisor.com/2024/09/18/income-lab-launches-head-to-head-annuity-evaluation-tools/?amp=1)). IncomeConductor added per-contract COLA, rider income, and exclusion-ratio versus LIFO taxation in December 2025, per its own release ([BusinessWire](https://www.businesswire.com/news/home/20251218851228/en/IncomeConductor-Redefines-Annuity-Planning-with-Advanced-Modeling-Capabilities-for-Financial-Advisors)). RetireUp pioneered drag-and-drop carrier products ([InvestmentNews](https://www.investmentnews.com/fintech/retireup-drags-and-drops-annuities-into-retirement-income-planning/66421)).

None of the sources found combines **federal-employee modeling (FERS, the FERS supplement, the TSP annuity) with product-level annuity comparison**. That gap is Hakeem's niche.

The market is large and moving toward the products the incumbents handle worst. US retail annuity sales hit a record **$464.1B in 2025**. Fixed indexed annuities hit a record of about **$128B**, and FIAs plus RILAs together were **45% of sales**, up from 24% a decade earlier ([LIMRA](https://www.limra.com/en/newsroom/news-releases/2026/limra-final-u.s.-retail-annuity-sales-set-new-sales-high-totaling-$464.1-billion-in-2025/)). Regulators are watching the same weakness from the other side. An informal NAIC review found **two-thirds of indexed annuity illustrations showed 11% to 27% rates**, driven by back-cast hypothetical indices, and Model #245 is now under revision ([NAIC minutes](https://content.naic.org/sites/default/files/national_meeting/06-minutes-acmte_0.pdf)). A tool that shows FIAs honestly is therefore both a differentiator and a compliance shield.

The academic case supports partial annuitization, which is the advice Hakeem already gives. Pfau found that combinations of stocks and fixed SPIAs dominated bond-heavy strategies on the spending-versus-legacy frontier ([JFP 2013](https://www.financialplanningassociation.org/sites/default/files/2020-10/FEB13%20Pfau.pdf)). Blanchett and Finke found retirees spend about **twice as much from guaranteed income as from equal investment wealth**, though that work is industry-funded ([InvestmentNews](https://www.investmentnews.com/retirement/news/retirees-spend-twice-as-much-when-they-have-guaranteed-income-research-finds-254930)). The SOA found pooled annuities deliver the same security with **15% to 25% less savings** ([SOA](https://www.soa.org/globalassets/assets/Files/Research/Projects/2017-longevity-pooling-report.pdf)).

One caveat must shape the product. Milevsky's value-of-pooling model assumes **no existing pension** ([SOA presentation](https://www.soa.org/globalassets/assets/files/research/projects/2017-longevity-pooling-presentation.pdf)). A FERS retiree already owns a large lifetime annuity, so the marginal value of buying more is lower than the generic research implies. An honest tool must show that.

## Blueprint: an annuity-first income planner for federal retirees

What follows is the build plan. Cost, time and architecture choices are recommendations drawn from the evidence above, not cited facts. Where a regulatory or federal-benefit rule could not be verified in this research, it is marked as needing a primary-source check before it is coded.

### Positioning: the federal retiree's paycheck, not a financial plan

Position the product as **"Your Federal Retirement Paycheck"**. It is a retirement-income planner for federal employees aged 50+, used by Hakeem in meetings, with a lightweight prospect version behind the Comment PLAN quiz. It should not try to compete with eMoney's breadth. It should do one job the Big 3 do badly: show a FERS/TSP household **how much of its essential spending is already guaranteed, how big the gap is, and what it would cost to close it** with a TSP annuity, a private SPIA, DIA or QLAC, a MYGA, or an FIA with an income rider. Every option is shown on equal terms, including "do nothing and take TSP installments".

That framing fits Hakeem's mission (Guidance, Alignment, Protection) and his insurance license. It also sidesteps the probability-of-success complaints by leading with a monthly dollar figure and a floor ratio. Treat it as an internal sales-and-advice tool first and a possible SaaS for other federal-focused agents second. The first version therefore needs no multi-tenant aggregation, no SOC 2 audit and no marketplace.

### MVP features: build the high-use core, skip what the suites waste

| Build in the MVP | Why (evidence) |
|---|---|
| Fast intake: a guided questionnaire plus upload of the OPM annuity estimate, the TSP statement and the SSA statement, with assisted extraction | Data entry is the top time sink; OCR import is how RightCapital wins switchers |
| FERS module: basic annuity (1% or 1.1% × high-3 × service), MRA, FERS supplement with the earnings test, survivor election, COLA start at 62 | No competitor combines this with annuity modeling |
| Social Security timing (claiming-age comparison) | Among the most-used features; optimizers are standard |
| TSP balance with withdrawal options (installments, partial withdrawals, TSP annuity) | Core to the audience |
| Annuity contract objects (SPIA, DIA, QLAC, MYGA, FIA with GLWB) with separate account value, income base and death benefit | The incumbents' blind spot |
| Income floor ratio and a stacked income-by-age chart | The clearest floor-versus-upside visual |
| Side-by-side strategy panels (do nothing, TSP annuity, private SPIA, FIA with rider, DIA or QLAC) | Head-to-head comparison is what Income Lab added to compete |
| Simple federal tax, RMD, IRMAA and the senior deduction | Retirement-income tax is a heavily used area; rules held as yearly tables |
| Monte Carlo plus historical stress tests, reported as spending and shortfall, not only as a probability | Answers the probability-of-success communication complaints |
| One-page client summary plus a short compliance appendix | Clients do not read 40-page reports |
| Best-interest record and audit log for every plan version | State Model #275 documentation duty |
| FEGLI-in-retirement cost view (Option B escalation vs private life cover) | A natural insurance conversation for this audience |

**Skip, based on the least-used findings:** estate flowcharts and trust modeling, education planning, budgeting and transaction categorization, a document vault, a native mobile app, a client self-service portal with logins, account aggregation (Plaid or Yodlee), detailed investment or asset-allocation tools, and multi-advisor team features. Deliver plans in person or over screen-share as most advisors do, and send a PDF afterwards.

### Engine and data model: one pure projection function, everything else as data

Write the core as a pure function, `project(household, strategy, returnPath, inflationPath, mortalityPath) → annual ledger`. It runs **monthly for income timing and yearly for tax**. Deterministic, Monte Carlo and historical views all call the same kernel, which keeps them consistent with each other, and a stored random seed makes every client run reproducible for compliance replay.

Each year the kernel runs these steps in order:
1. Earned income and the supplement earnings test.
2. FERS annuity with the survivor reduction and COLA rule.
3. Social Security benefit with COLA.
4. Annuity payments from each contract object.
5. RMDs on the TSP and IRAs.
6. The gap between essential plus discretionary spending and income, filled by withdrawals in a set order.
7. Federal tax, iterated because withdrawals are themselves taxable.
8. MAGI recorded, with IRMAA applied two years later.
9. Returns applied to the portfolio and to each annuity's account value under its own crediting rules.

The data model has six main parts:
- **Household:** people, dates of birth, spouse, health and longevity assumptions.
- **Income streams:** FERS, Social Security, the supplement, pensions and wages, each with start age, COLA rule, survivor percentage and taxability.
- **Accounts:** the TSP split into traditional and Roth, IRAs, taxable and cash, each modeled only as a balance with an assumed return.
- **Annuity contracts:** described in the next section.
- **Spending:** essential vs discretionary, by phase.
- **Assumption sets:** versioned and dated, covering capital market assumptions, inflation, tax tables, IRMAA, RMD divisors, the TSP annuity rate and mortality tables.

Assumption sets are **data files with an effective date**, never constants in the code. Every saved plan records which version it used.

For stochastic runs, use **1,000 trials**. Draw correlated log-normal returns with a Cholesky factor of the covariance matrix, and add a historical-sequence mode (rolling windows over long index history) as the stress test. Use **stochastic mortality rather than a fixed age-95 end**, so annuity mortality credits appear in the results. Price annuities on annuitant mortality, but show the client's value under a health-adjusted table; the MIT work shows the choice materially changes an annuity's value ([Solomon and Poterba](https://economics.mit.edu/sites/default/files/2026-01/Annuity%20Values%20100925%20final.pdf)). Report outcomes Pfau and Income Lab argue actually matter:
- sustainable monthly spending
- 10th-percentile spending
- median and 10th-percentile legacy
- liquidity at ages 75, 85 and 95
- the first shortfall year and its size

A guardrail solver (bisection on spending until a target percentile is hit) can come in Phase 2.

### Annuity modeling: every contract gets its own ledger

Each contract is an object with **four separately tracked values**: account value, income (benefit) base, death benefit and surrender value. Blending the income base with cash value misstates both liquidity and legacy. A rider roll-up grows only the base, and its fee, typically **about 0.95% to 1.25% of the benefit base**, comes out of the account value ([Annuity.org](https://www.annuity.org/annuities/types/indexed/income-rider/rollup-rate/)).

The fields per contract:

| Group | Fields |
|---|---|
| Identity | Carrier, AM Best rating, state availability, quote date |
| Product | Type: SPIA, DIA, QLAC, MYGA or FIA. VA and RILA are flagged as securities |
| Crediting | MYGA guaranteed rate and term; FIA index, method, cap, participation, spread, 0% floor, and the renewal-rate assumption |
| Surrender | Schedule by year, free-withdrawal percentage, MVA |
| Income rider | Fee and fee basis, roll-up rate, simple vs compound, roll-up years, stop-at-income rule, payout factor table by age and single or joint, step-up rule |
| Payout | For SPIA and DIA: payout per $100k by age, sex, joint percentage, COLA, period certain or cash refund |
| Tax | Qualified vs non-qualified; exclusion ratio vs LIFO |

Payout factors come from the rider schedule or the carrier illustration, entered once and saved to a product library. The same tables later load from a licensed feed.

For FIA growth, **never use the carrier's illustrated or back-tested rate**. Use the IRI–CANNEX Baseline Values once licensed, or a capped stochastic model that applies cap, participation and floor to simulated index returns, with a conservative renewal-cap haircut. Always show the guaranteed-only path next to it. CANNEX itself is proposing renewal-rate scenario methods to the NAIC ([CANNEX proposal](https://content.naic.org/sites/default/files/inline-files/cannex-proposal-naic-working-group-11102026.pdf)), which signals where regulators will land.

**FERS as an annuity already owned.** Model the FERS basic annuity as a contract object with "carrier = U.S. government (OPM)", using OPM's formula of 1.1% × high-3 × years at 62+ with 20+ years, otherwise 1% ([OPM](https://www.opm.gov/retirement-services/fers-information/computation/)). It has no COLA before 62 for regular retirees ([USPS ELM 586](https://about.usps.com/manuals/elm/html/elmc5_061.htm)). The FERS supplement runs from MRA to 62, does not apply to MRA+10 retirees, and is reduced $1 for every $2 of earned income above **$24,480 in 2026** ([FedTools](https://www.fedtools.com/blog/fers-supplement-earnings-limit-2026); [OPM BAL 25-103](https://www.opm.gov/retirement-center/publications-forms/benefits-administration-letters/2025/25-103.pdf)). The research could not verify the FERS post-62 COLA formula or the cost of survivor elections. Pull both from OPM directly before coding them. Once FERS and Social Security are in the floor, the tool should say clearly when more annuitization adds little. That honesty builds credibility.

**TSP annuity vs private annuity.** Quote the TSP annuity from the current month's rate, which is set from the prior month's ICE Corporate A-AA bond index (December 2025 was reported at **4.575%**, from a secondary source; [Annuity.org](https://annuity.org/annuities/types/tsp-annuity)). Model its real terms from 5 CFR 1650:
- a **$3,500 minimum**, including partial annuitization
- the increasing option rises by a **fixed 2% a year**, the CPI-W link having ended in 2020
- joint options at 50% or 100%
- cash refund, or 10-year certain on single life only

([eCFR](https://www.ecfr.gov/current/title-5/chapter-VI/part-1650/subpart-B/section-1650.14); [Federal Register 2020](https://www.govinfo.gov/content/pkg/FR-2020-03-03/pdf/2020-03553.pdf)). Then quote private SPIAs, DIAs or QLACs with an **identical structure** and compare:
- payout per $100k
- the 20-year inflation path
- refund and death features
- carrier rating
- flexibility: deferral is possible privately, while the TSP annuity is immediate and irrevocable
- the "keep the TSP and take installments" baseline

The widely repeated claim that TSP annuity rates run 5% to 15% below the top of the private market comes from annuity sellers with no dated rate sheet ([AnnuityExpertAdvice](https://www.annuityexpertadvice.com/annuity-basics/rollovers/tsp-to-annuity/pros-and-cons/)). The tool should prove or disprove it case by case with live quotes rather than repeat it.

**Income floor ratio.** Floor ratio = (FERS annuity + Social Security + FERS supplement while paid + annuity income under contract guarantees) ÷ essential spending, computed **at every age**. The ratio changes at 62 when the supplement stops and COLAs start, at Social Security claiming, and at the first death. Show it as a stacked area chart with an essential-spending line, plus a headline: "Your guaranteed income covers 86% of your essential bills at 63 and 104% at 67." The recommended strategy is the cheapest combination that lifts the floor ratio to the client's target (for example 100% of essentials), with the RISA-style income-style profile setting that target ([Kitces on RISA](https://www.kitces.com/blog/risa-framework-retirement-income-planning-client-preferences-total-return-strategy-risk-tolerance/)).

### Data sources: start manual, license once the volume justifies it

**Phase 1** runs on public and manual data:
- IRS, SSA and CMS tables for tax, Social Security, IRMAA and RMD divisors, loaded as yearly files
- OPM and eCFR rules for FERS and the TSP annuity
- the monthly TSP annuity rate
- SPIA and DIA quotes plus FIA and MYGA rate sheets from Hakeem's IMO and carrier illustrations, entered into the product library with an effective date

**Phase 2** licenses a feed:
- **CANNEX**, sold through ICE with 25 years of pricing history, strongest on SPIA, DIA and income quotes ([ICE catalog](https://developer.ice.com/fixed-income-data-services/catalog/cannex)); its Luma-run Annuity Marketplace covers 60+ providers and targets smaller firms ([PR Newswire](https://prnewswire.com/news-releases/cannex-annuity-marketplace-launched-to-broaden-industry-access-to-annuity-evaluation-and-selection-tools-302152372.html))
- **Beacon's Annuity Switchboard** for fixed, indexed and RILA rate data ([PR Newswire](https://www.prnewswire.com/news-releases/beacon-streamlines-the-annuity-sales-process-with-the-introduction-of-annuity-switchboard-301162714))
- **AnnuityRateWatch**, including its GLIB calculator ([Retirement Income Journal](https://retirementincomejournal.com/article/annuityratewatch-com-launches-glib-calculator/?pdf=1826))
- **IRI–CANNEX Baseline Values** for deferred-annuity assumptions

None of these vendors publishes API pricing, so each needs a sales call. For tax, decide early whether to call PolicyEngine-US as a library or hand-code a simplified federal function for the Monte Carlo loop. Its licence was believed to be AGPL but was not confirmed, and that matters for a commercial product.

### Compliance guardrails: hard-code them into the templates

These go into the code and report templates, not a style guide.

First, label every output **"hypothetical planning estimate, not an illustration"**. Under state Model #245, illustrations are a regulated carrier document, and MoneyGuide itself says planning models do not replace them. Attach the carrier illustration to any recommendation.

Second, show guaranteed values next to non-guaranteed values, and attach **"guarantees depend on the claims-paying ability of the issuing insurance company"** to every guaranteed figure, matching the FK brand-kit rule. Never let FIA growth above the guaranteed minimum appear without that caveat and a stated assumption source.

Third, generate a **best-interest record** for each recommendation under Model #275's care, disclosure, conflict-of-interest and documentation duties ([NAIC brief](https://content.naic.org/sites/default/files/government-affairs-brief-annuity-suitability-best-interest-model.pdf)). The record holds the client profile and objectives, the options considered including the TSP annuity and doing nothing, the reason the chosen product fits, the comparison when replacing an existing policy, and disclosure of compensation type. It is now in place in 49+ jurisdictions, while New York applies its own Reg 187.

Fourth, for an insurance-only license, the tool must make **no securities recommendations**:
- VAs and RILAs are shown as "requires a securities license; refer out", and FINRA Rule 2330 governs deferred VAs ([FINRA](https://www.finra.org/rules-guidance/rulebooks/finra-rules/2330))
- TSP fund allocation (G, F, C, S, I, L) is entered as the client's current mix with a neutral assumed return; the tool never suggests changes to it
- any language about "moving money out of the market" is framed around income guarantees, not around market timing or comparing investment returns

Fifth, keep an immutable, timestamped version of every plan, assumption set and generated PDF, encrypted at rest. Even an insurance-only practice will be asked to reproduce what a client saw.

State guaranty-association limits were not verified in this research, so leave them out of client copy until counsel confirms them state by state.

### Tech stack: boring, cheap, and auditable

The recommended stack:
- **Front end:** Next.js (TypeScript and React) with a charting library, for the advisor app and the read-only client view.
- **Engine:** a Python service using NumPy (vectorized 1,000 trials × 40 years runs in well under a second), exposed through FastAPI. Port the hot loop to Rust or Go only if the guardrail solver needs it.
- **Database:** Postgres with JSONB for versioned plan documents and assumption sets.
- **PDFs:** rendered from HTML with headless Chrome. The Playwright pipeline already used for FK carousels would work.
- **Hosting:** auth with MFA through Auth0 or Cognito, on AWS with KMS encryption.
- **Assisted intake:** document extraction for OPM, TSP and SSA statements using an LLM with human confirmation of every extracted field.

Defer the SOC 2 audit, Plaid or Yodlee, and CRM APIs until outside agents pay to use the tool. For now, export a one-page summary into Hakeem's existing Notion and CRM workflow.

### Roadmap with rough cost and time

The only cost benchmarks found are agency-marketing estimates for fintech MVPs: **$60k to $200k, 8 to 16 weeks for a basic MVP, 6 to 10 people**, plus **15% to 25% for compliance** ([Netguru](https://netguru.com/blog/fintech-app-development-timeline); [GMTA](https://www.gmtasoftware.com/blog/fintech-app-development-cost/); [Bacancy](https://www.bacancytechnology.com/blog/fintech-app-development-cost); [SPD Tech](https://spd.tech/fintech-development/fintech-app-development-cost/)). A single-advisor, single-tenant tool with no aggregation sits at or below the low end. The phases below are estimates, not quotes.

| Phase | Scope | Time | Rough cost |
|---|---|---|---|
| 0. Spreadsheet prototype | FERS plus Social Security plus TSP floor ratio and a TSP annuity vs one SPIA comparison, tested on 5 to 10 real (anonymized) federal cases; validate against OPM estimates | 2 to 4 weeks | Under $5k (Hakeem's time plus an analyst) |
| 1. MVP (internal) | Deterministic engine, FERS and supplement, Social Security, TSP, SPIA, DIA, QLAC and MYGA objects, simple tax and RMD, floor-ratio chart, one-page PDF, best-interest record, manual product library | 10 to 14 weeks | About $40k to $80k (1 to 2 developers plus a part-time actuarial or compliance reviewer) |
| 2. Annuity depth | FIA crediting with income riders, roll-ups and surrender; Monte Carlo with stochastic mortality plus historical stress; strategy comparison panels; IRMAA and the senior deduction; document-upload intake; FEGLI module | 8 to 12 weeks | About $40k to $70k, plus data licences quoted by vendors |
| 3. Prospect funnel | A lite "federal paycheck check" behind the Comment PLAN quiz: three inputs, floor-ratio teaser, booking link | 3 to 4 weeks | About $10k to $20k |
| 4. Productize (optional) | Multi-tenant SaaS for other federal-focused agents: SOC 2, CANNEX or Beacon feed, CRM sync, guardrail solver | 6 to 12 months | $150k+ and recurring audit and data costs |

### How to differentiate

There are five edges, each tied to an incumbent weakness in the evidence.

The first is **federal-native intake and logic**. FERS, the supplement earnings test, the TSP annuity's real 2% rule and FEGLI's escalating costs are absent from generic suites.

The second is **contract-level annuity honesty**. Separate the income base from the account value, show rider fees and surrender years, and never use an illustrated FIA rate. At a moment when regulators are cracking down on inflated illustrations, that becomes the selling point rather than a constraint.

The third is **the floor ratio as the headline** instead of a probability score. It answers "can I pay my bills no matter what?" in one number that matches how safety-first federal retirees think.

The fourth is **fair comparison including "do nothing"**. Showing the TSP annuity and TSP installments alongside private products creates the best-interest record automatically and earns trust that a sales illustration cannot.

The fifth is **one page and one next step**. A monthly paycheck figure, a gap, and a cost to close it fit his reels, carousels and the Comment PLAN funnel. The same output becomes content.

## Conclusion

The research changes the build question from "how do I clone eMoney?" to "which job do eMoney, MoneyGuide and RightCapital leave undone?" The Big 3 won through distribution, goals-based clarity, and tax-aware decumulation. Their shared architecture of a projection kernel, Monte Carlo and rule tables is well understood and cheap to reproduce. Their annuity modeling is still a hand-entered approximation. For federal retirees the most important fact is one that generic tools and even pro-annuity research tend to miss: **these clients already own a large government annuity**. The best federal planner is therefore one that sometimes tells a client they need less annuity than expected and shows the math. That is a stronger trust signal than any feature list.

The sequencing implication is just as concrete. A spreadsheet prototype tested on real FERS cases will show within a month whether the floor ratio and the TSP-vs-private comparison change client decisions. Only that result should unlock spending on FIA rider depth and data licences. Before anything ships, confirm three items this research could not: the FERS COLA and survivor-election rules from OPM, the current TSP annuity rate from tsp.gov, and the state guaranty and illustration wording from counsel. Re-check every market-share, satisfaction and pricing figure against the primary T3 and Kitces reports before quoting it, because many of the figures here came from search summaries and vendor or competitor pages.
