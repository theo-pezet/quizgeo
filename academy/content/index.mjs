// Content entry point: chapters, lessons, and every generator an attempt
// may reference (finance cases are registered in progress.mjs).
import { RIGHT_V3, WRONG_V3 } from "./banks-v3.mjs";
import { RIGHT_V4, WHY_V4 } from "./banks-v4.mjs";
import { CHAPTERS } from "./program.mjs";
import { MATH_LESSONS } from "./math.mjs";
import { BUSINESS_LESSONS } from "./business.mjs";
import { PROMOTION_LESSONS } from "./promotion-lessons.mjs";
import { PRICING_LESSONS, SOCIAL_LESSONS } from "./offer-lessons.mjs";
import { BALANCE_LESSONS, FLOW_LESSONS, LOCAL_LESSONS } from "./running-lessons.mjs";
import { INBOX_LESSONS, INCIDENT_LESSONS } from "./arrival-lessons.mjs";
import { FINANCE_WORDS_LESSONS } from "./finance-words-lessons.mjs";
import { INVEST_LESSONS } from "./invest-lessons.mjs";
import { STOCK_LESSONS } from "./stock-lessons.mjs";
import { CREATOR_LESSONS } from "./creator-lessons.mjs";
import { LEAD_LESSONS } from "./lead-lessons.mjs";
import { CURRENCY_LESSONS } from "./currency-lessons.mjs";
import { COPY_LESSONS } from "./copy-lessons.mjs";
import { RESALE_LESSONS } from "./resale-lessons.mjs";
import { REACH_LESSONS } from "./reach-lessons.mjs";
import { POSITION_LESSONS } from "./position-lessons.mjs";
import { GOAL_LESSONS } from "./goal-lessons.mjs";
import { BENCHMARK_LESSONS } from "./benchmark-lessons.mjs";
import { HIRING_LESSONS } from "./hiring-lessons.mjs";
import { BIDDING_LESSONS, LAUNCH_LESSONS, TRIAL_LESSONS } from "./growth-lessons.mjs";
import { RETURN_LESSONS, HELP_LESSONS, TOOL_LESSONS } from "./after-sale-lessons.mjs";
import { IMAGE_LESSONS } from "./image-lessons.mjs";
import { AGENCY_LESSONS } from "./agency-lessons.mjs";
import { CART_LESSONS } from "./cart-lessons.mjs";
import { REFERRAL_LESSONS } from "./referral-lessons.mjs";
import { CLICK_LESSONS, EMAIL_LESSONS } from "./channel-lessons.mjs";
import { TABLE_LESSONS } from "./tables.mjs";
import { TEXT_LESSONS } from "./text-lessons.mjs";
import { ACQUISITION_LESSONS } from "./acquisition.mjs";
import { CUSTOMER_LESSONS } from "./customer.mjs";
import { BUDGET_LESSONS } from "./budget.mjs";
import { MISSIONS, STEPS as MISSION_STEPS } from "./mission-qbr.mjs";
import { MISSIONS as DELIVERY_MISSIONS, STEPS as DELIVERY_STEPS } from "./mission-delivery.mjs";
import { MISSIONS as SEO_MISSIONS, STEPS as SEO_STEPS } from "./mission-seo.mjs";
import { MISSIONS as DRAFTS_MISSIONS, STEPS as DRAFTS_STEPS } from "./mission-drafts.mjs";
import { MISSIONS as MARKET_MISSIONS, STEPS as MARKET_STEPS } from "./mission-market.mjs";
import { MISSIONS as RECORD_MISSIONS, STEPS as RECORD_STEPS } from "./mission-record.mjs";
import { MISSIONS as WINTER_MISSIONS, STEPS as WINTER_STEPS } from "./mission-winter.mjs";
import { MISSIONS as RECALL_MISSIONS, STEPS as RECALL_STEPS } from "./mission-recall.mjs";
import { MISSIONS as QUIET_MISSIONS, STEPS as QUIET_STEPS } from "./mission-quiet.mjs";
import { MISSIONS as MONDAY_MISSIONS, STEPS as MONDAY_STEPS } from "./mission-monday.mjs";
import { MISSIONS as OPENDAY_MISSIONS, STEPS as OPENDAY_STEPS } from "./mission-openday.mjs";
import { MISSIONS as ANSWERS_MISSIONS, STEPS as ANSWERS_STEPS } from "./mission-answers.mjs";
import { MISSIONS as ADVERT_MISSIONS, STEPS as ADVERT_STEPS } from "./mission-advert.mjs";
import { MISSIONS as PRICE_MISSIONS, STEPS as PRICE_STEPS } from "./mission-price.mjs";
import { MISSIONS as BASKET_MISSIONS, STEPS as BASKET_STEPS } from "./mission-basket.mjs";
import { MISSIONS as CLAIMS_MISSIONS, STEPS as CLAIMS_STEPS } from "./mission-claims.mjs";
import { MISSIONS as PROOF_MISSIONS, STEPS as PROOF_STEPS } from "./mission-proof.mjs";
import { MARKET_LESSONS } from "./market-lessons.mjs";
import { INTERVIEW_LESSONS } from "./interview-lessons.mjs";
import { SURVEY_LESSONS } from "./survey-lessons.mjs";
import { ALARM_LESSONS } from "./alarm-lessons.mjs";
import { STATS_LESSONS } from "./stats.mjs";
import { EXPERIMENT_LESSONS } from "./experiments.mjs";
import { MISSIONS as EXP_MISSIONS, STEPS as EXP_STEPS } from "./mission-exp.mjs";
import { MISSIONS as QUARTER_MISSIONS, STEPS as QUARTER_STEPS } from "./mission-quarter.mjs";
import { ANALYTICS_LESSONS, EXECUTIVE_LESSONS } from "./analytics.mjs";
import { EXERCISES } from "../exercises/registry.mjs";
import { OPTIONS_V2 } from "../exercises/options-v2.mjs";
import { REVISED } from "../exercises/revised.mjs";
import { SHOWN_STEPS } from "../exercises/shown.mjs";
import { BANKS } from "./banks.mjs";
import { rng } from "../exercises/kit.mjs";

export { CHAPTERS };
// Lessons name version 1 of an exercise; the latest version is the one served.
const latest = (id) => (SHOWN_STEPS[id] ? SHOWN_STEPS[id].from + 1 : REVISED[id] ? REVISED[id].from + 1 : OPTIONS_V2[id] ? 2 : null);
const served = (e) => (latest(e.generator.id) ? { ...e, generator: { ...e.generator, version: latest(e.generator.id) } } : e);
export const LESSONS = [...MATH_LESSONS, ...OPENDAY_MISSIONS, ...BUSINESS_LESSONS, ...PROMOTION_LESSONS, ...PRICING_LESSONS, ...CURRENCY_LESSONS, ...TABLE_LESSONS, ...TEXT_LESSONS, ...ACQUISITION_LESSONS, ...CLICK_LESSONS, ...CREATOR_LESSONS, ...LEAD_LESSONS, ...COPY_LESSONS, ...REACH_LESSONS, ...RESALE_LESSONS, ...BIDDING_LESSONS, ...IMAGE_LESSONS, ...SOCIAL_LESSONS, ...LOCAL_LESSONS, ...ADVERT_MISSIONS, ...SEO_MISSIONS, ...PROOF_MISSIONS, ...MARKET_MISSIONS, ...CUSTOMER_LESSONS, ...EMAIL_LESSONS, ...CART_LESSONS, ...REFERRAL_LESSONS, ...TRIAL_LESSONS, ...RETURN_LESSONS, ...HELP_LESSONS, ...INBOX_LESSONS, ...QUIET_MISSIONS, ...RECORD_MISSIONS, ...BUDGET_LESSONS, ...STOCK_LESSONS, ...INVEST_LESSONS, ...FINANCE_WORDS_LESSONS, ...BALANCE_LESSONS, ...MISSIONS, ...WINTER_MISSIONS, ...STATS_LESSONS, ...SURVEY_LESSONS, ...ALARM_LESSONS, ...INTERVIEW_LESSONS, ...BASKET_MISSIONS, ...PRICE_MISSIONS, ...ANSWERS_MISSIONS, ...EXPERIMENT_LESSONS, ...EXP_MISSIONS, ...MONDAY_MISSIONS, ...DELIVERY_MISSIONS, ...DRAFTS_MISSIONS, ...ANALYTICS_LESSONS, ...TOOL_LESSONS, ...CLAIMS_MISSIONS, ...EXECUTIVE_LESSONS, ...MARKET_LESSONS, ...POSITION_LESSONS, ...GOAL_LESSONS, ...AGENCY_LESSONS, ...BENCHMARK_LESSONS, ...HIRING_LESSONS, ...LAUNCH_LESSONS, ...FLOW_LESSONS, ...INCIDENT_LESSONS, ...QUARTER_MISSIONS, ...RECALL_MISSIONS].map((l) =>
  l.kind ? l : { ...l, checks: [...(l.checks ?? []), ...(BANKS[l.id] ?? [])], ...(l.exercises ? { exercises: l.exercises.map(served) } : {}) },
);
export const lessonById = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

// Quick checks (no calculation) become one-question choice exercises, so
// they share the attempt, help and evidence machinery.
//
// check.<lesson>.<id>@1 — one fixed question, options in written order.
//   Published in Summit phase 1; kept unchanged for attempts and open
//   items that use it. No longer offered for new items.
// bank.<lesson>@1 — the lesson's question bank: the seed picks a question
//   (rotating through the bank) and shuffles its options. The case id is the
//   question, so meeting the same question again counts as a retry, and a
//   different question counts as a different case.
const CHECKS = {};
for (const l of LESSONS)
  for (const c of l.checks ?? [])
    CHECKS[`check.${l.id}.${c.id}@1`] = () => ({
      id: `check.${l.id}.${c.id}@1`,
      context: "",
      data: [],
      question: c.question,
      fields: [{ key: "choice", type: "choice", label: "Your answer", options: c.options, expected: c.answer }],
      hints: [],
      steps: [c.explanation],
      takeaway: "",
    });

// bank.<lesson>@2 (Summit phase 3) draws from every question; @1 keeps
// the questions it was published with.
export const BANK_VERSION = 2;
// Version 3 (banks-v3.mjs) rewrites wrong answers, and version 4 (banks-v4.mjs)
// explanations, for the lessons listed there.
const bankVersions = (lessonId) => [1, 2, ...(WRONG_V3[lessonId] ? [3] : []), ...(WHY_V4[lessonId] ? [4] : [])];
export const bankVersionOf = (lessonId) => bankVersions(lessonId).at(-1);
for (const l of LESSONS) {
  if (!l.checks?.length) continue;
  for (const version of bankVersions(l.id)) {
  const published = l.checks.filter((c) => (c.since ?? 1) <= version);
  const pool = published.map((c) => {
    const wrong = version >= 3 && WRONG_V3[l.id]?.[c.id];
    const v3 = wrong ? { ...c, options: [RIGHT_V3[l.id]?.[c.id] ?? c.options[c.answer], ...wrong], answer: 0 } : c;
    if (version < 4) return v3;
    const right = RIGHT_V4[l.id]?.[c.id];
    return { ...v3, ...(right ? { options: v3.options.map((o, i) => (i === v3.answer ? right : o)) } : {}), explanation: WHY_V4[l.id][c.id] ?? c.explanation };
  });
  if (!pool.length) continue;
  CHECKS[`bank.${l.id}@${version}`] = (seed) => {
    const c = pool[(seed - 1 + pool.length * 1000) % pool.length];
    const order = rng(`bank.${l.id}.${c.id}`, seed).shuffle(c.options, c.answer);
    return {
      id: `bank.${l.id}.${c.id}`,
      context: "",
      data: [],
      question: c.question,
      fields: [{ key: "choice", type: "choice", label: "Your answer", options: order.options, expected: order.expected }],
      skillOf: { choice: c.skill },
      hints: [],
      steps: [c.explanation],
      takeaway: "",
    };
  };
  }
}

// Mission steps: one fixed professional case each (not in EXERCISES, whose
// generators must vary with the seed).
export const GENERATORS = { ...EXERCISES, ...CHECKS, ...MISSION_STEPS, ...WINTER_STEPS, ...MARKET_STEPS, ...RECALL_STEPS, ...RECORD_STEPS, ...EXP_STEPS, ...DELIVERY_STEPS, ...SEO_STEPS, ...PROOF_STEPS, ...OPENDAY_STEPS, ...BASKET_STEPS, ...PRICE_STEPS, ...ADVERT_STEPS, ...ANSWERS_STEPS, ...CLAIMS_STEPS, ...DRAFTS_STEPS, ...QUIET_STEPS, ...MONDAY_STEPS, ...QUARTER_STEPS };

export function exerciseFor(ref) {
  const make = GENERATORS[`${ref.id}@${ref.version}`];
  if (!make) throw Error(`Unknown exercise ${ref.id}@${ref.version}`);
  return make(ref.seed);
}

// What a lesson item evaluates: field key -> skill id.
export function itemOf(lessonId, itemId) {
  const lesson = lessonById[lessonId];
  if (!lesson) return null;
  if (itemId === "check" && lesson.checks?.length)
    return { kind: "check", ref: { id: `bank.${lessonId}`, version: bankVersionOf(lessonId) }, skillOf: null, title: "Quick check" };
  const check = lesson.checks?.find((c) => "check-" + c.id === itemId);
  if (check)
    return { kind: "check", ref: { id: `check.${lessonId}.${check.id}`, version: 1 }, skillOf: { choice: check.skill }, title: "Quick check" };
  const e = lesson.exercises?.find((x) => x.id === itemId);
  return e ? { kind: "exercise", ref: e.generator, skillOf: e.skillOf, title: e.title, level: e.level } : null;
}

export const lessonSkills = (lesson) =>
  lesson.skills ?? [
    ...new Set([
      ...(lesson.checks ?? []).map((c) => c.skill),
      ...(lesson.exercises ?? []).flatMap((e) => Object.values(e.skillOf)),
    ]),
  ];
