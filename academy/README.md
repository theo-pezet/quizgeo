# Skilltrail Academy — Finance Lab

> Current state, tests and decisions: see `HANDOFF.md` (section *Mission Bedrock*). Save format v3, backups, evidence levels and the simulator design (`sim/DESIGN.md`) were added on branch `academy/bedrock`. The text below is the original v0.1 brief.

## Original brief (v0.1)

Status: proposed MVP, isolated branch; no production deployment or paid services.

## Goal
Turn mobile knowledge into independently demonstrated professional skills. Preserve the existing Expo app, its English-only learning content and its saved progress. The Academy prototype should be a standalone browser application, with no external API, account or dependency required initially. Additional budget: EUR 0. No billing activation without owner approval.

## First mission: E-commerce profitability
Use a fictional monthly dataset with net revenue excluding VAT, cost of goods sold, ad spend, ad-attributed net revenue, and newly acquired customers attributed to those ads. Calculate gross profit (revenue minus COGS), gross margin rate (gross profit / revenue), paid-media CAC (ad spend / attributed new customers), ROAS (ad-attributed revenue / ad spend), and gross profit less ad spend (not net profit). Then recommend a budget decision, explicitly identifying missing evidence and assumptions. All inputs and expected results are synthetic.

## Acceptance criteria
- Five free-response numeric calculations with units and explicit rounding; no multiple-choice answers.
- Deterministic generated cases, coherent data, positive denominators, stable case IDs, validated answers and explanatory feedback after submission.
- Separate first-attempt independent results from assisted retries; never infer professional mastery from a single exercise.
- Offer new cases and preserve progress locally; provide a versioned export before attempting synchronization.
- English interface consistent with existing Skilltrail. Keyboard-accessible controls and readable feedback; usable on desktop.
- Tests cover zero denominators, negative gross profit, rounding, numeric parsing, deterministic cases and correct CAC/ROAS attribution.
- No changes to existing app, dependency manifest, deployment workflows or production DNS during this prototype.

## Later integration
Map existing content IDs to stable competency IDs after inspecting mobile content. Track theory and practice separately; use practical errors as revision signals. Design offline-safe sync and authentication only after the standalone learning loop is validated. Compare free-tier options before choosing a backend.

## Handoff
Read root AGENTS.md and CLAUDE.md before code changes (including the specified Expo SDK docs). Work on academy/finance-lab, not main. Record tests actually run and open limitations. Repository is public: never commit credentials, private learner data or unpublished confidential material. Owner reviews before merge or deployment.
