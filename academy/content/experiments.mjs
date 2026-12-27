// Chapter 7 — Marketing Experimentation (Summit phase 4, slice 2).
// Three blocks: designing, reading, and critiquing a test. Language rules
// (tested): a p-value is never presented as the probability that H0 is
// true; "not significant" is never "no effect"; significance is kept apart
// from business value; power is a property of the design, not of a result.

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, skill, question, options, explanation) => ({ id, skill, question, options, answer: 0, explanation });
const all = (keys, skill) => Object.fromEntries(keys.map((k) => [k, skill]));

export const EXPERIMENT_LESSONS = [
  // ---------- A. Designing an experiment ----------
  {
    id: "exp.design",
    chapter: "experimentation",
    title: "Designing an experiment",
    minutes: 15,
    summary: "Control and treatment, random assignment, and the unit you randomise.",
    prerequisites: ["stat.correlation", "stat.sampling"],
    explain: [
      "An experiment compares a control group (the current experience) with one or more treatment groups (the change), assigned at random. Randomisation makes the groups alike on average in everything except the treatment — including what you cannot measure — so a difference in results can be attributed to the treatment, within the limits of chance.",
      "The experimental unit is what you randomise: a user, an email recipient, a store, a region. Analyse in that same unit. Visitors, sessions, page views and users are different counts: one user can have many sessions; randomising sessions would show the same person both versions.",
      "Units should not influence each other. Contamination happens when treatment spills over to control: friends sharing a promo code, a marketplace where treated sellers take sales from control sellers, a TV campaign seen in a neighbouring “control” region. Then randomise bigger units (regions, markets) or measure the spillover.",
      "Observations within one unit are not independent (one user's ten sessions). Treating them as independent makes results look far more certain than they are.",
    ],
    formula: { name: "Design checklist", text: "Unit · assignment (random, fixed share) · primary metric · guardrails · minimum effect worth detecting · sample size · duration and stopping rule — all written before the start" },
    example: {
      context: "40,000 users made 92,000 sessions last month; you test a new checkout.",
      steps: ["Sessions per user: 92,000 ÷ 40,000 = 2.3", "Randomise users: a customer who returns must see the same checkout", "Analyse conversions per user, not per session"],
      answer: "Unit: user. Counting sessions would treat 2.3 visits of one person as independent observations.",
    },
    mistakes: [
      { title: "Comparing before and after", text: "Last month vs this month mixes the change with seasonality, campaigns and news. Use a concurrent control group." },
      { title: "Letting people choose their group", text: "Volunteers differ from others (self-selection): no longer an experiment." },
    ],
    checks: [
      q("why", "experiment.design.recall", "Why assign users to groups at random?", ["So that groups differ only by chance and by the treatment", "To make groups equal in size", "To speed up the test"], "Random assignment balances unknown factors on average."),
      q("unit", "experiment.design.recall", "The experimental unit is…", ["What you randomise (user, recipient, region)", "The metric", "The duration"], "Then analyse in that unit."),
      q("contam", "experiment.design.interpret", "Treated users get a referral code they can share with anyone. What risk does that create?", ["Contamination: control users may receive the treatment", "None", "Higher power"], "Spillover shrinks the measured difference."),
      q("sessions", "experiment.design.interpret", "Users were randomised but conversions are counted per session. What goes wrong?", ["Sessions of one user are not independent: uncertainty is understated", "Nothing", "The test becomes more conservative"], "Analyse in the randomised unit."),
    ],
    exercises: [
      ex("unit", 1, "Choose the unit", "exp.unit", { spu: "experiment.design.apply", choice: "experiment.design.interpret" }),
      ex("allocation", 2, "Allocate traffic", "exp.allocation", { treat: "experiment.design.apply", control: "experiment.design.apply", choice: "experiment.design.interpret" }),
    ],
    professional: "Write a one-page test plan before launching: unit, split, metrics, minimum effect, sample size, duration. Most disputes about results are settled by that page.",
  },
  {
    id: "exp.metrics",
    chapter: "experimentation",
    title: "Primary metrics, guardrails and lift",
    minutes: 13,
    summary: "One metric decides; others protect; lifts are reported in points and in percent.",
    prerequisites: ["exp.design"],
    explain: [
      "Choose one primary metric before the test: the one that decides (conversion rate, revenue per user). Several deciding metrics multiply the chances of a false win.",
      "Guardrail metrics protect what must not get worse: returns, unsubscribes, margin, page speed, complaints. Set their tolerated change in advance.",
      "Absolute lift = treatment rate − control rate, in percentage points. Relative lift = absolute ÷ control rate. +0.5 points on a 4% base is +12.5% relative. Report both, so nobody mistakes one for the other.",
    ],
    formula: { name: "Lift", text: "Absolute lift = p_T − p_C (points)     Relative lift = (p_T − p_C) ÷ p_C" },
    example: {
      context: "Control 400 / 10,000 = 4%; treatment 450 / 10,000 = 4.5%.",
      steps: ["Absolute: 4.5 − 4 = 0.5 points", "Relative: 0.5 ÷ 4 = 12.5%"],
      answer: "+0.5 points (+12.5%).",
    },
    mistakes: [
      { title: "Mixing points and percent", text: "“Conversion up 12.5%” and “up 0.5 points” describe the same result; “up 12.5 points” does not." },
      { title: "Choosing the metric after seeing results", text: "Picking whichever metric “won” is a multiple-comparison error in disguise." },
    ],
    checks: [
      q("primary", "experiment.metrics.recall", "How many primary metrics should decide a test?", ["One, chosen before the test", "All available metrics", "Whichever is significant"], "One decision metric avoids multiple-comparison wins."),
      q("rel", "experiment.metrics.recall", "Control 2%, treatment 2.5%. The relative lift is…", ["25%", "0.5%", "2.5%"], "0.5 ÷ 2."),
      q("guard", "experiment.metrics.interpret", "Conversions rise, but the guardrail “unsubscribe rate” doubles beyond its limit. Ship?", ["Not as is: investigate the trade-off first", "Yes: the primary metric won", "Ignore the guardrail"], "That is what guardrails are for."),
      q("base", "experiment.metrics.interpret", "A +50% relative lift on a 0.1% base rate means…", ["+0.05 points — perhaps small in volume", "A huge business impact for sure", "Nothing"], "Check the absolute lift and the volume."),
    ],
    exercises: [
      ex("lift", 1, "Absolute and relative lift", "exp.lift", { a: "experiment.metrics.apply", b: "experiment.metrics.apply", abs: "experiment.metrics.apply", rel: "experiment.metrics.apply" }),
      ex("guardrail", 2, "Guardrails", "exp.guardrail", { conv: "experiment.metrics.apply", ret: "experiment.metrics.apply", choice: "experiment.metrics.interpret" }),
    ],
    professional: "Always write lifts as “+0.5 points (+12.5%)”. It prevents the most common misreading in test reports.",
  },
  {
    id: "exp.hypotheses",
    chapter: "experimentation",
    title: "Hypotheses, minimum detectable effect and stopping rules",
    minutes: 15,
    summary: "What you test, the smallest effect worth finding, and when you will stop — decided in advance.",
    prerequisites: ["exp.metrics", "stat.confidence"],
    explain: [
      "The null hypothesis H0 says the treatment changes nothing (rates equal). The alternative H1 says it does (two-sided: up or down). The test asks how surprising the data would be if H0 were true.",
      "The minimum detectable effect (MDE) is the smallest true effect the design has a good chance (usually 80%) to detect. Approximation for two rates near p with n per group: MDE ≈ (1.96 + 0.84) × √(2p(1 − p) ÷ n). Choose the effect worth detecting from business value, then size the test — not the reverse.",
      "Stopping rule: fix the sample size or duration in advance (in full weeks) and analyse once at the end, unless you use a sequential method designed for repeated looks.",
    ],
    formula: { name: "Before the test", text: "H0: p_T = p_C     H1: p_T ≠ p_C\nMDE ≈ 2.8 × √(2p(1 − p) ÷ n)   (5% two-sided, 80% power)" },
    example: {
      context: "Baseline 5%, 10,000 users per group.",
      steps: ["√(2 × 0.05 × 0.95 ÷ 10,000) = 0.003082", "MDE ≈ 2.8 × 0.003082 = 0.863 points", "Relative: 0.863 ÷ 5 = 17.26%"],
      answer: "Effects smaller than about +17% relative will often be missed.",
    },
    mistakes: [
      { title: "No MDE", text: "Without it, a non-significant result cannot be interpreted: was there no effect, or could the test never see it?" },
      { title: "Ending on a good day", text: "Stopping when the graph looks good is choosing the result." },
    ],
    checks: [
      q("h0", "experiment.hypotheses.recall", "The null hypothesis in an A/B test usually states that…", ["The treatment changes nothing", "The treatment works", "The test is valid"], "The test measures surprise under H0."),
      q("mde", "experiment.hypotheses.recall", "The minimum detectable effect is…", ["The smallest true effect the design will likely detect", "The effect observed", "The smallest effect possible"], "A property of the design."),
      q("small", "experiment.hypotheses.interpret", "The MDE is +20% relative, but you expect at most +5%. What follows?", ["The test cannot answer the question: change the design (traffic, duration, bigger change)", "Run it anyway", "Lower α to 1%"], "Underpowered tests mostly produce noise."),
      q("stop", "experiment.hypotheses.interpret", "Why fix the duration before starting?", ["Stopping when results look good inflates false positives", "To save money", "Because tools require it"], "Pre-commitment protects the error rate."),
    ],
    exercises: [
      ex("mde", 1, "Minimum detectable effect", "exp.mde", { mde: "experiment.hypotheses.apply", rel: "experiment.hypotheses.apply", choice: "experiment.hypotheses.interpret" }),
      ex("duration", 2, "Duration and stopping rule", "exp.duration", { days: "experiment.hypotheses.apply", weeks: "experiment.hypotheses.apply", choice: "experiment.hypotheses.interpret" }),
    ],
    professional: "Agree the MDE with the person who will pay for the change: it is a business number before it is a statistical one.",
  },
  // ---------- B. Reading an experiment ----------
  {
    id: "exp.significance",
    chapter: "experimentation",
    title: "Significance, p-values and errors",
    minutes: 16,
    summary: "What a p-value is, what it is not, and the two ways a test can be wrong.",
    prerequisites: ["exp.hypotheses"],
    explain: [
      "The p-value is the probability, computed assuming H0 is true, of observing a difference at least as extreme as the one observed. Small p-values mean the data would be surprising if there were no effect.",
      "It is NOT the probability that H0 is true, nor the probability that the result is due to chance, nor the size of the effect. A p-value of 0.03 does not mean “97% sure the treatment works”.",
      "With a threshold α (often 5%), p < α is called statistically significant. Two errors are possible: a type I error (false positive: declaring an effect that does not exist; its rate is α when H0 is true) and a type II error (false negative: missing a real effect; its rate is 1 − power).",
      "A non-significant result does not prove that there is no effect. It says the data are compatible with no effect — and possibly with effects that matter. Look at the interval.",
    ],
    formula: { name: "Errors", text: "Type I (false positive): rate α when there is no effect\nType II (false negative): rate β = 1 − power when the effect is real" },
    example: {
      context: "20 A/A tests (no real difference) at α = 5%.",
      steps: ["Expected false positives: 20 × 0.05 = 1", "P(at least one): 1 − 0.95^20 = 64.15%"],
      answer: "Running 20 tests with nothing to find still gives a “winner” about two times in three.",
    },
    mistakes: [
      { title: "“p = 0.04, so 96% chance it works”", text: "The p-value is computed assuming no effect; it is not a probability about the hypothesis." },
      { title: "“Not significant, so no effect”", text: "Absence of evidence is not evidence of absence, especially in small tests." },
    ],
    checks: [
      q("def", "experiment.significance.recall", "A p-value is…", ["The probability of data at least this extreme if H0 were true", "The probability that H0 is true", "The probability that the treatment works"], "It is conditional on H0."),
      q("t1", "experiment.significance.recall", "A type I error is…", ["Declaring an effect that does not exist", "Missing a real effect", "A calculation mistake"], "A false positive."),
      q("ns", "experiment.significance.interpret", "p = 0.30 in a small test. The correct conclusion is…", ["The data do not show an effect; a meaningful effect may still exist", "There is no effect", "The treatment is worse"], "Not significant ≠ no effect."),
      q("border", "experiment.significance.interpret", "Test A has p = 0.049, test B p = 0.051. How different is the evidence?", ["Hardly at all: the threshold is a convention", "A is proven, B is not", "B is negative"], "Do not over-read the 5% line."),
    ],
    exercises: [
      ex("pvalues", 1, "Reading p-values", "exp.pvalues", { sig: "experiment.significance.apply", choice: "experiment.significance.interpret" }),
      ex("false-positives", 2, "False positives add up", "exp.false-positives", all(["expected", "atLeast"], "experiment.significance.apply")),
    ],
    professional: "In a report, give the effect, its interval and the p-value — in that order. The p-value alone answers the least useful question.",
  },
  {
    id: "exp.ztest",
    chapter: "experimentation",
    title: "Comparing two rates: the z-test and the Newcombe interval",
    minutes: 18,
    summary: "The standard test for conversion rates, and an interval for the difference that behaves well.",
    prerequisites: ["exp.significance", "stat.standard-error"],
    explain: [
      "Two-proportion z-test: under H0 both groups share one rate, estimated by pooling (p = all conversions ÷ all units). SE = √(p(1 − p)(1/n₁ + 1/n₂)); z = (p₂ − p₁) ÷ SE; two-sided p-value = 2 × (1 − Φ(|z|)). Significant at 5% when |z| > 1.96.",
      "Conditions: random assignment, independent units (analysed in the randomised unit), and enough conversions and non-conversions in each group (a common rule: at least 10 of each). If every unit in both groups converts, or none does, the pooled variance is zero: the test gives no evidence either way.",
      "The test answers “is it zero?”. The Newcombe interval answers “how big could it be?”: it combines each group's Wilson interval into a 95% interval for the difference, and stays reliable with small counts (Newcombe 1998). The simpler p₂ − p₁ ± 1.96 × √(p₁(1 − p₁)/n₁ + p₂(1 − p₂)/n₂) is fine for large samples with rates away from 0 and 1.",
    ],
    formula: { name: "Two proportions", text: "Pooled p = (k₁ + k₂) ÷ (n₁ + n₂)     SE = √(p(1 − p)(1/n₁ + 1/n₂))     z = (p₂ − p₁) ÷ SE\nNewcombe: low = d − √((p₂ − l₂)² + (u₁ − p₁)²), high = d + √((u₂ − p₂)² + (p₁ − l₁)²)" },
    example: {
      context: "Control 200 / 5,000 (4%), treatment 245 / 5,000 (4.9%).",
      steps: ["Pooled: 445 ÷ 10,000 = 4.45%", "SE = √(0.0445 × 0.9555 × 2 ÷ 5,000) = 0.41 points", "z = 0.9 ÷ 0.41 = 2.18 → p = 0.029", "Newcombe 95% interval for the difference: 0.09 to 1.71 points"],
      answer: "Significant at 5%; the lift is plausibly anywhere from about +0.1 to +1.7 points.",
    },
    mistakes: [
      { title: "Unpooled SE in the test, pooled in the interval", text: "The test uses the pooled SE (it assumes H0); intervals use each group's own uncertainty." },
      { title: "Ignoring the interval", text: "“Significant” with an interval from +0.1 to +1.7 points means the effect could be tiny." },
    ],
    demo: { type: "ab" },
    checks: [
      q("pool", "experiment.ztest.recall", "Why pool the two groups in the z-test's SE?", ["Because the test assumes H0: one common rate", "To get more data", "To make p smaller"], "The SE under H0 uses the common rate."),
      q("cond", "experiment.ztest.recall", "The z-test needs, in each group…", ["Enough conversions and non-conversions (e.g. ≥ 10 each)", "At least 30 users", "Equal sizes"], "Otherwise use Fisher."),
      q("zero", "experiment.ztest.interpret", "A 95% interval for the difference is −0.2 to +1.4 points. What does that say?", ["No difference is plausible, and so is a useful lift: the test is inconclusive", "There is no effect", "The lift is 0.6 points for sure"], "Read the whole interval."),
      q("bounds", "experiment.ztest.interpret", "The interval is +0.05 to +0.15 points and each point is worth €200k a year. Decision?", ["Value it at both ends: €10k to €30k a year; compare with the cost", "Ship: it is significant", "Reject: the effect is small"], "Translate bounds into money."),
    ],
    exercises: [
      ex("ztest", 1, "The two-proportion z-test", "exp.ztest", { pooled: "experiment.ztest.apply", se: "experiment.ztest.apply", z: "experiment.ztest.apply", choice: "experiment.ztest.interpret" }),
      ex("newcombe", 2, "An interval for the difference", "exp.newcombe", { low: "experiment.ztest.apply", high: "experiment.ztest.apply", choice: "experiment.ztest.interpret" }),
    ],
    professional: "Ask your testing tool which test and which interval it uses. Many show a “probability to beat control” that is neither a p-value nor a frequentist interval.",
  },
  {
    id: "exp.power",
    chapter: "experimentation",
    title: "Statistical power and sample size",
    minutes: 16,
    summary: "How likely the design is to detect a real effect — decided before the test, not after.",
    prerequisites: ["exp.ztest"],
    explain: [
      "Power is the probability that the test detects a true effect of a given size (rejects H0 when H1 holds). Common target: 80%. It depends on the effect, the base rate, α and the sample size.",
      "Sample size per group for two rates p₁ → p₂ (5% two-sided, 80% power): n = (1.96·√(2p̄(1 − p̄)) + 0.8416·√(p₁(1 − p₁) + p₂(1 − p₂)))² ÷ (p₂ − p₁)², with p̄ = (p₁ + p₂) ÷ 2. Halving the effect to detect multiplies n by about four.",
      "Power is a property of the design, computed before the test from the effect worth detecting. “Observed power” computed afterwards from the observed effect adds nothing: it is a re-expression of the p-value. To interpret a finished test, use the interval.",
      "Low power has two costs: real improvements are missed, and the significant results it does find tend to exaggerate the true effect.",
    ],
    formula: { name: "Sample size (two rates)", text: "n per group = (1.96·√(2p̄(1 − p̄)) + 0.8416·√(p₁q₁ + p₂q₂))² ÷ (p₂ − p₁)²,  q = 1 − p" },
    example: {
      context: "Baseline 10%, smallest worthwhile rate 12%.",
      steps: ["p̄ = 0.11", "1.96 × √(2 × 0.11 × 0.89) = 0.8673; 0.8416 × √(0.09 + 0.1056) = 0.3722", "(0.8673 + 0.3722)² ÷ 0.02² = 3,841 per group"],
      answer: "About 3,841 users per group (checked by simulating 20,000 tests: 80% detect the effect).",
    },
    mistakes: [
      { title: "Sizing from the hoped-for effect", text: "Size from the smallest effect that would be worth acting on." },
      { title: "Post-hoc power", text: "“The test had 25% observed power, so the null result is uninformative” just restates the p-value; the interval says how large the effect could be." },
    ],
    demo: { type: "power" },
    checks: [
      q("def", "experiment.power.recall", "Power is…", ["The probability of detecting a real effect of a given size", "The probability that the result is true", "1 − p-value"], "A property of the design."),
      q("half", "experiment.power.recall", "To detect half the effect with the same power, you need about…", ["Four times the sample", "Twice the sample", "Half the sample"], "n ∝ 1/effect²."),
      q("post", "experiment.power.interpret", "After a non-significant test, a colleague computes power from the observed effect. Useful?", ["No: it only restates the p-value; look at the interval", "Yes: it proves no effect", "Yes: it validates the test"], "Power belongs to the plan."),
      q("winner", "experiment.power.interpret", "An underpowered test finds a significant +30% lift. What should you suspect?", ["The true effect is probably smaller: low-power wins exaggerate", "The effect is exactly 30%", "Nothing"], "The winner's curse."),
    ],
    exercises: [
      ex("n", 1, "Sample size before a test", "exp.n", { n: "experiment.power.apply", choice: "experiment.power.interpret" }),
      ex("power-read", 2, "What power means for a programme", "exp.power-read", { hits: "experiment.power.apply", misses: "experiment.power.apply", choice: "experiment.power.interpret" }),
    ],
    professional: "If the traffic cannot reach the sample size, say so before the test — and test bigger changes, or fewer things.",
  },
  {
    id: "exp.fisher",
    chapter: "experimentation",
    title: "Small samples: Fisher's exact test",
    minutes: 14,
    summary: "When counts are small, compute the p-value exactly from the 2×2 table.",
    prerequisites: ["exp.ztest", "stat.binomial"],
    explain: [
      "With few conversions (some counts below 10), the z-test's normal approximation is unreliable. Fisher's exact test computes the p-value exactly.",
      "It keeps the table's totals fixed (units per group, total conversions) and asks: if the treatment made no difference, how likely is each possible split of the conversions between the groups? Those probabilities follow the hypergeometric distribution — choosing which of the N units hold the c conversions, not independent binomial draws.",
      "Two-sided convention (used by R and SciPy): the p-value is the sum of the probabilities of all splits no more likely than the one observed. Other conventions exist (doubling the one-sided p-value) and can give slightly different results: say which one you use.",
      "Exactness does not create power: with 15 users per group, only enormous effects can reach significance.",
    ],
    formula: { name: "Fisher's exact test", text: "P(x) = C(n_T, x) · C(n_C, c − x) ÷ C(N, c)   (x conversions in treatment, c in total)\nTwo-sided p = Σ P(x) over all x with P(x) ≤ P(observed)" },
    example: {
      context: "Control 3 / 10, treatment 9 / 11 (12 conversions among 21 units).",
      steps: ["List the splits x = 2 … 11 of the 12 conversions with their hypergeometric probabilities (control has only 10 units, so treatment holds at least 2)", "Sum those no more likely than the observed x = 9", "Two-sided p = 0.03; SciPy's fisher_exact gives the same"],
      answer: "p = 0.03: surprising under no difference — with a very wide range of plausible effects.",
    },
    mistakes: [
      { title: "Using the z-test with 3 conversions", text: "The approximation can be far off; use the exact test." },
      { title: "Comparing p-values from different conventions", text: "Two tools can give different two-sided p-values for the same table." },
    ],
    checks: [
      q("when", "experiment.fisher.recall", "When is Fisher's exact test preferred over the z-test?", ["When some counts are small (below about 10)", "Always", "With millions of users"], "Exactness matters with small counts."),
      q("dist", "experiment.fisher.recall", "Fisher's test is based on…", ["The hypergeometric distribution, with the table's margins fixed", "The normal distribution", "Two independent binomials"], "Conditional on margins."),
      q("power", "experiment.fisher.interpret", "An exact test with 12 users per group is not significant. Conclusion?", ["Almost uninformative: such a test can only detect huge effects", "No effect", "The treatment is worse"], "Exact ≠ powerful."),
      q("conv", "experiment.fisher.interpret", "Two tools give p = 0.041 and p = 0.050 for the same small table. Likely reason?", ["Different two-sided conventions", "A bug for sure", "Rounding of the counts"], "Name the convention."),
    ],
    exercises: [
      ex("fisher", 1, "An exact p-value from the table", "exp.fisher", all(["obs", "p"], "experiment.fisher.apply")),
      ex("which-test", 2, "Which test?", "exp.which-test", { min: "experiment.fisher.apply", choice: "experiment.fisher.interpret" }),
    ],
    professional: "For B2B pages and niche products, plan longer tests or bigger changes: exact tests are correct, but small samples stay small.",
  },
  {
    id: "exp.business",
    chapter: "experimentation",
    title: "Statistical significance vs business significance",
    minutes: 15,
    summary: "Is the effect real, and is it worth it? Two different questions.",
    prerequisites: ["exp.power", "bud.marginal"],
    explain: [
      "Statistical significance says an effect is probably not zero. Business significance asks whether it is large enough to pay for its costs (development, licences, maintenance, risk) and its side effects.",
      "With very large samples, tiny effects become significant; with small samples, valuable effects may not be. Neither verdict decides alone.",
      "Value the whole interval: multiply the low end, the estimate and the high end by the volume and the contribution per conversion, and compare with the costs. If the decision is the same across the interval, decide; if not, the result is inconclusive for the business — test longer, test a bigger change, or decide on other grounds and say so.",
    ],
    formula: { name: "Value of a lift", text: "Yearly gain = users per year × lift (as a share) × contribution per conversion\nNet = gain − cost; compute it at both ends of the interval" },
    example: {
      context: "Lift +0.3 points (interval +0.05 to +0.55), 200,000 users a month, €30 per conversion, €80,000 cost.",
      steps: ["Per point: 2,400,000 × 1% × €30 = €720,000", "Low €36,000 · estimate €216,000 · high €396,000", "Net at the estimate: €136,000; at the low end: −€44,000"],
      answer: "Positive at the estimate, negative at the low end: a reasonable bet, not a sure one.",
    },
    mistakes: [
      { title: "Shipping every significant result", text: "A significant +0.02 points may not repay its costs." },
      { title: "Killing every non-significant result", text: "A promising, uncertain effect may deserve a bigger test." },
    ],
    demo: { type: "value" },
    checks: [
      q("diff", "experiment.business.recall", "Statistical significance answers…", ["Whether the effect is probably not zero", "Whether the effect is worth its cost", "How big the effect is"], "Value is a separate question."),
      q("big", "experiment.business.recall", "With millions of users, a test is significant for a +0.01-point lift. This shows…", ["Large samples detect tiny effects; value must be checked", "The lift is large", "The test is wrong"], "Size ≠ significance."),
      q("range", "experiment.business.interpret", "The net gain is positive across the whole interval. Decision?", ["Deploy: the decision holds whatever the true effect in the plausible range", "Test again", "Abandon"], "Robust decision."),
      q("mixed", "experiment.business.interpret", "Net gain is +€200k at the estimate and −€50k at the low end. Professional answer?", ["Present it as a positive but uncertain bet; consider a longer test or a staged rollout", "Deploy without comment", "Abandon"], "State the risk."),
    ],
    exercises: [
      ex("value", 1, "Value the interval", "exp.value", all(["gLow", "gMid", "gHigh", "net"], "experiment.business.apply")),
      ex("small-win", 2, "Significant but not worth it", "exp.small-win", { rel: "experiment.business.apply", sig: "experiment.significance.interpret", gain: "experiment.business.apply", worth: "experiment.business.interpret" }),
    ],
    professional: "Put the money next to the statistics in every test report: “+0.3 points (+0.05 to +0.55), worth €36k to €396k a year against €80k of cost”.",
  },
  // ---------- C. When experiments go wrong ----------
  {
    id: "exp.peeking",
    chapter: "experimentation",
    title: "Peeking and multiple comparisons",
    minutes: 14,
    summary: "Looking too often, or at too many things, manufactures winners.",
    prerequisites: ["exp.significance"],
    explain: [
      "Premature stopping: checking a test every day and stopping at the first p < 0.05 gives noise many chances to cross the line. With 10 to 20 looks, the false-positive rate of an A/A test climbs from 5% to several times that.",
      "Multiple comparisons: testing 10 variants or 10 metrics at 5% each gives about a 40% chance of at least one false winner. Bonferroni's correction (α ÷ number of comparisons) controls it simply, at the cost of power; better, choose one primary metric in advance.",
      "Remedies: fix the sample size and analyse once; or use a sequential method built for repeated looks (alpha-spending, always-valid p-values) — not the ordinary p-value read repeatedly.",
    ],
    formula: { name: "Many comparisons", text: "P(at least one false positive) = 1 − (1 − α)^k     Bonferroni: α ÷ k per comparison" },
    example: {
      context: "10 variants vs control, no real difference.",
      steps: ["1 − 0.95^10 = 40.13%", "Bonferroni threshold: 5% ÷ 10 = 0.5%"],
      answer: "A 40% chance of a false winner without correction.",
    },
    mistakes: [
      { title: "“We stopped as soon as it was significant”", text: "That is the problem, not a proof of a strong effect." },
      { title: "Segment fishing", text: "Looking for the segment where the test “won” (mobile, Tuesday, Paris) is a multiple comparison." },
    ],
    demo: { type: "peeking" },
    checks: [
      q("peek", "experiment.pitfalls.recall", "Stopping a test at the first significant daily check…", ["Inflates the false-positive rate", "Is efficient and valid", "Reduces false positives"], "Each look is a new chance."),
      q("bonf", "experiment.pitfalls.recall", "Bonferroni with 5 comparisons at 5% overall uses, per comparison…", ["1%", "5%", "25%"], "α ÷ k."),
      q("segment", "experiment.pitfalls.interpret", "The test failed overall but “won” for Android users in one region. What next?", ["Treat it as a hypothesis for a new, dedicated test", "Ship to that segment", "Report the overall test as a success"], "Post-hoc segments need confirmation."),
      q("dash", "experiment.pitfalls.interpret", "Can you watch the dashboard during a test?", ["Yes, for bugs and guardrails — but decide at the planned end", "No, never", "Yes, and stop when it looks good"], "Watching is fine; acting early is not."),
    ],
    exercises: [
      ex("multiple", 1, "Many comparisons", "exp.multiple", all(["fwer", "bonf"], "experiment.pitfalls.apply")),
      ex("peek", 2, "The cost of peeking", "exp.peek", { ratio: "experiment.pitfalls.apply", choice: "experiment.pitfalls.interpret" }),
    ],
    professional: "Keep a log of every test and every metric looked at. It is the only defence against wins manufactured by looking.",
  },
  {
    id: "exp.srm",
    chapter: "experimentation",
    title: "Sample ratio mismatch and other biases",
    minutes: 15,
    summary: "Check the split, the measurement and the calendar before trusting a result.",
    prerequisites: ["exp.peeking"],
    explain: [
      "Sample ratio mismatch (SRM): if a 50/50 test ends with 50.6% / 49.4% of a large sample, a χ² test shows the split is very unlikely by chance. Something removed or added units unevenly (a redirect, bots, a tracking bug, an email filter). The comparison may be biased: find the cause and rerun.",
      "Measurement bias: the treatment changes how outcomes are recorded (a new page fires the conversion tag twice). Selection bias: only some units are analysed (users who reached step 3), and the treatment changes who reaches it.",
      "Novelty and change aversion: returning users react to anything new, then settle. Seasonality: Mondays differ from Saturdays, sales periods from normal weeks. Run full weeks, long enough for the effect to settle, and avoid unusual periods — or test across them.",
    ],
    formula: { name: "SRM check (two groups)", text: "χ² = Σ (observed − expected)² ÷ expected, 1 degree of freedom\nχ² > 3.84 → p < 0.05; χ² > 10.83 → p < 0.001" },
    example: {
      context: "Planned 50/50; observed 50,600 vs 49,400.",
      steps: ["Expected: 50,000 each", "χ² = 600² ÷ 50,000 × 2 = 14.4", "14.4 > 10.83: p < 0.001"],
      answer: "SRM: investigate before reading the conversion results.",
    },
    mistakes: [
      { title: "Reading results before checking the split", text: "An SRM can create or hide any effect." },
      { title: "Testing during Black Friday only", text: "Behaviour in sales periods may not generalise." },
    ],
    checks: [
      q("srm", "experiment.pitfalls.recall", "A sample ratio mismatch means…", ["The observed split differs from the planned one more than chance allows", "The groups have different conversion rates", "The test is too small"], "A data-quality alarm."),
      q("novel", "experiment.pitfalls.recall", "A novelty effect is…", ["A temporary reaction to something new that fades", "A permanent improvement", "A seasonal pattern"], "It fades with habit."),
      q("action", "experiment.pitfalls.interpret", "SRM detected, treatment “wins” by 8%. What do you do?", ["Find the cause of the mismatch and rerun; do not trust the 8%", "Ship", "Reweight and ship"], "Biased groups invalidate the comparison."),
      q("funnel", "experiment.pitfalls.interpret", "You compare step-3 conversion, but the treatment changed who reaches step 3. Problem?", ["Selection bias: compare outcomes for all randomised users", "None", "Lower power only"], "Analyse everyone randomised."),
    ],
    exercises: [
      ex("srm", 1, "Check the split", "exp.srm", { chi2: "experiment.pitfalls.apply", choice: "experiment.pitfalls.interpret" }),
      ex("novelty", 2, "A fading lift", "exp.novelty", { w1: "experiment.pitfalls.apply", late: "experiment.pitfalls.apply", choice: "experiment.pitfalls.interpret" }),
    ],
    professional: "Automate the SRM check on every test: it catches broken tests that no p-value would reveal.",
  },
  {
    id: "exp.holdout",
    chapter: "experimentation",
    title: "Holdouts and incrementality",
    minutes: 15,
    summary: "What would have happened without the campaign? A random holdout answers it.",
    prerequisites: ["exp.srm", "acq.incrementality"],
    explain: [
      "A holdout experiment withholds a campaign (ads, emails, a loyalty offer) from a random group. Comparing exposed and holdout groups measures the incremental effect: what the campaign caused, not what happened after it.",
      "Incremental purchases = exposed purchases − exposed customers × holdout purchase rate. Incremental revenue ÷ spend = incremental ROAS (iROAS), the figure budgets should use.",
      "Attributed results (platform reports) count purchases that followed an ad, including those that would have happened anyway. Retargeting and brand search often look excellent attributed and modest incrementally.",
      "Holdouts have costs (sales lost in the holdout) and need sizes large enough to detect the effect; geographic holdouts are used when users cannot be withheld individually.",
    ],
    formula: { name: "Incrementality", text: "Incremental = exposed purchases − exposed × holdout rate     iROAS = incremental revenue ÷ spend" },
    example: {
      context: "100,000 exposed (3,300 purchases), 20,000 held out (600 purchases); AOV €60; spend €20,000.",
      steps: ["Holdout rate: 600 ÷ 20,000 = 3%", "Without ads: 100,000 × 3% = 3,000", "Incremental: 3,300 − 3,000 = 300 → €18,000", "iROAS: €18,000 ÷ €20,000 = 0.9"],
      answer: "The campaign returns €0.90 per euro: it loses money, whatever the attributed ROAS says.",
    },
    mistakes: [
      { title: "Trusting attributed ROAS", text: "It counts buyers who would have bought anyway." },
      { title: "Holdouts too small", text: "A 1% holdout can rarely measure anything: size it like any test." },
    ],
    checks: [
      q("what", "experiment.holdout.recall", "A holdout group…", ["Is randomly withheld from the campaign to measure what it causes", "Receives double exposure", "Is the best customers"], "The counterfactual."),
      q("iroas", "experiment.holdout.recall", "Incremental ROAS divides…", ["Incremental revenue by spend", "Attributed revenue by spend", "Spend by revenue"], "Only what the campaign caused."),
      q("retarget", "experiment.holdout.interpret", "Retargeting shows ROAS 8 attributed and 1.2 incremental. What should budgets use?", ["1.2: what the spend actually adds", "8", "The average"], "Budget on incrementality."),
      q("corr", "experiment.holdout.interpret", "Customers who received the loyalty email spent more. Without a holdout, can you credit the email?", ["No: recipients may differ from others; a random holdout is needed", "Yes", "Only if the difference is large"], "Correlation is not causation."),
    ],
    exercises: [
      ex("holdout", 1, "Measure with a holdout", "exp.holdout", all(["inc", "rev", "iroas"], "experiment.holdout.apply")),
      ex("incrementality", 2, "Attributed vs incremental", "exp.incrementality", { share: "experiment.holdout.apply", roas: "experiment.holdout.apply", iroas: "experiment.holdout.apply" }),
    ],
    professional: "Run a holdout on your biggest always-on campaigns once a year. It is the cheapest way to stop paying for sales you would have had anyway.",
  },
];
