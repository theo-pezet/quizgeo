# Economic simulator — design v1 (Bedrock lot 6, revised after the final review)

Status: **architecture validated by ChatGPT; parameters still draft.** The skeleton in this folder is tested but **not connected to any exercise**. Nothing here changes what learners see today.

## 1. Why

The finance@1 generator draws its five figures independently. In the audit, 10,000 cases gave ROAS from 0.5 to 30 and 12 % negative gross margins: learners could build wrong intuitions. The simulator derives every figure from one coherent shop, so the numbers agree with each other and "what if" questions become possible.

## 2. Architecture: hidden world, visible observations

```
createWorld(archetype, seed)  →  hidden parameters (the truth about the shop)
simulateMonth(world, budget)  →  truth (what ads really caused) + reported (what the shop and the ad platform show)
observe(month, view)          →  only what the learner may see, rounded like real reports
```

- One month, one paid channel, three archetypes (`apparel`, `beauty`, `homeGoods`). Nothing else until an exercise needs it.
- Causal chain: budget → CPC, which rises with budget (`cpc = baseCpc × (1 + budget / saturationBudget)^elasticity`, so returns diminish) → paid clicks → paid orders → share really caused by ads (`incrementality`). Orders × AOV → revenue → COGS through the gross margin → variable costs (shipping, payment, packaging) → contribution. The ad platform reports `paid orders × (1 + attributionBias)`.
- **Counterfactual (no ads)**, made explicit after the review: `baselineOrders = organicVisits × organicConversion` is the month without advertising. Paid orders that are not incremental are customers who would have bought anyway and came through an ad instead; they are taken from the baseline (`cannibalised`, never more than the baseline). So `orders(budget) = baselineOrders + incrementalOrders(budget)`, and `simulateMonth(world, 0)` (`counterfactual(world)`) is exactly the no-ads month. Tested on 30,000 worlds. v0 added every paid order on top of the baseline, which contradicted its own incrementality: fixed in v1.
- Views: `finance-kpis` returns exactly the five fields of a finance@1 case, so a future generator `finance@2` can feed every existing exercise unchanged. `holdout-test` returns what a holdout experiment would reveal (orders really caused by ads).
- Versioning: every world carries `{ id: "ecommerce-month", version, archetypesVersion }`. Attempts already store the figures shown (lot 2), so changing the simulator never rewrites history.
- Randomness: the seed is hashed (SplitMix32), one independent stream per parameter (Mulberry32). Consecutive seeds are unrelated (tested: lag-1 correlation < 0.1), and adding a parameter later does not shift the others.
- Draws are triangular on [min, mode, max]: typical values are common, extremes rare, nothing outside the range.

## 3. The five kinds of data, kept apart

| Kind | Where | Rule |
|---|---|---|
| **Sourced sector data** | `archetypes.mjs`, `basis: "sourced"` + source ids below | Anchored on a public figure, converted to euros and widened into a range. |
| **Teaching assumptions** | `archetypes.mjs`, `basis: "pedagogical"` | Chosen so cases are readable and teach something. Must be validated or replaced. A test fails if a range has no basis, or a sourced range has no source. |
| **Simulated parameters** | `createWorld().params` | Drawn per shop; never shown to learners. |
| **Observations** | `observe()` | The only data an exercise may display, rounded like real reports. |
| **Attributed vs incremental** | `reported.attributed*` vs `truth.incremental*` | Attributed = what the ad platform credits. Incremental = what ads really caused compared with the no-ads month. Only a holdout view shows the second. |

Gross margin vs contribution margin: `grossMargin` covers product cost only; `variableCostShare` (6–16 %, teaching assumption) adds shipping, payment fees and packaging. `truth.incrementalContribution` = incremental revenue × (gross margin − variable costs) − ad spend. Returns are not modelled.

## 4. Sources (checked 14 Dec 2026, through public summaries — primary documents still to be read; ChatGPT has not verified them yet)

| Id | Figure used | Period | Geography / population | Limits | Where found |
|---|---|---|---|---|---|
| S1 | Average gross margin of listed apparel companies: 56.88 % | Jan 2026 dataset | US listed companies (NYU Stern) | Large retailers, not small online shops | Shopify, *Retail benchmarks* — https://www.shopify.com/blog/retail-benchmarks |
| S2 | Average order value about $172–182 globally; $48 (consumer goods) to $569 (luxury) | Not stated (2026 summaries) | Dynamic Yield client sites, worldwide | Secondary summaries; clients are mid/large sites. **Not used** for any range | https://www.rivo.io/blog/average-order-value-industry |
| S3 | Shopify stores convert 1.3 % on average, top 20 % at 2.8 % or more | Nov 2026 | Shopify stores using Littledata | One platform, one analytics app | https://www.shopify.com/ae/blog/ecommerce-benchmarks |
| S4 | Conversion 1.4 % (Littledata median), 1.97 % (IRP Commerce), 2.72 % (Dynamic Yield) | Sept 2026 / 12 months | UK & Ireland (IRP); worldwide (DY) | Secondary summary; definitions differ (sessions vs visitors) | https://www.clickpost.ai/en-us/blog/ecommerce-conversion-rate-statistics |
| S5 | Median gross margin: apparel 62 %, beauty 69 %, homewares 64 %; beauty AOV $63 | Undated (2025–2026) | Shopify stores using the AMP app | One app's customers; methodology not published | https://useamp.com/benchmarks/apparel, https://useamp.com/benchmarks/beauty, https://useamp.com/benchmarks/electronics |
| S6 | Google Ads search average CPC $5.26 (2025), $5.42 (2026), all industries | Apr 2024–Mar 2026 | US search campaigns (WordStream) | Mostly lead generation, not shopping ads. **Not used** | https://www.wordstream.com/online-advertising-benchmarks |
| S7 | Apparel median ROAS 3.88 on Google Ads, 2.26 on Meta | Not stated | Not stated in the summary | Secondary; only a plausibility check, never a target | Shopify, *Retail benchmarks* (above) |

Dollar and pound figures are used as orders of magnitude for euro ranges, not converted exactly. Known disagreements: home goods margins from about 40–55 % (opensend.com) to 64 % (useamp.com): that range stays pedagogical. `incrementality` and `attributionBias` are **teaching assumptions, provisionally validated as such, never universal benchmarks**.

## 5. What the model produces today (10,000 shops per archetype, v1)

These are outcomes, not targets: archetypes are not tuned to give every sector the same ROAS. The test only checks a sanity band (median between 1 and 10).

| Archetype | Attributed ROAS p1 / median / p99 | Paid-media CAC median | Gross profit less ads < 0 | Ads not paying back on the first order (incremental contribution < 0) |
|---|---|---|---|---|
| apparel | 1.16 / 3.90 / 12.2 | €38 | 0.3 % | 63 % |
| beauty | 1.00 / 3.20 / 9.9 | €36 | 0.2 % | 63 % |
| homeGoods | 1.16 / 4.20 / 14.1 | €48 | 0.2 % | 72 % |

Compare finance@1: ROAS 0.5–30, 12 % negative gross margin, no link between figures.

The last column rose from about 50 % (v0) to 63–72 % because variable costs are now counted. It is intended that a reassuring reported ROAS often hides ads that do not pay back on the first order, but repeat purchases are not counted yet, so this share overstates the real-world picture. To revisit with the LTV/retention chapter.

## 6. Deficit scenarios and validation

Losses happen on purpose: `createWorld(archetype, seed, overrides)` sets parameters explicitly (e.g. "ad trap": gross margin 20 %, budget €30,000), and the world records its overrides. Random worlds stay economically sound (gross margin always positive).

Validation: overrides must name a known parameter and stay within physical bounds (`PARAM_BOUNDS`: shares in [0, 1], positive amounts…), which are wider than the archetype ranges on purpose. Budgets must be between 0 and €1,000,000 (`MAX_BUDGET`); beyond that the CPC curve was never checked. A zero budget is the counterfactual month.

Precision: `observe(..., { precision: "cent" })` (default) gives amounts to the cent for first lessons; `"report"` rounds like a monthly report (revenue to €10, spend to €100) for advanced missions.

## 7. Tests (`world.test.mjs`)

Every range has a basis and sources when sourced; every parameter has physical bounds; draws stay in range; worlds are deterministic and versioned; on 30,000 worlds: revenue = orders × AOV, 0 < COGS < revenue, incremental ≤ paid ≤ attributed ≤ all orders, attributed revenue ≤ revenue, **orders − no-ads orders = incremental orders**; CPC rises with budget and clicks grow sublinearly; median ROAS in a sanity band (1–10), p1 > 0.5, p99 < 20; the "hidden loss" share stays between 20 % and 85 %; budgets and overrides validated; an intentional deficit scenario works; contribution < gross profit; cent vs report precision; no lag-1 pattern; the finance view has the finance@1 shape.

## 8. Out of scope for now (on purpose)

Several months and seasonality, several channels, returns, repeat purchases over time (only a `repeatRate12m` parameter exists, unused), competition, VAT. Each should come with the exercise that needs it.

## 9. Decisions (ChatGPT and Théo, 14 Dec 2026)

1. Keep `apparel`, `beauty`, `homeGoods`. Add a subscription model with the LTV/retention chapter.
2. `incrementality` and `attributionBias` validated provisionally as teaching assumptions, never as universal benchmarks.
3. `finance@2` for new cases only; finance@1 and every past exercise preserved. Not wired yet.
4. Exact figures (to the cent) for first lessons; rounded observations for advanced missions. Implemented as the `precision` option.

## 10. Questions that were asked (kept for history)

1. Do the three archetypes fit the first Finance & Marketing Analytics programme, or should one be subscription-based (retention matters more)?
2. Are the teaching ranges for `incrementality` (30–90 %, mode 60 %) and `attributionBias` (0–60 %) acceptable, or should we find sourced ranges (published geo-lift and holdout studies)?
3. Should `finance@2` (simulator-based cases) replace finance@1 for new cases only? Old attempts keep their snapshots either way.
4. Rounding of observations (revenue to €10, spend to €100): realistic enough, or should exercises show exact figures?
