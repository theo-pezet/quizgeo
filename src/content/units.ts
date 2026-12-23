/**
 * Le chemin de chaque matière : ses unités, dans l'ordre.
 *
 * Une unité tire ses exercices de cartes du deck (générés, voir generate.ts)
 * et/ou d'exercices écrits à la main (extras.ts). L'ordre ici EST le chemin :
 * chaque unité s'ouvre quand la précédente a au moins une couronne.
 */

import type { CardSlice, Unit } from './types';

const slice = (topic: string, from: number, to: number): CardSlice[] => [{ topic, from, to }];

export const UNITS: readonly Unit[] = [
  // ------------------------------------------------------------- Marketing
  { id: 'mkt-bases-1', subjectId: 'marketing', title: 'Core vocabulary', description: 'B2B and B2C, conversions, CPM, SEM, audience and prospect, organic and paid, campaigns, calls to action, brand and product, vanity metrics', cards: [
    'marketing-b2b', 'marketing-b2c', 'marketing-conversion', 'marketing-x-micro-goal-and-main-goal',
    'marketing-keyword', 'marketing-cpm', 'marketing-newsletter', 'marketing-smm',
    'marketing-sem', 'marketing-segmentation', 'marketing-x-target-audience-and-prospect', 'marketing-x-paid-owned-and-shared-media',
    'marketing-x-organic-versus-paid', 'marketing-x-campaign-and-always-on', 'marketing-x-call-to-action-in-one-line', 'marketing-x-brand-versus-product',
    'marketing-x-landing-page-versus-home-page', 'marketing-vanity-metrics',
  ] },
  { id: 'mkt-bases-2', subjectId: 'marketing', title: 'Funnel, leads and goals', description: 'Funnel stages and their limits, conversion math, leads, KPIs and SMART goals, leading indicators, ROI and its classic mistakes', cards: [
    'marketing-funnel', 'marketing-tofu', 'marketing-mofu', 'marketing-bofu',
    'marketing-x-funnel-limits', 'marketing-x-funnel-conversion-math', 'marketing-lead', 'marketing-prospect',
    'marketing-lead-magnet', 'marketing-cpl', 'marketing-kpi', 'marketing-kpi-vs-okr',
    'marketing-s-m-a-r-t-goals', 'marketing-x-leading-and-lagging-indicators', 'marketing-roi', 'marketing-x-roi-mistakes',
    'marketing-saas', 'marketing-buyer-intent',
  ] },
  { id: 'mkt-seo-1', subjectId: 'marketing', title: 'SEO: how Google works', description: 'Crawling, indexing, ranking systems, title links, snippets, SERP features, CTR and the myths to drop', cards: [
    'marketing-seo', 'marketing-x-three-search-stages', 'marketing-organic-traffic', 'marketing-x-search-essentials',
    'marketing-e-e-a-t', 'marketing-x-ranking-systems', 'marketing-x-seo-myths', 'marketing-x-ranking-guarantee',
    'marketing-serp', 'marketing-x-title-link', 'marketing-meta-description', 'marketing-featured-snippet',
    'marketing-x-site-name', 'marketing-serp-features', 'marketing-organic-ctr', 'marketing-zero-click-search',
    'marketing-voice-search-optimization',
  ] },
  { id: 'mkt-seo-2', subjectId: 'marketing', title: 'SEO: keywords and content', description: 'Search intent, long tail, clusters, cannibalization, helpful content, AI writing, images and video', cards: [
    'marketing-user-intent', 'marketing-long-tail-keyword', 'marketing-x-keyword-metrics', 'marketing-keyword-gap-analysis',
    'marketing-topic-cluster', 'marketing-x-keyword-cannibalization', 'marketing-lsi-keywords', 'marketing-tf-idf',
    'marketing-x-helpful-content', 'marketing-x-non-commodity-content', 'marketing-x-who-how-why', 'marketing-x-ai-content-review',
    'marketing-thin-content', 'marketing-keyword-stuffing', 'marketing-skyscraper-technique', 'marketing-x-content-refresh',
    'marketing-alt-text', 'marketing-x-image-seo', 'marketing-x-video-seo',
  ] },
  { id: 'mkt-seo-3', subjectId: 'marketing', title: 'SEO: crawling and indexing', description: 'Robots.txt, noindex, sitemaps, URLs, crawl budget, HTTP errors, JavaScript, mobile-first and removals', cards: [
    'marketing-crawlability', 'marketing-robots-txt', 'marketing-indexability', 'marketing-x-noindex',
    'marketing-x-snippet-controls', 'marketing-sitemap', 'marketing-xml-sitemap', 'marketing-x-url-structure',
    'marketing-crawl-budget', 'marketing-x-404-410', 'marketing-x-server-errors', 'marketing-x-soft-404',
    'marketing-broken-link', 'marketing-x-js-rendering', 'marketing-mobile-first-indexing', 'marketing-x-lazy-loading',
    'marketing-x-faceted-navigation', 'marketing-x-removals-tool',
  ] },
  { id: 'mkt-seo-4', subjectId: 'marketing', title: 'SEO: duplicates, moves and speed', description: 'Canonicals, redirects, site moves, HTTPS, hreflang, Core Web Vitals and structured data', cards: [
    'marketing-canonicalization', 'marketing-canonical-tag', 'marketing-x-duplicate-content', 'marketing-301-redirect',
    'marketing-x-302-redirect', 'marketing-redirect-chain', 'marketing-x-site-move', 'marketing-x-https',
    'marketing-hreflang-tag', 'marketing-x-x-default', 'marketing-x-page-experience', 'marketing-core-web-vitals',
    'marketing-lcp', 'marketing-x-inp', 'marketing-cls', 'marketing-fid',
    'marketing-schema-markup', 'marketing-rich-snippets', 'marketing-x-faq-rich-result',
  ] },
  { id: 'mkt-seo-5', subjectId: 'marketing', title: 'SEO: links and spam rules', description: 'PageRank, anchors, nofollow, authority scores, link farms, scaled content, cloaking and disavowing', cards: [
    'marketing-backlink', 'marketing-x-pagerank', 'marketing-internal-linking', 'marketing-external-linking',
    'marketing-x-crawlable-link', 'marketing-anchor-text', 'marketing-nofollow-link', 'marketing-x-sponsored-ugc',
    'marketing-dofollow-link', 'marketing-domain-authority', 'marketing-domain-rating-dr', 'marketing-white-hat-seo',
    'marketing-black-hat-seo', 'marketing-black-hat-link-farm', 'marketing-x-scaled-content-abuse', 'marketing-x-site-reputation-policy',
    'marketing-x-expired-domain-abuse', 'marketing-x-cloaking', 'marketing-x-back-button-hijacking', 'marketing-negative-seo',
    'marketing-disavow-tool',
  ] },
  { id: 'mkt-seo-6', subjectId: 'marketing', title: 'SEO: measuring and repairing', description: 'Search Console, comparisons, seasonality, audits, traffic drops, core updates and manual actions', cards: [
    'marketing-x-search-console-performance', 'marketing-x-average-position', 'marketing-x-generative-ai-report', 'marketing-x-period-comparison',
    'marketing-x-seasonality', 'marketing-pogo-sticking', 'marketing-dwell-time', 'marketing-serp-volatility',
    'marketing-technical-seo-audit', 'marketing-x-page-indexing-report', 'marketing-x-url-inspection', 'marketing-x-traffic-drop-diagnosis',
    'marketing-x-core-update', 'marketing-x-manual-action', 'marketing-x-third-party-seo-tools',
  ] },
  { id: 'mkt-geo-1', subjectId: 'marketing', title: 'GEO: how AI engines pick sources', description: 'How ChatGPT, Google, Perplexity, Claude and Copilot find pages, what makes a good source, and the myths to forget', cards: [
    'marketing-x-geo-aeo', 'marketing-x-seo-versus-geo', 'marketing-x-training-versus-live-search', 'marketing-x-grounding',
    'marketing-x-query-fan-out', 'marketing-x-ai-overviews', 'marketing-x-ai-mode', 'marketing-x-answer-engines-compared',
    'marketing-x-citation-versus-mention', 'marketing-x-fewer-clicks', 'marketing-x-information-gain', 'marketing-x-statistics-and-quotations',
    'marketing-x-keyword-stuffing-in-ai-answers', 'marketing-x-clear-headings-and-answers', 'marketing-x-chunking-myth', 'marketing-x-writing-for-ai-only',
    'marketing-x-specific-claims', 'marketing-x-locked-content', 'marketing-x-fresh-and-accurate-facts', 'marketing-x-images-and-video',
    'marketing-x-product-and-business-data', 'marketing-x-brand-mentions', 'marketing-x-fake-mentions', 'marketing-x-one-page-per-variation',
    'marketing-x-structured-data-and-ai', 'marketing-x-llms-txt',
  ] },
  { id: 'mkt-geo-2', subjectId: 'marketing', title: 'GEO: access and measurement', description: 'Which robots to allow, how to leave AI answers without leaving Google, and how to measure your presence honestly', cards: [
    'marketing-x-ai-answer-eligibility', 'marketing-x-search-generative-ai-control', 'marketing-x-nosnippet-and-ai-answers', 'marketing-x-google-extended',
    'marketing-x-oai-searchbot', 'marketing-x-gptbot', 'marketing-x-user-triggered-visits', 'marketing-x-perplexitybot',
    'marketing-x-claude-bots', 'marketing-x-choosing-what-to-block', 'marketing-x-firewall-blocks', 'marketing-x-indexnow',
    'marketing-x-no-fixed-rank', 'marketing-x-visibility-rate', 'marketing-x-prompt-set', 'marketing-x-ai-share-of-voice',
    'marketing-x-impression-share', 'marketing-x-bing-ai-performance', 'marketing-x-ai-assistant-channel', 'marketing-x-geo-promises',
    'marketing-x-geo-method',
  ] },
  { id: 'mkt-case-2', subjectId: 'marketing', title: 'Case studies: SEO, GEO and links', description: 'Get cited by ChatGPT, repair toxic links, structure a big site.', cards: [] },
  { id: 'mkt-paid-1', subjectId: 'marketing', title: 'Ads: the basics', description: 'How online ads are bought and sold, what ROAS hides, account structure, the learning phase, viewability, policies and landing pages', cards: [
    'marketing-ppc', 'marketing-cpc', 'marketing-cpv', 'marketing-paid-traffic',
    'marketing-roas', 'marketing-x-roas-versus-profit', 'marketing-x-break-even-roas', 'marketing-x-search-display-social-video',
    'marketing-native-advertising', 'marketing-affiliate-marketing', 'marketing-affiliate-commission', 'marketing-remarketing',
    'marketing-lookalike-audience', 'marketing-x-campaign-ad-group-ad', 'marketing-x-account-learning-phase', 'marketing-x-viewability',
    'marketing-x-ad-policies', 'marketing-x-landing-page-match',
  ] },
  { id: 'mkt-paid-2', subjectId: 'marketing', title: 'Auctions and programmatic', description: 'Ad Rank, Quality Score, actual CPC, auctions, DSP and SSP, private deals, ads.txt, fraud, brand safety and ad fatigue', cards: [
    'marketing-ad-rank', 'marketing-quality-score', 'marketing-quality-score-components', 'marketing-x-actual-cpc',
    'marketing-second-price-auction', 'marketing-first-price-auction', 'marketing-programmatic-advertising', 'marketing-rtb',
    'marketing-dsp', 'marketing-ssp', 'marketing-ad-exchange', 'marketing-header-bidding',
    'marketing-private-marketplace-pmp', 'marketing-programmatic-guaranteed', 'marketing-x-ads-txt', 'marketing-spo-supply-path-optimization',
    'marketing-ad-fraud-sivt', 'marketing-x-brand-safety-and-suitability', 'marketing-frequency', 'marketing-ad-fatigue',
  ] },
  { id: 'mkt-paid-3', subjectId: 'marketing', title: 'Advanced Google Ads', description: 'Match types, search terms, responsive ads, AI Max, Performance Max controls, Smart Bidding, conversion values and budget pacing', cards: [
    'marketing-broad-match', 'marketing-phrase-match', 'marketing-exact-match', 'marketing-negative-keywords',
    'marketing-x-search-terms-report', 'marketing-x-keyword-cannibalization-in-ads', 'marketing-x-responsive-search-ads', 'marketing-ad-extensions-assets',
    'marketing-dynamic-search-ads-dsa', 'marketing-x-ai-max-for-search', 'marketing-performance-max-pmax', 'marketing-x-pmax-control',
    'marketing-x-smart-bidding', 'marketing-tcpa', 'marketing-troas', 'marketing-x-enhanced-cpc-retirement',
    'marketing-impression-share', 'marketing-x-conversion-values', 'marketing-x-budget-pacing',
  ] },
  { id: 'mkt-paid-4', subjectId: 'marketing', title: 'Targeting, creative and social ads', description: 'Audiences, Conversions API and deduplication, iOS consent, broad targeting, retargeting, dynamic creative and how to test an ad', cards: [
    'marketing-custom-audience', 'marketing-capi', 'marketing-x-event-deduplication', 'marketing-interest-targeting',
    'marketing-behavioral-targeting', 'marketing-contextual-keyword-targeting', 'marketing-x-broad-targeting', 'marketing-negative-audience',
    'marketing-x-app-tracking-transparency', 'marketing-geofencing', 'marketing-hyperlocal-targeting', 'marketing-dayparting',
    'marketing-frequency-capping', 'marketing-sequential-retargeting', 'marketing-dynamic-remarketing', 'marketing-programmatic-creative',
    'marketing-dynamic-creative-optimization-dco', 'marketing-x-creative-testing', 'marketing-x-creative-as-targeting', 'marketing-x-ad-relevance-diagnostics',
  ] },
  { id: 'mkt-analytics-1', subjectId: 'marketing', title: 'Measuring: the metrics', description: 'Sessions, users, CTR, CPA, traffic sources, averages that mislead, percentage points, seasonality and Simpson’s paradox', cards: [
    'marketing-session', 'marketing-x-users-new-and-active', 'marketing-page-view', 'marketing-ctr',
    'marketing-cpa', 'marketing-bounce-rate', 'marketing-exit-rate', 'marketing-desktop-traffic',
    'marketing-mobile-traffic', 'marketing-direct-traffic', 'marketing-referral-traffic', 'marketing-dark-social',
    'marketing-x-average-versus-median', 'marketing-x-percentage-versus-percentage-point', 'marketing-mom', 'marketing-yoy',
    'marketing-x-simpsons-paradox', 'marketing-data-visualization', 'marketing-dashboard', 'marketing-anomaly-detection',
  ] },
  { id: 'mkt-analytics-2', subjectId: 'marketing', title: 'Google Analytics 4 and tags', description: 'Events and parameters, key events, engagement, explorations, data retention, sampling, BigQuery, Tag Manager and the data layer', cards: [
    'marketing-ga4', 'marketing-event-tracking', 'marketing-x-event-parameters', 'marketing-enhanced-measurement',
    'marketing-x-key-event', 'marketing-engagement-rate-ga4', 'marketing-bounce-rate-ga4', 'marketing-data-stream',
    'marketing-custom-dimension', 'marketing-custom-metric', 'marketing-exploration-ga4', 'marketing-x-data-retention',
    'marketing-cohort-analysis', 'marketing-x-thresholds-and-sampling', 'marketing-bigquery', 'marketing-gtm',
    'marketing-x-tag-trigger-variable', 'marketing-x-data-layer', 'marketing-looker-studio',
  ] },
  { id: 'mkt-analytics-3', subjectId: 'marketing', title: 'Attributing sales', description: 'Attribution models, what GA4 still offers, platform self-reporting, incrementality, lift and geo tests, media mix modeling and triangulation', cards: [
    'marketing-attribution-model', 'marketing-last-click-attribution', 'marketing-first-click-attribution', 'marketing-linear-attribution',
    'marketing-time-decay-attribution', 'marketing-data-driven-attribution-dda', 'marketing-attribution-window', 'marketing-view-through-conversion',
    'marketing-assisted-conversion', 'marketing-x-platform-self-reporting', 'marketing-x-blended-view', 'marketing-incrementality',
    'marketing-x-conversion-lift-test', 'marketing-x-geo-holdout-test', 'marketing-attribution-bias', 'marketing-selection-bias',
    'marketing-media-mix-modeling-mmm', 'marketing-x-self-reported-attribution', 'marketing-x-triangulation',
  ] },
  { id: 'mkt-analytics-4', subjectId: 'marketing', title: 'Tracking, cookies and UTM', description: 'First and third-party cookies, UTM rules and mistakes, self-referrals, browser limits, server-side tracking, consent mode and modeled conversions', cards: [
    'marketing-cookie', 'marketing-first-party-cookies', 'marketing-third-party-cookies-deprecation', 'marketing-privacy-sandbox',
    'marketing-x-browser-tracking-limits', 'marketing-utm-parameters', 'marketing-utm-source', 'marketing-utm-medium',
    'marketing-utm-campaign', 'marketing-x-utm-naming-rules', 'marketing-x-utm-mistakes', 'marketing-x-self-referral',
    'marketing-cross-device-tracking', 'marketing-deterministic-tracking', 'marketing-probabilistic-tracking', 'marketing-cookieless-tracking',
    'marketing-server-side-tracking', 'marketing-fingerprinting', 'marketing-consent-mode-v2', 'marketing-x-modeled-conversions',
    'ia-first-party-data', 'ia-zero-party-data',
  ] },
  { id: 'mkt-case-3', subjectId: 'marketing', title: 'Case studies: Ads and analytics', description: 'Falling ROAS, numbers that don’t add up, an A/B test too good to be true, a profit hidden behind a ROAS, a campaign cut too soon', cards: [] },
  { id: 'mkt-cro-1', subjectId: 'marketing', title: 'Conversion and landing pages', description: 'CTA, conversion rate, A/B test, heatmap.', cards: slice('cro', 0, 8) },
  { id: 'mkt-cro-2', subjectId: 'marketing', title: 'Testing seriously', description: 'Significance, p-value, sample size, friction.', cards: slice('cro', 12, 21) },
  { id: 'mkt-content-1', subjectId: 'marketing', title: 'Content marketing', description: 'Evergreen, copywriting, AIDA, pillar content.', cards: slice('content', 0, 8) },
  { id: 'mkt-email-1', subjectId: 'marketing', title: 'Email marketing', description: 'Open rate, bounces, double opt-in, deliverability.', cards: slice('email', 0, 8) },
  { id: 'mkt-social-1', subjectId: 'marketing', title: 'Social media', description: 'Impressions, reach, engagement, UGC, influence.', cards: slice('social', 0, 8) },
  { id: 'mkt-growth-1', subjectId: 'marketing', title: 'Growth: AARRR', description: 'Acquisition, activation, retention, referral, revenue.', cards: slice('growth', 0, 8) },
  { id: 'mkt-growth-2', subjectId: 'marketing', title: 'Retention and churn', description: 'LTV / CAC, payback, net churn, expansion revenue.', cards: slice('growth', 8, 16) },
  { id: 'mkt-growth-3', subjectId: 'marketing', title: 'SaaS metrics', description: 'MRR, ARR, NRR, GRR, burn rate, runway.', cards: slice('growth', 21, 24).concat(slice('growth', 30, 36)) },
  { id: 'mkt-strategy-1', subjectId: 'marketing', title: 'Personas and positioning', description: 'Demographics, psychographics, USP, inbound / outbound.', cards: slice('strategy', 13, 24) },
  { id: 'mkt-strategy-2', subjectId: 'marketing', title: 'LTV, CAC and pricing', description: 'Segmentation, nurturing, freemium, upsell, NPS.', cards: slice('strategy', 24, 36) },
  { id: 'mkt-strategy-3', subjectId: 'marketing', title: 'Market and growth', description: 'Blue ocean, TAM / SAM / SOM, MVP, product-market fit.', cards: slice('strategy', 73, 85) },
  { id: 'mkt-case-1', subjectId: 'marketing', title: 'Case studies: the big mix', description: 'Traffic, Ads budget, keywords, email, bounce: several decisions to make.', cards: [] },

  // -------------------------------------------------------------------- IA
  { id: 'ia-1', subjectId: 'ia', title: 'The words of AI', description: 'Hallucination, fine-tuning, multimodal, parameters, open source.', cards: slice('ai', 0, 8) },
  { id: 'ia-hist-1', subjectId: 'ia', title: 'A history of AI', description: 'From Turing to ChatGPT: the dates that changed everything.', cards: slice('histoire', 0, 10) },
  { id: 'ia-2', subjectId: 'ia', title: 'Generating: text, image, video', description: 'Text-to-image, bias, agents, ethics.', cards: slice('ai', 8, 17) },
  { id: 'ia-9', subjectId: 'ia', title: 'Who does what: labs and models', description: 'OpenAI, Anthropic, Google, Meta, Mistral, NVIDIA, Hugging Face.', cards: slice('acteurs', 0, 10) },
  { id: 'ia-4', subjectId: 'ia', title: 'How an LLM works', description: 'Tokens, context window, temperature, transformer, attention.', cards: ['ia-context-window', 'ia-temperature', 'ia-tokenization', 'ia-pre-training', 'ia-inference', 'ia-transformer-architecture', 'ia-neural-network', 'ia-attention-mechanism'] },
  { id: 'ia-llm-2', subjectId: 'ia', title: 'Tokens, context and cost', description: 'What a call costs, what a model can read, what a benchmark is worth.', cards: slice('llm', 0, 10) },
  { id: 'ia-3', subjectId: 'ia', title: 'Prompting', description: 'Zero-shot, few-shot, system prompt, chaining, injection.', cards: ['ia-zero-shot', 'ia-few-shot', 'ia-system-prompt', 'ia-in-context-learning', 'ia-prompt-chaining', 'ia-negative-prompt', 'ia-prompt-library', 'ia-prompt-injection'] },
  { id: 'ia-prompt-2', subjectId: 'ia', title: 'Advanced prompting', description: 'Chain of thought, role, output format, delimiters, jailbreak.', cards: slice('prompting', 0, 10) },
  { id: 'ia-5', subjectId: 'ia', title: 'RAG and vector databases', description: 'Embeddings, semantic search, synthetic data, latency.', cards: ['ia-rag', 'ia-embedding', 'ia-vector-database', 'ia-semantic-search', 'ia-synthetic-data', 'ia-latency', 'ia-api-key', 'ia-top-p-nucleus-sampling'] },
  { id: 'ia-data-1', subjectId: 'ia', title: 'Databases for AI', description: 'SQL, NoSQL, indexes, embeddings, pgvector, chunking.', cards: slice('donnees', 0, 10) },
  { id: 'ia-6', subjectId: 'ia', title: 'Training a model', description: 'RLHF, overfitting, LoRA, quantization, backpropagation.', cards: ['ia-rlhf', 'ia-overfitting', 'ia-hyperparameter', 'ia-lora', 'ia-quantization', 'ia-loss-function', 'ia-backpropagation', 'ia-gradient-descent'] },
  { id: 'ia-train-2', subjectId: 'ia', title: 'Building an LLM, step by step', description: 'Corpus, tokenizer, scaling laws, SFT, DPO, evaluation, cost.', cards: slice('entrainement', 0, 10) },
  { id: 'ia-agents-1', subjectId: 'ia', title: 'Agents, tools and MCP', description: 'Tool calls, agentic loop, memory, guardrails, human in the loop.', cards: slice('agents', 0, 10) },
  { id: 'ia-8', subjectId: 'ia', title: 'Advanced models', description: 'Agentic workflows, MoE, diffusion, SLM, model collapse.', cards: ['ia-agent', 'ia-agentic-workflow', 'ia-moe', 'ia-diffusion-model', 'ia-small-language-model-slm', 'ia-model-collapse', 'ia-emergent-behavior', 'ia-inference-cost'] },
  { id: 'ia-7', subjectId: 'ia', title: 'Safety and alignment', description: 'Constitutional AI, red teaming, guardrails, algorithmic bias.', cards: ['ia-alignment', 'ia-constitutional-ai', 'ia-rlaif', 'ia-red-teaming', 'ia-safety-guardrails', 'ia-algorithmic-bias', 'ia-explainable-ai-xai', 'ia-data-privacy-ai'] },
  { id: 'ia-reg-1', subjectId: 'ia', title: 'Law, ethics and society', description: 'AI Act, GDPR, copyright, deepfakes, energy.', cards: slice('regulation', 0, 8) },
  { id: 'ia-mkt-1', subjectId: 'ia', title: 'AI for marketing', description: 'AI Overviews, GEO, brand mentions, chatbots, synthetic personas.', cards: slice('marketing-ia', 0, 10) },
  { id: 'ia-case-1', subjectId: 'ia', title: 'Case studies', description: 'RAG or fine-tuning? Which model for which need? Designing an agent.', cards: [] },

  // ---------------------------------------------------------------- Python
  { id: 'py-1', subjectId: 'python', title: 'The terminal', description: 'pwd, ls, cd, mkdir: moving around and creating files.', cards: slice('terminal', 0, 8) },
  { id: 'py-2', subjectId: 'python', title: 'First steps', description: 'print, type, int / str / float, input, f-strings.', cards: ['python-print', 'python-type', 'python-int', 'python-str', 'python-float', 'python-input', 'python-f-strings-f', 'python-len'] },
  { id: 'py-concepts-1', subjectId: 'python', title: 'Variables, booleans and None', description: 'Assignment, True / False, None, comments, indentation, mutable or not.', cards: slice('concepts', 0, 9) },
  { id: 'py-3', subjectId: 'python', title: 'Conditions, loops, functions', description: 'if / else, for, while, range, def, return, import.', cards: ['python-if-else', 'python-for-loop', 'python-while-loop', 'python-range', 'python-try-except', 'python-def', 'python-return', 'python-import'] },
  { id: 'py-4', subjectId: 'python', title: 'Lists and dictionaries', description: 'list, dict, append, split, join, sum, max, sorted.', cards: ['python-list', 'python-dict', 'python-append', 'python-split', 'python-join', 'python-sum', 'python-max', 'python-sorted'] },
  { id: 'py-concepts-2', subjectId: 'python', title: 'Collections and comprehensions', description: 'Tuples, sets, slicing, comprehensions, lambda, scope, modules, PEP 8.', cards: slice('concepts', 9, 18) },
  { id: 'py-5', subjectId: 'python', title: 'Working with text', description: 'upper, lower, strip, replace, split, join, capitalize, title.', cards: slice('chaines', 0, 8) },
  { id: 'py-6', subjectId: 'python', title: 'Checking and formatting text', description: 'startswith, find, count, isdigit, format, lstrip.', cards: slice('chaines', 8, 18) },
  { id: 'py-7', subjectId: 'python', title: 'Reading errors', description: 'SyntaxError, NameError, TypeError, KeyError…', cards: slice('erreurs', 0, 8) },
  { id: 'py-8', subjectId: 'python', title: 'Operators', description: '+ − × ÷, integer division, modulo, booleans.', cards: slice('operateurs', 0, 8) },
  { id: 'py-pratiques-1', subjectId: 'python', title: 'Writing clean code', description: 'try / except, assert, pytest, docstrings, type hints, DRY, naming.', cards: slice('pratiques', 0, 8) },
  { id: 'py-outils-1', subjectId: 'python', title: 'The developer’s workshop', description: 'venv, requirements.txt, notebooks, __main__, breakpoint, logging, .env.', cards: slice('outils', 0, 8) },
  { id: 'py-9', subjectId: 'python', title: 'Pandas: reading data', description: 'read_csv, read_excel, head, info, describe.', cards: slice('pandas', 0, 8) },
  { id: 'py-10', subjectId: 'python', title: 'Pandas: cleaning and aggregating', description: 'rename, drop, dropna, fillna, groupby, sum, mean.', cards: slice('pandas', 8, 16) },
  { id: 'py-11', subjectId: 'python', title: 'Pandas: analyzing', description: 'loc, iloc, apply, merge, value_counts, pivot_table.', cards: slice('pandas', 16, 24) },
  { id: 'py-data-1', subjectId: 'python', title: 'Pandas: the concepts', description: 'DataFrame, Series, dtype, NaN, index, joins, dates, charts, export.', cards: slice('donnees-py', 0, 10) },
  { id: 'py-12', subjectId: 'python', title: 'HTTP requests', description: 'requests.get / post, status_code, json, headers, params.', cards: slice('requests', 0, 7) },
  { id: 'py-13', subjectId: 'python', title: 'Files', description: 'open, with, write, os.listdir.', cards: slice('fichiers', 0, 4) },
  { id: 'py-web-1', subjectId: 'python', title: 'APIs, JSON and scraping', description: 'REST, endpoints, API keys, timeouts, BeautifulSoup, gspread, cron.', cards: slice('web-py', 0, 10) },
  { id: 'py-case-1', subjectId: 'python', title: 'Case studies', description: 'Automate a report, clean an export, monitor prices.', cards: [] },

  // ------------------------------------------------------------------ HTML
  { id: 'web-1', subjectId: 'html', title: 'The web, client and server side', description: 'Front-end, back-end, browser, deployment, bug.', cards: slice('code', 0, 7) },
  { id: 'web-2', subjectId: 'html', title: 'HTML: the basics', description: 'Tags, page structure, headings, links, images.', cards: [] },
  { id: 'web-html-2', subjectId: 'html', title: 'HTML: semantics and SEO', description: 'Semantic tags, headings, title, meta, canonical, robots, forms.', cards: slice('html', 0, 10) },
  { id: 'web-mkt-1', subjectId: 'html', title: 'The marketer’s web', description: 'GTM, dataLayer, pixels, consent, JSON-LD, Open Graph, LCP.', cards: slice('web-mkt', 0, 10) },

  // ------------------------------------------------------------------- CSS
  { id: 'web-3', subjectId: 'css', title: 'CSS: the basics', description: 'Selectors, properties, box model, flexbox.', cards: [] },
  { id: 'web-css-2', subjectId: 'css', title: 'CSS: responsive layout', description: 'Specificity, flexbox, grid, media queries, units, variables, CLS.', cards: slice('css', 0, 10) },
  { id: 'web-css-3', subjectId: 'css', title: 'CSS: colors, fonts and animations', description: 'hsl, rem, font-family, transitions, @keyframes, :hover, shadows, dark mode.', cards: ['web-x-couleurs-css', 'web-x-unites-rem-et-em', 'web-x-pile-de-polices', 'web-x-position-et-z-index', 'web-x-animation-et-keyframes', 'web-x-pseudo-classes-hover-et-focus', 'web-x-ombre-et-arrondi', 'web-x-mode-sombre-prefers-color-scheme'] },

  // ------------------------------------------------------------ JavaScript
  { id: 'web-4', subjectId: 'js', title: 'JavaScript: the basics', description: 'Variables, functions, arrays, DOM, events.', cards: [] },
  { id: 'web-js-2', subjectId: 'js', title: 'JavaScript: the browser', description: 'DOM, events, arrays, JSON, async / await, fetch, console.', cards: slice('js', 0, 10) },
  { id: 'web-5', subjectId: 'js', title: 'Developer tools', description: 'Git, GitHub, variables, functions, frameworks, SDK.', cards: slice('code', 0, 9) },
  { id: 'web-6', subjectId: 'js', title: 'Performance and security', description: 'Minification, cache, SSL, DevTools, cookies, data layer.', cards: slice('code', 9, 18) },
  { id: 'web-7', subjectId: 'js', title: 'Rendering and architecture', description: 'AJAX, SSR / CSR, headless, DNS, CDN, lazy loading.', cards: slice('code', 18, 30) },
  { id: 'web-case-1', subjectId: 'js', title: 'Case studies', description: 'Tracking that doesn’t fire, a slow page, an ugly share preview.', cards: [] },
];

export const UNIT_BY_ID: ReadonlyMap<string, Unit> = new Map(UNITS.map((u) => [u.id, u]));
