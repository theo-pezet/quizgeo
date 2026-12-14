# Economic simulator — design v0 (Bedrock lot 6)

Status: **draft for review by ChatGPT and Théo.** The skeleton in this folder is tested but **not connected to any exercise**. Nothing here changes what learners see today.

## 1. Why

The finance@1 generator draws its five figures independently. In the audit, 10,000 cases gave ROAS from 0.5 to 30 and 12 % negative gross margins: learners could build wrong intuitions. The simulator derives every figure from one coherent shop, so the numbers agree with each other and "what if" questions become possible.

## 2. Architecture: hidden world, visible observations

```
createWorld(archetype, seed)  →  hidden parameters (the truth about the shop)
simulateMonth(world, budget)  →  truth (what ads really caused) + reported (what the shop and the ad platform show)
observe(month, view)          →  only what the learner may see, rounded like real reports
```

- One month, one paid channel, three archetypes (`apparel`, `beauty`, `homeGoods`). Nothing else until an exercise needs it.
- Causal chain: budget → CPC, which rises with budget (`cpc = baseCpc × (1 + budget / saturationBudget)^elasticity`, so returns diminish) → paid clicks → paid orders → share really caused by ads (`incrementality`). Organic visits → organic orders. Orders × AOV → revenue → COGS through the gross margin. The ad platform reports `paid orders × (1 + attributionBias)`.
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
| **Attributed vs incremental** | `reported.attributed*` vs `truth.incremental*` | Attributed = what the ad platform credits. Incremental = what ads really caused. Only a holdout view shows the second. |

## 4. Sources (checked 14 Dec 2026, through public summaries — primary documents still to be read)

| Id | Figure used | Where found | Reliability |
|---|---|---|---|
| S1 | Average gross margin of listed apparel companies: 56.88 % (NYU Stern data) | Shopify, *Retail benchmarks* — https://www.shopify.com/blog/retail-benchmarks | Good (academic data via a summary); listed companies, not small shops |
| S2 | Dynamic Yield average order value: about $172–182 globally, from $48 (consumer goods) to $569 (luxury) | https://www.rivo.io/blog/average-order-value-industry, Shopify summary above | Medium (secondary summaries). Not used for any range yet |
| S3 | Average Shopify store conversion 1.3 %, top 20 % at 2.8 % or more (Littledata) | https://www.shopify.com/ae/blog/ecommerce-benchmarks | Medium |
| S4 | Conversion 1.4 % (Littledata median), 1.97 % (IRP Commerce, UK/IE, Sept 2026), 2.72 % (Dynamic Yield, global) | https://www.clickpost.ai/en-us/blog/ecommerce-conversion-rate-statistics | Medium (secondary) |
| S5 | Median gross margins of Shopify stores: apparel 62 %, beauty 69 %; beauty AOV $63 | https://useamp.com/benchmarks/apparel, https://useamp.com/benchmarks/beauty, https://useamp.com/benchmarks/electronics | Medium (one app's customer base) |
| S6 | Google Ads search, all industries (US): average CPC $5.26 (2025), $5.42 (2026) | https://www.wordstream.com/online-advertising-benchmarks | Good, but **not used**: mostly lead generation, not e-commerce shopping ads |
| S7 | Apparel median ROAS 3.88 on Google Ads, 2.26 on Meta | Shopify, *Retail benchmarks* (above) | Medium. Used only to check the simulated median ROAS (3–4) |

Known disagreements: home goods margins range from about 40–55 % (opensend.com) to a 64 % median for homewares (useamp.com), so that range stays pedagogical. Public margins mix listed retailers and small online shops; ours describe small online shops.

## 5. What the skeleton produces today (10,000 shops per archetype)

| Archetype | Attributed ROAS p1 / median / p99 | Paid-media CAC median | Gross profit less ads < 0 | Ads not paying back on the first order (incremental) |
|---|---|---|---|---|
| apparel | 1.16 / 3.92 / 12.4 | €38 | 0.1 % | 49 % |
| beauty | 1.00 / 3.21 / 10.1 | €36 | 0.1 % | 51 % |
| homeGoods | 1.17 / 4.20 / 14.2 | €48 | 0.1 % | 57 % |

Compare finance@1: ROAS 0.5–30, 12 % negative gross margin, no link between figures.

The last column is intended: in about one case out of two, a reassuring reported ROAS hides ads that do not pay back on the first order once incrementality is counted. That is the core lesson of the Deep work case. It depends on two teaching assumptions (`incrementality`, `attributionBias`) and must be reviewed.

## 6. Deficit scenarios

Losses must happen on purpose, not by accident. Proposal for v1: a scenario layer that sets parameters explicitly (`createWorld(archetype, seed, overrides)` already accepts overrides), e.g. "ad trap": low margin + large budget, labelled as such in the exercise metadata. Random worlds stay economically sound (tested: gross margin always positive).

## 7. Tests (`world.test.mjs`)

Every range has a basis and sources when sourced; draws stay in range; worlds are deterministic and versioned; on 30,000 worlds: revenue = orders × AOV, 0 < COGS < revenue, incremental ≤ paid ≤ attributed ≤ all orders, attributed revenue ≤ revenue; CPC rises with budget and clicks grow sublinearly; median ROAS between 2 and 6, p1 > 0.5, p99 < 20; the "hidden loss" share stays between 20 % and 70 %; no lag-1 pattern; the finance view has the finance@1 shape.

## 8. Out of scope for v0 (on purpose)

Several months and seasonality, several channels, returns, shipping and payment fees, repeat purchases over time (only a `repeatRate12m` parameter exists, unused), competition, VAT. Each should come with the exercise that needs it.

## 9. Questions for review

1. Do the three archetypes fit the first Finance & Marketing Analytics programme, or should one be subscription-based (retention matters more)?
2. Are the teaching ranges for `incrementality` (30–90 %, mode 60 %) and `attributionBias` (0–60 %) acceptable, or should we find sourced ranges (published geo-lift and holdout studies)?
3. Should `finance@2` (simulator-based cases) replace finance@1 for new cases only? Old attempts keep their snapshots either way.
4. Rounding of observations (revenue to €10, spend to €100): realistic enough, or should exercises show exact figures?
