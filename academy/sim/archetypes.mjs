// Business archetypes: ranges for the hidden parameters of a fictional
// online shop. Each range says where it comes from:
//   basis "sourced"     — anchored on a public benchmark listed in DESIGN.md
//                         (ids in `sources`), converted to euros and widened.
//   basis "pedagogical" — a teaching assumption, chosen to make cases
//                         readable. To be replaced by sourced data or
//                         explicitly validated by ChatGPT and Théo.
// Status of every range: DRAFT, not validated. Do not use for real advice.

export const ARCHETYPES_VERSION = 1;

const shared = {
  // Share of visits that buy: public e-commerce averages sit around 1–3 %.
  organicConversion: { min: 0.008, mode: 0.018, max: 0.035, basis: "sourced", sources: ["S3", "S4"] },
  // Paid shopping traffic is assumed to convert a little above the site average.
  paidConversionRatio: { min: 0.8, mode: 1.2, max: 1.8, basis: "pedagogical" },
  // Share of ad-driven orders that would NOT have happened without ads.
  incrementality: { min: 0.3, mode: 0.6, max: 0.9, basis: "pedagogical" },
  // Platform reports credit more orders than ads really caused paid clicks
  // for (view-through, cross-device): reported = paid orders × (1 + bias).
  attributionBias: { min: 0, mode: 0.25, max: 0.6, basis: "pedagogical" },
  // CPC rises as the budget grows past the saturation budget.
  cpcElasticity: { min: 0.15, mode: 0.35, max: 0.6, basis: "pedagogical" },
  organicVisits: { min: 15000, mode: 40000, max: 120000, basis: "pedagogical" },
  adBudget: { min: 4000, mode: 12000, max: 30000, basis: "pedagogical" },
  // Variable costs per euro of revenue beyond product cost (COGS, which
  // already includes product packaging): shipping and its packaging, payment
  // fees. Gross margin minus this = contribution margin.
  // Returns are not modelled yet.
  variableCostShare: { min: 0.06, mode: 0.1, max: 0.16, basis: "pedagogical" },
  saturationBudget: { min: 8000, mode: 20000, max: 50000, basis: "pedagogical" },
};

export const ARCHETYPES = {
  apparel: {
    label: "Online clothing shop",
    ...shared,
    grossMargin: { min: 0.45, mode: 0.57, max: 0.68, basis: "sourced", sources: ["S1", "S5"] },
    averageOrderValue: { min: 45, mode: 85, max: 150, basis: "pedagogical" },
    baseCpc: { min: 0.25, mode: 0.55, max: 1.1, basis: "pedagogical" },
    newCustomerShare: { min: 0.45, mode: 0.6, max: 0.8, basis: "pedagogical" },
    repeatRate12m: { min: 0.15, mode: 0.28, max: 0.45, basis: "pedagogical" },
  },
  beauty: {
    label: "Online beauty shop",
    ...shared,
    grossMargin: { min: 0.55, mode: 0.68, max: 0.8, basis: "sourced", sources: ["S5"] },
    averageOrderValue: { min: 30, mode: 55, max: 95, basis: "sourced", sources: ["S5"] },
    baseCpc: { min: 0.25, mode: 0.6, max: 1.2, basis: "pedagogical" },
    organicConversion: { min: 0.012, mode: 0.026, max: 0.045, basis: "pedagogical" },
    newCustomerShare: { min: 0.35, mode: 0.5, max: 0.7, basis: "pedagogical" },
    repeatRate12m: { min: 0.25, mode: 0.4, max: 0.6, basis: "pedagogical" },
  },
  homeGoods: {
    label: "Online home goods shop",
    ...shared,
    // Sources disagree for home goods (see DESIGN.md): kept pedagogical.
    grossMargin: { min: 0.35, mode: 0.47, max: 0.6, basis: "pedagogical" },
    averageOrderValue: { min: 60, mode: 120, max: 260, basis: "pedagogical" },
    baseCpc: { min: 0.35, mode: 0.8, max: 1.6, basis: "pedagogical" },
    newCustomerShare: { min: 0.55, mode: 0.7, max: 0.85, basis: "pedagogical" },
    repeatRate12m: { min: 0.08, mode: 0.18, max: 0.3, basis: "pedagogical" },
  },
};
