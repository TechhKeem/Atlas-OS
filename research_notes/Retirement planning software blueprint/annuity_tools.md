# Annuity modeling in retirement planning software, specialist annuity tools, data, compliance and federal-employee specifics (US, as of Dec 2026)

Research note: during this session the fetch tool could not reach kitces.com, irionline.org, carltonfields.com, tsp.gov, opm.gov or law.cornell.edu (blocked by network settings). Findings below come from search-result summaries of those and other pages, not full-text reads. Where a claim rests on a single vendor or seller source, that is flagged. Items from general background knowledge that could not be sourced this session are kept in "Gaps" and marked UNVERIFIED.

## Q1. What annuity features do advisors say existing planning software handles badly? (eMoney, MoneyGuide, RightCapital and others)

### Takeaway
The mainstream planning platforms model annuities as **generic** contracts (a payout stream, or an account with an assumed return), not as specific carrier products. They do not natively model FIA crediting mechanics (caps, participation rates, spreads, resets) or rider roll-ups or benefit bases from live product data, and their own materials say a planning projection does not replace a carrier illustration. That gap is what IRI and CANNEX "Baseline Values", Income Lab, IncomeConductor and RetireUp try to fill.

### Cited Findings
- Michael Kitces: advisors can't really judge whether a particular annuity fits a client's plan "when no planning software can actually illustrate specific annuity products". He makes the same point about loan-based life insurance retirement strategies. — [Kitces (via search summary)](https://www.kitces.com/blog/is-financial-planning-software-preventing-the-growth-of-real-financial-planning-advice/)
- Kitces has also argued more broadly that planning software "has an innovation problem". — [Financial Planning](https://www.financial-planning.com/news/planning-software-has-an-innovation-problem-says-michael-kitces)
- **eMoney:** has an annuity "Guarantees" tab for living-benefit riders. A "Guarantees Apply To" field sets whether guarantees apply to withdrawals, to annuitization income, or both. To model a lifetime income rider the advisor sets "Income Only", chooses "Future Base Value" or "Riders", and **types in by hand** the guaranteed payout factor from the policy's rider for the age income begins. eMoney "doesn't model specific products offered by individual institutions" but can model the expected guaranteed income amount. — [eMoney blog: Breaking down the Annuities Guarantees tab](https://blog.emoneyadvisor.com/best-practices/breaking-down-the-annuities-guarantees-tab/)
- eMoney has run carrier-sponsored training ("Allianz: Modeling Guaranteed Income with Annuities in eMoney") and an eMoney–Allianz Life tie-up. This suggests carriers have to teach advisors how to enter their products by hand. — [eMoney webinar](https://emoneyadvisor.com/resources/webinars/allianz-modeling-guaranteed-income-with-annuities-in-emoney/); [WealthManagement.com](https://wealthmanagement.com/financial-technology/emoney-teams-up-with-allianz-life)
- **RightCapital:** for indexed annuities, "For modeling purposes, RightCapital utilizes the return for the Large Blend index when projecting future growth on the total balance". In other words, an FIA is modeled as an equity-return account, with no cap, participation, spread or 0% floor mechanics. — [RightCapital Help: Indexed Annuities](https://help.rightcapital.com/data-entry/profile/net-worth/indexed-annuities)
- RightCapital markets "streamlined annuity modeling" as a feature MoneyGuide lacks (vendor claim). — [RightCapital vs MoneyGuide](https://rightcapital.com/blog/rightcapital-vs-moneyguidepro-differences/)
- An Income Lab competitor page describes RightCapital as still building out annuity modeling, among other features (competitor claim). — [Income Lab: RightCapital alternative](https://incomelaboratory.com/rightcapital-alternative/)
- **MoneyGuide (Envestnet):** models "many different types of generic annuity products, ranging from SPIA to Deferred Income Annuities". Its own materials caution that modeling an annuity in planning software "will not replace the need for a product illustration". Its worked example splits a $1M portfolio into $500k annuity and $500k outside, against a $40k income need inflated at 2.5%. — [Envestnet eBook](https://resources.envestnet.com/i/1532497/7)
- Kitces Advisor Technology study (Aug 2025) satisfaction scores: RightCapital 8.6, eMoney 8.2, MoneyGuide 7.4 (as reported on a RightCapital page). — [RightCapital on Kitces report](https://www.rightcapital.com/blog/kitces-report-technology/)
- **The industry workaround is IRI and CANNEX "Baseline Values".** IRI and CANNEX built a standard set of capital-market-style assumptions for modeling deferred annuities (FIA, RILA, VA) in planning tools. They are updated quarterly and meant to give an initial, directional result. Standardizing this took "collaboration across carriers, distributors, Cannex, and the financial planning platforms". — [IRI news (search summary)](https://www.irionline.org/news/article/iri-and-cannex-develop-breakthrough-solution-to-simplify-annuity-modeling/page/23/); [IRI brochure "It's Never Been Easier to Model Annuities" (Dec 2024)](https://irionline.org/wp-content/uploads/2024/12/Its-Never-Been-Easier-to-Model-Annuities-Brochure.pdf); [IRI: Baseline Values bringing annuities into the conversation](https://www.irionline.org/news/article/iri-vision-iri-baseline-values-are-bringing-annuities-into-the-conversation/page/2)
- **RetireUp** was early (2016) to let advisors drag and drop specific carrier products into income plans. An example is Great American's American Legend III FIA with the IncomeSecure rider. — [InvestmentNews](https://www.investmentnews.com/fintech/retireup-drags-and-drops-annuities-into-retirement-income-planning/66421); [BenefitsPro](https://benefitspro.com/2016/02/16/retireup-adds-annuity-products-to-modeling-capabil)
- A rider "roll-up" grows only the income benefit base, not cash value, and typically costs about 0.95%–1.25% of the benefit base a year. Software that blends benefit base and account value misstates liquidity and death benefit. — [Annuity.org: roll-up rate](https://www.annuity.org/annuities/types/indexed/income-rider/rollup-rate/)
- **The "illustrated rate" problem:** an informal NAIC regulator review of indexed annuity illustrations found that two-thirds of products illustrated rates of 11%–27%. The cause was hypothetical or volatility-controlled indices with short or back-cast histories. Any engine that takes carrier "illustrated rates" as projected returns will overstate FIA growth. — [NAIC committee materials (search summary)](https://content.naic.org/sites/default/files/national_meeting/06-minutes-acmte_0.pdf)

### Inferences
- The recurring weak spots, pieced together from the sources above:
  - FIA crediting is reduced to an equity proxy (RightCapital) or a flat rate.
  - GLWB, GLIB and roll-up riders need hand-entered payout factors and benefit bases (eMoney).
  - The tools do not separate the benefit base from the account value and death benefit.
  - Rider fees on the benefit base and surrender schedules are not modeled.
  - There is no product-specific data feed and no side-by-side comparison of real contracts.
  - The tools still need a separate compliant carrier illustration.
- A tool built around annuities should model each contract as its own object, holding at least:
  - account value, benefit base, death benefit and surrender value tracked separately
  - crediting strategy parameters
  - rider fee basis
  - roll-up (simple or compound, years, stop at income start)
  - payout factor table by age and joint status
  - surrender schedule and free withdrawal percentage
  - MVA
  - tax basis (qualified vs non-qualified exclusion ratio)

### Gaps
- No primary eMoney, MoneyGuide or RightCapital documentation on QLAC handling or on whether DIA and QLAC payments are kept out of RMD calculations; not found.
- Could not confirm which planning platforms have actually loaded IRI and CANNEX Baseline Values (the full irionline.org page was blocked).
- No advisor survey that ranks specific annuity-feature complaints was found.

## Q2. Specialist annuity and income-planning tools on the market

### Takeaway
The market splits into four layers:
1. **Data and analytics feeds:** CANNEX, Beacon, Annuity Rate Watch, Morningstar Annuity Intelligence.
2. **Distribution and transaction platforms:** DPL, RetireOne, Envestnet Insurance Exchange, FIDx, Luma.
3. **Income-planning engines that handle annuities:** Income Lab, IncomeConductor, RetireUp.
4. **Client-profiling frameworks:** RISA.

None of these combines federal-employee modeling (FERS, FERS supplement, TSP annuity) with product-level annuity comparison. That is a gap.

### Cited Findings
- **CANNEX:** manages data, pricing and illustrations for insurance carriers and is a product-information source for distributors and third-party tools. It is sold through ICE Connect, with 25 years of historical pricing. — [ICE developer catalog: CANNEX](https://developer.ice.com/fixed-income-data-services/catalog/cannex)
- **CANNEX Annuity Marketplace** (with Luma, 2024): income, rate and yield data on annuities from 60+ providers, aimed at small and mid-size firms. — [PR Newswire](https://prnewswire.com/news-releases/cannex-annuity-marketplace-launched-to-broaden-industry-access-to-annuity-evaluation-and-selection-tools-302152372.html); [InvestmentNews](https://www.investmentnews.com/fintech/annuity-data-firm-cannex-inks-partnership-with-luma/253627)
- Since 2021 Luma has provided CANNEX product data and modeling support across fixed, FIA, RILA and VA. — [InvestmentNews](https://www.investmentnews.com/luma-partners-with-cannex-to-offer-annuity-data-tool-205179)
- CANNEX is actively commenting to the NAIC illustrations working group in 2026, including a proposal on modeling renewal caps and participation rates under scenarios. — [CANNEX proposal to NAIC WG (11/10/2026)](https://content.naic.org/sites/default/files/inline-files/cannex-proposal-naic-working-group-11102026.pdf); [CANNEX comment 04/14/2026](https://content.naic.org/sites/default/files/inline-files/Cannex-comment-naic-working-group-04142026.pdf); [CANNEX letter 03/23/2026](https://content.naic.org/sites/default/files/inline-files/Cannex-letter-naic-working-group-03232026.pdf)
- Annuities Genius partnered with CANNEX for SPIA and DIA quoting tools. — [PR Newswire](https://prnewswire.com/news-releases/annuity-software-for-financial-professionals-annuities-genius-partners-with-cannex-to-leverage-data-for-new-spiadia-tools-301426507.html)
- **Beacon Annuity Solutions** (affiliate of Beacon Research):
  - Its data is used by "the clear majority of annuity manufacturers" for product development, rate setting and competitive research.
  - Its "Annuity Switchboard" is an automated feed connecting carriers to distributors and software vendors. AIG certifies data through it.
  - Its fixed, indexed and RILA rate data is embedded in FIDx.
  - In 2017 it released a DOL-fiduciary research and disclosure platform.
  — [PR Newswire: Annuity Switchboard](https://www.prnewswire.com/news-releases/beacon-streamlines-the-annuity-sales-process-with-the-introduction-of-annuity-switchboard-301162714); [Wealth Advisor: AIG–Beacon](https://www.thewealthadvisor.com/article/aig-partners-beacon-certify-annuity-information-through-annuity-switchboard); [FIDx integrates Beacon](https://www.mychesco.com/a/news/business/fidx-integrates-beacon-data-to-streamline-annuity-sales/); [GlobeNewswire 2017](https://www.globenewswire.com/news-release/2017/06/09/1012200/0/en/Beacon-Annuity-Solutions-Releases-DOL-Fiduciary-Research-Disclosure-Platform.html)
- **AnnuityRateWatch.com:** founded 1995 to collect annuity data, build analytics software and keep a historical database. It expanded its fixed-annuity suite with a calculator that finds the highest guaranteed lifetime income benefit (GLIB). Agents in forums call it "decent" and "pretty great" (anecdotal). — [InsuranceNewsNet](https://insurancenewsnet.com/press-releases/AnnuityRateWatchcom-Expands-its-Suite-of-Fixed-Annuity-Analysis-Software-a-374623); [Retirement Income Journal: GLIB calculator](https://retirementincomejournal.com/article/annuityratewatch-com-launches-glib-calculator/?pdf=1826); [insurance-forums thread](https://www.insurance-forums.com/community/threads/annuity-rate-watch-cannex-annuities-genius-other-aggregators.107204)
- **Morningstar Annuity Intelligence:** VA and annuity research with an Annuity Expense Analyzer for calculating and disclosing costs. — [Morningstar](https://www.morningstar.com/products/annuity-intelligence)
- **Income Lab** (Sept 2024): added annuity modeling, head-to-head comparison and stress testing. Users can combine annuity payments with Social Security and portfolio withdrawals and compare rider mechanics (step-ups, roll-ups, caps, participation rates, benefit bases). No direct CANNEX integration was found. — [ThinkAdvisor](https://thinkadvisor.com/2024/09/18/income-lab-launches-head-to-head-annuity-evaluation-tools/?amp=1); [Income Lab press release](https://incomelaboratory.com/income-lab-launches-innovative-annuity-features-to-enhance-retirement-planning/); [Income Lab annuity planning software page](https://incomelaboratory.com/annuity-planning-software/)
- **IncomeConductor** (Dec 2025 update), a time-segmented ("bucket") income planner. Per the company release:
  - It simulates future annuity purchases and compares product options.
  - It models lifetime income, period-certain and rider-based income.
  - A COLA can be set on any annuity income stream, and growth rates are projected per contract.
  - It covers tax-ordered liquidation, Social Security optimization and Roth conversion simulation.
  - Non-qualified annuity income is taxed by withdrawal (LIFO) or exclusion-ratio method depending on contract type.
  — [BusinessWire](https://www.businesswire.com/news/home/20251218851228/en/IncomeConductor-Redefines-Annuity-Planning-with-Advanced-Modeling-Capabilities-for-Financial-Advisors); [ThinkAdvisor](https://www.thinkadvisor.com/2025/12/18/incomeconductor-aims-to-boost-annuity-modeling-with-updates/)
- **DPL Financial Partners:**
  - passed $5B in annuities on its platform (Oct 2025)
  - offers commission-free versions of "virtually every annuity product", with 75+ products from top carriers (Apr 2025)
  - serves 8,500+ RIA firms directly or through Black Diamond and Orion integrations
  - added life, LTC and DI insurance; named an EVP of Insurance Solutions in Dec 2025
  These figures are company-reported. — [BusinessWire via FinancialContent](https://www.financialcontent.com/article/bizwire-2025-10-21-dpl-financial-partners-surpasses-5-billion-in-annuities-on-platform); [InvestmentNews](https://www.investmentnews.com/fintech/indivisible-partners-selects-dpl-to-arm-advisors-for-insurance-business/260251); [FinancialContent Dec 2025](https://www.financialcontent.com/article/bizwire-2025-12-16-dpl-names-brad-mendenhall-to-lead-insurance-solutions)
- **RetireOne:** an RIA annuity platform. RIA annuity inflows grew at DPL and RetireOne in 2023. No current product detail was found. — [RIABiz DPL tag page](https://riabiz.com/tags/dpl-financial-partners/page/1)
- **RISA (Retirement Income Style Awareness, Wade Pfau and Alex Murguia):**
  - A profile of how a client prefers to source retirement income, built from surveys of retirees.
  - Six factors; the main axes are probability-based vs safety-first and optionality vs commitment.
  - The four quadrants map to four approaches: total return, time segmentation (buckets), risk wrap (annuity with living benefits) and income protection (floor plus upside).
  - 2023 three-part research series with the Retirement Income Institute; 2025 paper extending it to DC plans.
  - Critique: White Coat Investor warns it may tilt users toward annuities, and the tool is commercial.
  — [Kitces on RISA](https://www.kitces.com/blog/risa-framework-retirement-income-planning-client-preferences-total-return-strategy-risk-tolerance/); [Morningstar](https://www.morningstar.com/retirement/whats-your-retirement-income-style); [BusinessWire 2023](https://www.businesswire.com/news/home/20230111005296/en/RISA-and-the-Retirement-Income-Institute-Release-Groundbreaking-Three-Part-Research-Series); [Broadridge DC paper](https://broadridge.com/_assets/pdf/evaluating-retirement-income-strategies-for-defined-contribution-plans.pdf); [White Coat Investor review](https://www.whitecoatinvestor.com/retirement-income-style-awareness-profile-risa-review/)
- **Market context (LIMRA):**
  - Final 2025 US retail annuity sales were a record $464.1B, up 7%. The preliminary figure was $461.3B.
  - FIA: about $128B for the year, a record and the fifth straight year of growth. Q4 FIA was $34.1–34.4B; reports differ.
  - RILA: Q4 about $22.1–22.2B, up 23–24%, a record.
  - Traditional VA: $63.1B, up 8% (final). Another report says $65.2B.
  - Fixed-rate deferred (MYGA and others): $160.6B.
  - FIA and RILA together were 45% of 2025 sales, up from 24% a decade earlier.
  — [LIMRA final 2025](https://www.limra.com/en/newsroom/news-releases/2026/limra-final-u.s.-retail-annuity-sales-set-new-sales-high-totaling-$464.1-billion-in-2025/); [InsuranceNewsNet](https://insurancenewsnet.com/innarticle/limra-final-retail-annuity-sales-total-464-1-billion-in-2025); [Insurance Business](https://www.insurancebusinessmag.com/us/news/breaking-news/us-annuity-sales-hit-record-461-billion-as-indexed-products-surge--limra-565533.aspx); [Insurance Business: market doubles](https://www.insurancebusinessmag.com/us/news/breaking-news/annuity-market-doubles-in-five-years-on-demographic-wave-and-rate-tailwinds-566861.aspx)

### Inferences
- For an insurance-licensed (not RIA) advisor, commission-free RIA platforms (DPL, RetireOne) are less relevant than commissionable product data. The realistic data sources are CANNEX (through ICE Connect or a Luma-type licence), Beacon's Annuity Switchboard, AnnuityRateWatch, or an IMO's quoting tools. An MVP could take manual entry of the contract spec plus carrier illustration PDFs, and add a licensed feed later.
- FIA, MYGA and RILA now dominate sales, so the engine must handle fixed and indexed deferred products well, not just SPIAs.

### Gaps
- **Not found or not confirmed:**
  - "Retirement Analyzer" as a named product (unclear which vendor)
  - Stan the Annuity Man's tools (his site offers quote and calculator pages; no source retrieved)
  - Blueprint Income's current status (it was a direct-to-consumer annuity marketplace; 2025–26 status not found)
  - Envestnet Insurance Exchange details
  - Tamarac annuity support
- No public API pricing or terms for CANNEX, Beacon or AnnuityRateWatch were found. They need a sales conversation.

## Q3. Data needed and where it comes from

### Takeaway
Product data (fixed rates, FIA caps, participation rates and spreads, rider roll-ups, fees, payout factors, SPIA and DIA quotes) comes from carriers and is aggregated by **CANNEX** (strongest on SPIA, DIA and income quotes and illustrations; carrier-facing), **Beacon** (fixed, indexed and RILA rate history; Switchboard feed), and **AnnuityRateWatch**. Generic forward assumptions for deferred annuities can come from **IRI and CANNEX Baseline Values** (updated quarterly). Federal data (TSP annuity rate index, FERS rules) comes from TSP, OPM and eCFR.

### Cited Findings
- CANNEX provides data, pricing and illustrations for carriers and is a source for distributors and third-party tools, with 25 years of history through ICE. — [ICE developer catalog](https://developer.ice.com/fixed-income-data-services/catalog/cannex)
- Beacon's Switchboard is "a fully automated data delivery platform that connects insurance carriers to its ecosystem of distributors and software providers". — [PR Newswire](https://www.prnewswire.com/news-releases/beacon-streamlines-the-annuity-sales-process-with-the-introduction-of-annuity-switchboard-301162714)
- IRI and CANNEX Baseline Values are standard assumptions for deferred annuity modeling, updated quarterly. — [IRI brochure](https://irionline.org/wp-content/uploads/2024/12/Its-Never-Been-Easier-to-Model-Annuities-Brochure.pdf)
- Rider fees are typically about 0.95–1.25% of the benefit base, and the roll-up applies to the benefit base only. — [Annuity.org](https://www.annuity.org/annuities/types/indexed/income-rider/rollup-rate/)
- eMoney asks for the guaranteed annuitization payout factor stated in the rider for the age income begins. These are age-banded payout percentages that must be captured per product. — [eMoney blog](https://blog.emoneyadvisor.com/best-practices/breaking-down-the-annuities-guarantees-tab/)
- Example SPIA market quotes: for a 65-year-old single male, about $2,400–$2,650 a month per $400k premium (single article; a point-in-time example). — [Yahoo Finance](https://finance.yahoo.com/markets/options/articles/400-000-annuity-guarantees-2-132004292.html)
- Annuity value depends on the mortality table used: valued with population mortality, products show lower expected present discounted values (EPDVs) than with annuitant mortality. The engine needs a mortality table choice (for example SOA annuitant tables vs population or health-adjusted tables). — [Solomon & Poterba, MIT 2026](https://economics.mit.edu/sites/default/files/2026-01/Annuity%20Values%20100925%20final.pdf)
- Indexed-product renewal caps and participation rates can change after issue. CANNEX has proposed ways to model renewal rates under scenarios to the NAIC. — [CANNEX proposal 11/10/2026](https://content.naic.org/sites/default/files/inline-files/cannex-proposal-naic-working-group-11102026.pdf)

### Inferences
Suggested minimum data model per product (inferred from the above):

| Group | Fields |
|---|---|
| Identity | carrier, AM Best and other ratings, state availability |
| Product | type (SPIA, DIA, QLAC, MYGA, FIA, RILA, VA) |
| Fixed and MYGA rates | guaranteed rate and term, first-year vs guaranteed minimum |
| FIA and RILA crediting | index, crediting method, cap, participation, spread, buffer or floor, term |
| Surrender | surrender schedule, MVA, free-withdrawal percentage |
| Income rider | fee and its basis, roll-up (rate, simple or compound, years), payout factor table (age, single or joint), step-up rules |
| Death benefit | death benefit rules |
| Payout terms | SPIA and DIA payout per $100k by age, sex, joint, COLA, period certain, cash refund |
| Provenance | effective date (rates change weekly) |

### Gaps
- Exact field schemas of CANNEX or Beacon feeds were not found.
- Whether carriers offer public APIs (for example Allianz, Athene or F&G developer portals) was not found.

## Q4. Compliance for annuity illustrations and recommendations

### Takeaway
Fixed and indexed annuity sales by an insurance-licensed producer fall under state insurance law. The key pieces:
- the **NAIC Suitability in Annuity Transactions Model Regulation #275**: best interest, with care, disclosure, conflict-of-interest and documentation duties; adopted in 49 jurisdictions as of Aug 2025, while New York has its own Reg 187
- the **NAIC Annuity Disclosure Model Regulation #245**: illustration standards; under active revision in 2026 because of inflated indexed-annuity illustrations; RILAs are outside its scope

**FINRA Rule 2330** applies only to deferred variable annuities, which are securities and need a securities licence. Guarantees must always be tied to the insurer's claims-paying ability.

### Cited Findings
- Model #275 2020 revisions: a four-part best interest obligation (care, disclosure, conflict of interest, documentation), aligned with SEC Reg BI. — [NAIC government affairs brief](https://content.naic.org/sites/default/files/government-affairs-brief-annuity-suitability-best-interest-model.pdf); [NAIC topic page](https://content.naic.org/insurance-topics/annuity-suitability-and-best-interest-standard)
- Adoption: the NAIC brief (Aug 8, 2025) says 49 jurisdictions. ACLI counted New Jersey as the "50th state" to adopt best-interest standards. New York has its own enhanced standard. — [NAIC state page #275](https://content.naic.org/sites/default/files/model-laws-state-page-275.pdf); [Insurance Business](https://www.insurancebusinessmag.com/us/news/risk-compliance-legal/new-jersey-becomes-50th-state-to-adopt-bestinterest-standards-for-annuities-533058.aspx)
- On Nov 5, 2025 the NAIC Annuity Suitability WG adopted revised safe-harbor guidance for annuities that are federally registered securities. — [NAIC Revised Safe Harbor Guidance](https://content.naic.org/sites/default/files/inline-files/Revised%20Safe%20Harbor%20Guidance%20Adopted%2011.5.25.pdf)
- Model #245 (Annuity Disclosure):
  - The NAIC Life Insurance and Annuities Illustrations (A) WG is revising illustration requirements because of unrealistic expectations; two-thirds of indexed annuity illustrations showed 11–27% rates.
  - A Request for Model Law Development to revise #245 was approved.
  - Industry (IALC) submitted a redline; comments on potential #245 changes and a proposed short-term actuarial guideline were due 7/17/2026.
  - IRI urged prioritizing the Model over a parallel AG.
  - RILAs are not within #245's scope.
  — [Model #245 text](https://content.naic.org:443/sites/default/files/model-law-245.pdf); [IALC comment](https://content.naic.org/sites/default/files/inline-files/ialc-comment.pdf); [IRI comment](https://content.naic.org/sites/default/files/inline-files/iri-comment.pdf); [NAIC committee minutes](https://content.naic.org/sites/default/files/national_meeting/06-minutes-acmte_0.pdf); [Project history #245](https://content.naic.org/sites/default/files/model-laws-project-history-245.pdf)
- **FINRA Rule 2330** (deferred VAs):
  - covers recommended purchases, exchanges and initial subaccount allocations
  - requires a suitability determination, including whether an exchange benefits the customer
  - a registered principal must review and approve the application before it goes to the insurer (the application can be held up to 7 business days)
  - requires written supervisory procedures, training, and surveillance of exchange rates
  — [FINRA Rule 2330](https://www.finra.org/rules-guidance/rulebooks/finra-rules/2330); [Reg Notice 10-05](https://www.finra.org/rules-guidance/notices/10-05)
- MoneyGuide's own disclaimer: annuity modeling in planning software does not replace a product illustration. — [Envestnet eBook](https://resources.envestnet.com/i/1532497/7)

### Inferences
- **Design implication:** the tool should label its projections as hypothetical planning estimates, not illustrations. It should:
  - show guaranteed values next to non-guaranteed values
  - never show FIA growth above guaranteed minimums without the caveat
  - store a best-interest record: client profile, products considered and why one was chosen, replacement comparison, disclosure of compensation type
  - put the claims-paying-ability language on every guarantee (this matches the FK brand kit rule in the project's CLAUDE.md)
- Showing an FIA at a back-tested or hypothetical index return is exactly what regulators are targeting in 2026. A conservative default, such as IRI and CANNEX Baseline Values or a capped stochastic model, is safer.
- VAs and RILAs are securities. An insurance-only producer cannot recommend them, so the tool should restrict or label those for this user.

### Gaps
- **Claims-paying ability and guaranty associations:** no source retrieved for the exact standard disclosure wording or for state guaranty association limits (commonly $250k annuity present value in many states; UNVERIFIED and varies by state).
- **AG 49-A** applies to indexed universal life, not annuities, and no source was retrieved this session to confirm whether a new annuity AG was adopted in late 2026.
- No full text of #245's current illustration rules was retrieved (for example the rule that illustrated index history be limited and that the guaranteed scale be shown).
- State-specific replacement forms were not researched.

## Q5. Federal-employee specifics (FERS, FERS supplement, TSP, TSP annuity, FEGLI) and TSP annuity vs private annuity

### Takeaway
The FERS pension plus Social Security (and the FERS supplement before 62) already form a large inflation-adjusted income floor. The TSP's MetLife annuity is a narrow, irrevocable product:
- its rate is tied to a corporate bond index
- the increasing option is a **fixed 2% a year**, since a 2020 rule change; it was CPI-W capped at 3% before
- minimum purchase $3,500

A tool should compare it with private SPIA, DIA or QLAC quotes for the same age, sex, joint percentage, COLA and refund option, and also against keeping money in TSP and using installments.

### Cited Findings
- **FERS basic annuity:** 1.1% × high-3 × years if retiring at 62 or older with 20 or more years; otherwise 1%. OPM's example: 1.1% × $90,000 × 20 = $19,800 a year. — [OPM FERS computation](https://www.opm.gov/retirement-services/fers-information/computation/)
- FERS retirees under 62 (other than special categories) get no COLA until 62. — [USPS ELM 586](https://about.usps.com/manuals/elm/html/elmc5_061.htm)
- **FERS supplement:** paid from MRA to 62 to regular retirees; MRA+10 retirees do not get it. — [OPM annuity supplement](https://www.opm.gov/retirement-center/fers-information/types-of-retirement/tabs/annuity-supplement/); [FedTools 2026 guide](https://www.fedtools.com/blog/fers-special-retirement-supplement-guide-2026)
- **Supplement earnings test:**
  - 2026 limit $24,480 (2025: $23,400), the same as SSA's exempt amount
  - $1 reduction for every $2 above the limit
  - counts only earned income; TSP withdrawals, pensions, interest and dividends do not count
  - special-category (LEO, firefighter, ATC) retirees are exempt until MRA
  - the reduction is applied from July of the following year after OPM's survey
  — [FedTools 2026](https://www.fedtools.com/blog/fers-supplement-earnings-limit-2026); [OPM BAL 25-103](https://www.opm.gov/retirement-center/publications-forms/benefits-administration-letters/2025/25-103.pdf); [GovExec primer](https://govexec.com/pay-benefits/2024/11/primer-fers-supplement/400777)
- **TSP annuity (current eCFR 5 CFR 1650):**
  - minimum purchase $3,500, including a partial annuitization
  - increasing annuity: payments rise once a year on the anniversary "by a fixed rate of 2 percent", and the 2% also applies to a joint survivor
  - before 2020 the increase was the lesser of 3% or the CPI-W increase; the 2020 Federal Register rule moved to the fixed 2%
  - fixed-dollar installments must be at least $25; life-expectancy installments have no minimum
  — [eCFR 5 CFR 1650.14](https://www.ecfr.gov/current/title-5/chapter-VI/part-1650/subpart-B/section-1650.14); [Federal Register 2020-03553](https://www.govinfo.gov/content/pkg/FR-2020-03-03/pdf/2020-03553.pdf); [FedWeek](https://www.fedweek.com/issue-briefs/tsp-proposes-reducing-inflation-protection-in-annuity-option)
- **TSP annuity options:** single or joint life (joint at 50% or 100%), level or increasing, cash refund, and 10-year certain (single life only). The increasing option with a joint annuitant requires a spouse. — [FedTools TSP annuity 2026](https://www.fedtools.com/blog/tsp-annuity-options-explained-2026); [TSP archived options page](https://webarchive.library.unt.edu/web/20121006234224/https://www.tsp.gov/planparticipation/annuitiesbp/options.shtml)
- **TSP annuity interest rate:** set monthly from the prior month's ICE Corporate A-AA bond index. December 2025 was reported as 4.575% (secondary source; verify on tsp.gov). — [Annuity.org TSP annuity](https://annuity.org/annuities/types/tsp-annuity)
- **TSP annuity vs private SPIA:** annuity sellers claim TSP/MetLife rates are often 5–15% below the top of the private SPIA market. These are seller claims with no dated rate sheet. Private contracts offer more customization; married participants have 17 TSP payout combinations. — [AnnuityExpertAdvice](https://www.annuityexpertadvice.com/annuity-basics/rollovers/tsp-to-annuity/pros-and-cons/); [FedSmith: pros and cons of the "antiquated" TSP annuity](https://fedsmith.com/2018/11/13/pros-cons-antiquated-tsp-annuity); [Hans Goldstein](https://hansgoldstein.com/annuity-reviews/best-annuity-for-federal-employees-tsp/)
- **FEGLI in retirement:**
  - Basic defaults to 75% reduction if no election (SF 2818), and Basic is free after 65 at 75% reduction.
  - Options B and C can be split between Full Reduction and No Reduction multiples.
  - Full Reduction cuts coverage by 2% of the pre-retirement amount a month for 50 months, starting at 65 (or at retirement if later), and is free once reductions start.
  - No Reduction keeps the coverage but premiums continue after 65.
  — [OPM FEGLI guide for retiring employees](https://www.opm.gov/retirement-center/benefits-officers-center/reference-materials/fegli-guide-for-retiring-employees.pdf); [OPM Option B in retirement](https://www.opm.gov/retirement-center/apply/fegli-calculator/option-b-additional-insurance-in-retirement/); [OPM FAQ](https://www.opm.gov/frequently-asked-questions/insure-faq/life/do-i-have-to-pay-for-my-insurance-coverage-after-i-retire/)

### Inferences
- **Engine logic for TSP annuity vs private annuity:**
  1. Quote the TSP annuity using the current month's index rate (TSP calculator).
  2. Quote private SPIAs through CANNEX or carriers for an identical structure (joint percentage, 2% increase, cash refund).
  3. Compare payout per $100k, inflation path, refund and death features, carrier rating, flexibility (a private QLAC or DIA can defer; the TSP annuity is immediate), and state guaranty coverage. MetLife backs the TSP annuity; there is no federal guarantee of the payments (UNVERIFIED).
  4. Include the TSP option of staying invested with life-expectancy installments.
- **The federal income floor is already large.** FERS pension, Social Security and the supplement bridge (before 62) cover much of it. So the right annuity amount is often "fill the gap between essential expenses and the FERS + SS floor", not "annuitize the TSP".
- **FEGLI Option B costs rise steeply with age.** Comparing FEGLI with private term or permanent life insurance is a natural cross-sell module for an insurance-licensed advisor, with compliance care on replacements.

### Gaps
- **Diet COLA** (UNVERIFIED, from background knowledge): if CPI is 2% or less the COLA equals CPI; if CPI is between 2% and 3% it is 2%; if CPI is above 3% it is CPI minus 1%. Not sourced this session.
- **Survivor benefit cost** (UNVERIFIED): the FERS survivor annuity costs a 10% reduction for a 50% survivor benefit, or 5% for 25%. Not sourced.
- Current TSP withdrawal rules (partial withdrawals, mixing installments, Roth/traditional pro-rata, RMD age 73) could not be read from tsp.gov (blocked).
- No 2026 MetLife TSP annuity rate sheet was found.
- Whether FEHB or Medicare interplay belongs in scope was not researched.

## Q6. What makes a tool good at showing "income floor" / guaranteed lifetime income vs market portfolio?

### Takeaway
Good floor-versus-upside tools:
- **separate essential from discretionary spending**
- **show the guaranteed floor** (pension, Social Security, annuities) **as a stacked layer** against essential spending
- report outcomes beyond "probability of success", such as spending level, legacy, shortfall magnitude and downside spending
- model each annuity as its own contract with its own COLA, tax treatment and guarantee
- match the strategy to the client's income style (RISA)

### Cited Findings
- **IncomeConductor's strengths:** per-contract COLA, per-contract growth separate from portfolio segments, lifetime and period-certain and rider income, and time-segmented buckets with tax ordering. — [BusinessWire](https://www.businesswire.com/news/home/20251218851228/en/IncomeConductor-Redefines-Annuity-Planning-with-Advanced-Modeling-Capabilities-for-Financial-Advisors)
- **Income Lab** combines annuity payments with Social Security and portfolio withdrawals and stress-tests annuity options head-to-head. — [ThinkAdvisor](https://thinkadvisor.com/2024/09/18/income-lab-launches-head-to-head-annuity-evaluation-tools/?amp=1)
- **RISA** matches safety-first and commitment-oriented clients to income protection or risk-wrap strategies, and probability-based clients to total return. — [Kitces on RISA](https://www.kitces.com/blog/risa-framework-retirement-income-planning-client-preferences-total-return-strategy-risk-tolerance/)
- Pfau: failure rates are a limited yardstick because they ignore the lost enjoyment from spending more earlier. — [Pfau, Advisor Perspectives](https://www.advisorperspectives.com/newsletters13/Breaking_Free_from_the_Safe_Withdrawal_Rate_Paradigm.php)

### Inferences
- **Recommended visuals:**
  1. A stacked income chart by age: FERS pension, then Social Security, then annuity layers, then portfolio withdrawals, against an essential-expense line.
  2. A "floor coverage ratio": guaranteed income ÷ essential spending.
  3. Side-by-side outcome panels (all portfolio, partial SPIA, FIA with GLWB, DIA or QLAC), each showing sustainable spending, 10th-percentile spending, median and 10th-percentile legacy, and liquidity at ages 75, 85 and 95.
  4. A guaranteed vs non-guaranteed toggle, with the claims-paying-ability caveat.

### Gaps
- No independent usability study comparing floor-visualization tools was found.

## Q7. What do academic studies (Pfau, Milevsky, Blanchett and others) show about annuitization and probability of success?

### Takeaway
The research broadly supports **partial annuitization**:
- Mixing stocks with SPIAs or DIAs tends to dominate bond-heavy portfolios on the spending-versus-legacy frontier (Pfau 2013).
- Pooled annuities can deliver the same retirement security with about 15–25% less savings (SOA 2017).
- Retirees spend about twice as much from guaranteed income as from equal investment wealth (Blanchett and Finke).
- The value of annuitizing depends on mortality and health, pricing (the mortality table used) and attitude to longevity risk (Milevsky).

Caveats: much of the work is industry-funded, and results depend on the rate environment and the success metric used.

### Cited Findings
- **Pfau (Journal of Financial Planning, Feb 2013):** for a 65-year-old couple needing a 4% inflation-adjusted withdrawal, the efficient frontier of income strategies is "generally combinations of stocks and fixed SPIAs". Bonds, inflation-adjusted SPIAs and VA/GLWBs were not on the frontier in that case. — [FPA PDF FEB13 Pfau](https://www.financialplanningassociation.org/sites/default/files/2020-10/FEB13%20Pfau.pdf)
- **Follow-up (JFP, Nov 2013):** annuitizing immediately while holding stocks "does not produce the only efficient" strategy; the timing of annuity purchases matters. — [FPA: Timing of annuity purchases](https://financialplanningassociation.org/article/journal/NOV13-efficient-retirement-income-strategies-and-timing-annuity-purchases)
- **Pfau (JFP, Jul 2015):** buying deferred income annuities before retirement can reduce retirement costs. — [FPA JUL15](https://www.financialplanningassociation.org/journal/Pages/JUL15-Reduce-Retirement-Costs-with-Deferred-Income-Annuities-Purchased-before-Retirement.aspx)
- **Pfau (JFP, Feb 2017), "Risk Pooling vs Risk Premium":** compares annuity risk pooling with equity risk premium strategies. — [FPA FEB17](https://financialplanningassociation.org/article/journal/FEB17-retirement-income-showdown-risk-pooling-versus-risk-premium)
- **Pfau (2019, with Kitces commentary):** "Those favouring spending and true liquidity will find that it's much more difficult than commonly assumed for an investments-only strategy to outperform a strategy with partial annuitization." — [BenefitsPro](https://www.benefitspro.com/2019/04/24/partial-annuitization-generates-spending-power-better-than-investment-only-portfolios-study?amp=1)
- **Kitces' SPIA sustainability analysis:** argues that analyses which treat a SPIA as an asset "spent" understate its effect. — [Kitces (title only; page blocked)](https://www.kitces.com/blog/understanding-the-true-impact-of-single-premium-immediate-annuities-on-retirement-income-sustainability/)
- **Blanchett and Finke, "Guaranteed Income: A License to Spend"** (SSRN 2021; Retirement Income Institute 2024):
  - Investment assets support about half the extra spending that the same amount of guaranteed-income wealth supports.
  - About 60% of respondents would feel more comfortable spending on non-essentials from $10k of income than from $140k of wealth.
  - Industry-funded.
  — [HRS bibliography](https://hrs.isr.umich.edu/bibcite/reference/18364); [InvestmentNews](https://www.investmentnews.com/retirement/news/retirees-spend-twice-as-much-when-they-have-guaranteed-income-research-finds-254930)
- **Blanchett and Finke:** guaranteed income can let retirees hold more risky assets. — [Benefits Pro / search summary](https://www.benefitspro.com/2019/04/24/partial-annuitization-generates-spending-power-better-than-investment-only-portfolios-study?amp=1)
- **SOA 2017 longevity pooling report:** equivalent retirement security with 15–25% fewer savings when pooled life annuities are available, depending on wealth and risk preferences. — [SOA report](https://www.soa.org/globalassets/assets/Files/Research/Projects/2017-longevity-pooling-report.pdf)
- **Milevsky and Huang:** the "value of mortality pooling" (the mortality credit) depends on aversion to longevity risk. The model assumes frictionless markets, symmetric mortality beliefs and no existing pension. That last assumption is important for FERS retirees, who already hold a large pension. — [SOA presentation](https://www.soa.org/globalassets/assets/files/research/projects/2017-longevity-pooling-presentation.pdf)
- **Milevsky, "Swimming with Wealthy Sharks":** the Compensation Law of Mortality means lower-income people face more longevity uncertainty, so the value of pooling varies with individual health and wealth. — [arXiv](https://arxiv.org/pdf/1811.11326)
- **Hershfield, Milevsky, Mitchell et al. (NBER w35145, 2025):** review the annuity puzzle and policy approaches. — [NBER](https://www.nber.org/system/files/working_papers/w35145/w35145.pdf)
- **Solomon and Poterba (MIT, 2026):** annuity money's worth is lower under population mortality than under annuitant mortality. — [MIT](https://economics.mit.edu/sites/default/files/2026-01/Annuity%20Values%20100925%20final.pdf)
- **SOA "Optimal Retirement Income" research series** (phases 1–3), on optimal retirement income strategies. — [SOA phase 1](https://www.soa.org/Files/Research/research-2015-optimal-retirement-income-phase-1.pdf); [SOA phase 3](https://www.soa.org/files/research/research-opt-retire-phase-3.pdf)

### Inferences
- **Engine recommendations:**
  - Use Monte Carlo with stochastic mortality (not a fixed age-95 end) so mortality credits show up.
  - Measure outcomes as sustainable spending and downside spending, legacy, and shortfall magnitude, not only probability of success.
  - Value annuities with annuitant mortality for pricing but client-specific (health-adjusted) mortality for the client's value.
  - Model the FERS pension as a pre-existing annuity, which lowers the marginal value of more annuitization for many federal retirees.
  - Allow DIA or QLAC purchases before retirement and annuitization in stages over time.
- **Bias caution:** many supportive studies (Retirement Income Institute, Alliance for Lifetime Income) are industry-funded. The tool's methodology documentation should cite the independent ones (SOA, NBER, MIT) and say plainly where the assumptions came from.

### Gaps
- No Pfau–Blanchett co-authored paper on partial annuitization and probability of success was found.
- No 2024–2026 studies on FIA with GLWB vs SPIA efficiency were retrieved.
- Current (2026) SPIA payout rates used in academic comparisons were not retrieved.
