// Global search: how a question finds published content. Pure functions; the
// index is made in academy.mjs from titles, summaries and lessons. Solutions,
// answers and the learner's own work are never in it.

export function searchNormalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/gi, "oe")
    .replace(/æ/gi, "ae")
    .toLowerCase()
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export const searchCompact = (value) => searchNormalize(value).replace(/ /g, "");

// Words of a question that say nothing about the subject.
const SMALL = new Set("a an and are can do does for from how i in is it me my of on or the this to what when where which why with you your".split(" "));

// What people type → what Academy calls it. The second search only adds results.
const NAMES = Object.entries({
  "image, images, photo, photos, img": "picture",
  "color, colors": "colour",
  "excel, google sheets, sheets, libreoffice": "spreadsheet",
  "graph, graphs, plot, visualisation, visualization": "chart",
  "ai, artificial intelligence, chatgpt, gpt, llm, llms, claude, gemini, chatbot, chatbots, copilot, generative ai": "language model",
  "machine learning, ml, prediction": "predict",
  "mot de passe, hash, hashing, salt, argon2, bcrypt, sign in, login, log in, authentication, 2fa, mfa, two-factor, encryption, encrypt, chiffrement": "list of customers",
  "password, passwords, secret, secrets, token": "api keys",
  "csrf, xsrf, cors, samesite, httponly, same origin, cross origin, cross-site request forgery": "about cats",
  "session, sessions, logout, log out, sign out, session timeout, déconnexion, jwt, oauth, oauth2, sso, single sign on": "still signed in",
  "rate limit, rate limiting, throttling, brute force, too many requests, 429": "tries in one night",
  "mean": "average",
  "phone, smartphone, responsive": "mobile",
  "pivot, pivot table, tableau croisé, tableau croisé dynamique": "totals by category",
  "database, databases": "sql",
  "looping, iterate, iteration, for loop, while loop": "loop",
  "condition, conditions, conditional, if else, if statement": "choice",
  "array, arrays": "list",
  "crash, exception, exceptions": "error",
  "debug, debugging": "bug",
  "website, webpage, web page": "page",
  "sales, turnover": "revenue",
  "clv, lifetime value": "ltv",
  "github, gitlab, version control": "git",
  "put a website online, put a site online, publish a website, publish my site, hosting, web hosting, host, github pages, netlify, relative path, relative link, broken links, broken image, link stylesheet, external css": "it worked on my computer",
  "git config, please tell me who you are, author identity unknown, divergent branches, reconcile divergent branches, install git, git install": "a new computer",
  "accessibility, a11y, blind": "screen reader",
  "beginner, beginners, start, getting started": "your first",
  "split test, experiment": "a/b test",
  "tax, taxes": "vat",
  "cookie, cookies, gdpr, rgpd, consent, cookie banner, tracking": "agreement",
  "personal data, privacy": "private",
  "regex, regexp, regular expression, regular expressions, pattern matching": "patterns",
  "dropdown, drop down, menu button": "menu",
  "dark mode, night mode, dark theme": "theme",
  "css variable, css variables, custom property, custom properties, design token, design tokens, design system, brand colour, brand color, variables css, charte graphique": "written in six places",
  "dark mode css, dark mode, prefers-color-scheme, color-scheme, night version, mode sombre, thème sombre": "shop at night",
  "stock out, out of stock, stockout, inventory, reorder point, safety stock": "stock",
  "callback, callbacks": "function",
  "redirect, redirection, open redirect, phishing": "signing in",
  "hallucination, hallucinations": "language model",
  "drop off": "funnel",
  "form abandonment, abandoned form": "without keeping what people type",
  "memoization, caching": "remember",
  "popup, pop up, modal": "dialog",
  "refresh, reload, export my data, move to another device": "backup",
  "kpi, kpis, indicator, indicators": "metric",
  "subtotal, sum": "total",
  "seo, google, search engine, search engines, search console, ranking, meta description, title tag, snippet, serp, référencement": "list of results",
  "open graph, og tags, og image, social card, link preview, share image, twitter card, partage": "shared link",
  "structured data, schema.org, json ld, jsonld, rich result, rich results, rich snippet, product schema, données structurées, schema markup, schema": "a search engine reads",
  "attribution, last click, traffic source, traffic sources, source report": "the buyers come from",
  "utm, utms, utm tag, utm tags, utm source, tracking link, tracking links, campaign url, campaign tagging": "links of a newsletter",
  "raise a price, raise the price, raise prices, price increase, price rise, increase prices, inflation, hausse de prix, augmenter un prix": "lamp cost more",
  "ai overview, ai overviews, ai search, ai visibility, visibility, geo, aeo, generative engine optimization, perplexity, brand mention, brand mentions, share of voice, visibilité": "ai assistants",
  "negative keyword, negative keywords, mots clés négatifs, search terms, search terms report, google ads": "words waste our money",
  "page speed, site speed, loading time, load time, core web vitals, web vitals, slow page, slow website, image weight, image size, compress images, vitesse de page": "seconds to see a lamp",
  "npv, net present value, present value, discounting, investment, roi of a project, capex, loan, interest rate, sunk cost, valeur actuelle nette, van, investissement, emprunt, wacc, irr, hurdle rate, cost of capital": "worth buying",
  "object oriented, object oriented programming, object-oriented, oop, inheritance, constructor, instance, self, dataclass": "classes and objects",
  "webhooks, hmac, idempotency, idempotent, zapier, n8n, no-code, no code, nocode": "webhook",
  "backend, back end, back-end, flask, fastapi, django, server side, idor, access control, broken access control": "side of the server",
  "tokenizer, tokenization, tokenisation": "cut a text into tokens",
  "softmax, sampling": "temperature",
  "attention mechanism, self attention, transformers, gpt": "attention",
  "decorators, higher order function": "decorator",
  "yield, generators, lazy": "generator",
  "refactor, refactoring, clean code, dry, duplication, technical debt": "one place",
  "embedding, embeddings, semantic search, vector, vectors, vector database, cosine similarity, similarity": "same meaning",
  "hreflang, international seo, multilingual, multilingual site, translation, translate, localisation, localization, seo international": "french people",
  "redirect, redirects, redirection, redirections, 301, 302, site migration, migration, redirect chain": "moved three times",
  "exchange rate, exchange rates, fx, forex, foreign exchange, dollar, dollars, pound, pounds, devise, devises, taux de change, international, sell abroad, vendre à l'étranger": "another currency",
  "copywriting, copywriter, copy, storytelling, aida, cta, call to action, call-to-action, headline, headlines, product description, sales page, heatmap, heat map, scroll map, rédaction, accroche": "words that sell",
  "swot, positioning, position, persona, personas, usp, unique selling proposition, value proposition, tagline, slogan, brand positioning, positionnement, promesse, buyer persona, buyer personas": "remember about you",
  "okr, okrs, north star, north star metric, objective, objectives, key result, key results, roadmap, prioritization, prioritisation, priority, priorities, prioritize, ice, rice, quarterly plan, objectif, objectifs, priorités, stratégie, équipe, réunion": "plan a quarter",
  "clustering, cluster, clusters, k-means, kmeans, k means, unsupervised, unsupervised learning, customer segments": "look alike together",
  "server project, backend project": "a day at the server",
  "unsafe link, javascript url, url validation": "not an address",
  "draft, drafts, autosave, auto-save, brouillon": "lost at the last word",
  "localstorage, local storage, sessionstorage, session storage, web storage, browser storage, setitem, getitem": "in the browser",
  "few shot, few-shot, one shot, zero shot, fine-tuning, fine tuning, finetuning, prompt engineering, prompting, prompt design": "not only explain",
  "deployment, deploy, deploying, hosting, host, dns, domain, domain name, certificate, ssl, tls, https, mise en ligne, hébergement, nom de domaine, ip address, load balancer, vpn, cdn, uptime": "goes online",
  "npm, npm install, package.json, package-lock, node, nodejs, node.js, node_modules, docker, dockerfile, container, github actions, ci, env file, next.js, nextjs, yarn, pnpm, variables d'environnement, conteneur, ci/cd, ci cd, continuous integration, semver, semantic versioning, kubernetes, cloud, aws, azure, serverless, vercel, next js app": "not yours",
  "marketing mix modeling, media mix modeling, media mix modelling, media mix": "marketing mix modelling",
  "multi-touch attribution, multi touch attribution, data-driven attribution, data driven attribution, mta": "attribution modelling",
  "bounce rate, exit rate, aarrr, pirate metrics, taux de rebond": "do people leave",
  "landing page, landing pages, page d'atterrissage, message match": "where the advert arrives",
  "mrr, monthly recurring revenue, annual recurring revenue, recurring revenue, nrr, net revenue retention, saas, abonnement, abonnements": "churn and lifetime",
  "google analytics, ga4, analytics, web analytics, tracking plan, event tracking, tag manager, gtm, data layer, datalayer": "what really happened",
  "consent mode, server-side tracking, server side tracking, first-party data, first party data, zero-party data, zero party data": "before you measure",
  "deliverability, open rate, unsubscribe, unsubscribes, marketing automation, sms, push notification, push notifications, délivrabilité": "newsletter in euros",
  "content marketing, content strategy, editorial calendar, blog, blogging, calendrier éditorial": "guide that nobody opens",
  "competitor, competitors, competition, competitor analysis, competitive analysis, five forces, porter, concurrence, concurrents": "benchmarks and market share",
  "stakeholder, stakeholders, steering committee, board meeting, comité de direction": "executive reporting",
  "unit economics, unit economic": "first-order profitability",
  "creative testing, ad testing, test creatives": "two versions, fairly",
  "retail media, sponsored products": "through somebody else",
  "voice of the customer, sondage, enquête, enquêtes": "what customers say",
  "bidding, bid, bids, bid strategy, smart bidding, automated bidding, auction, target roas, troas, target cpa, tcpa, quality score, performance max, pmax, advantage+, enchère, enchères, enchères automatiques": "set the bids",
  "product launch, launch, new product, go to market, go-to-market, gtm strategy, mvp, minimum viable product, pre-order, preorder, pre-orders, cannibalization, cannibalisation, lancement, lancement de produit, nouveau produit, précommande": "launch a new product",
  "copyright, image rights, licence, license, licensing, stock photo, stock photos, photographer, photography, photo, photos, picture, pictures, image generation, ai images, ai image, ai pictures, midjourney, deepfake, ai act, user generated content, ugc, droits d'auteur, droit à l'image, photographe, images ia": "whose picture",
  "deliverability, email deliverability, spf, dkim, dmarc, spam, spam folder, spam rate, spam complaints, inbox, inbox placement, sender reputation, email authentication, postmaster, délivrabilité, indésirables": "e-mails that nobody sees",
  "incident, incidents, incident response, post-mortem, post mortem, postmortem, outage, downtime, uptime, availability, sla, slo, site down, breakdown, on-call, rollback, disaster recovery, panne": "the day the site falls",
  "balance sheet, assets, liabilities, equity, shareholders equity, cash flow statement, financial statements, burn rate, net burn, fundraising, investors, venture capital, startup, start-up, bilan, capitaux propres, actif, passif, tableau de flux, levée de fonds": "owns, and what it owes",
  "scrum, kanban, kanban board, sprint, sprints, agile, user story, user stories, backlog, wip, work in progress, lead time, cycle time, velocity, story points, little's law, project management, project manager, deadline, deadlines, estimate, estimation, delivery date, gestion de projet, délai, délais": "the work that waits",
  "local seo, local search, google business profile, google my business, google maps, maps, near me, reviews, review, star rating, brick and mortar, store visits, foot traffic, magasin, boutique, fiche google, avis clients, avis google, référencement local": "people next door",
  "pricing, pricing strategy, price strategy, value based pricing, value-based pricing, cost plus, elasticity, price elasticity, willingness to pay, bundle, bundles, bundling, decoy, price point, fixer un prix, politique de prix, élasticité, offre groupée": "which price do we ask",
  "social media, social network, social networks, organic, organic social, organic reach, engagement, engagement rate, community management, community manager, content calendar, posting, hashtag, viral, linkedin, facebook, réseaux sociaux, réseau social, portée organique, taux d'engagement": "publish without paying",
  "return, returns, return rate, refund, refunds, product returns, free returns, right of withdrawal, retour, retours, taux de retour, remboursement, rembourser, rétractation": "parcels that come back",
  "customer service, customer support, customer care, support, help desk, helpdesk, support ticket, tickets, contact rate, csat, complaint, complaints, chatbot, service client, support client, réclamation, réclamations": "customers write to you",
  "discrepancy, discrepancies, different numbers, numbers do not match, missing conversions, view-through, conversion window, attribution window, source of truth, single source of truth, écart, écarts": "three tools",
  "freemium, free trial, free version, product-led growth, product led growth, plg, activation, activation rate, essai gratuit, version gratuite": "free first",
  "auc, roc auc, roc_auc_score, lift chart, ranking model, model ranking, lead scoring, scoring, propensity, propensity score, churn score, top decile, decile, prioritise, prioritize, score de propension": "who do we call first",
  "recommendation, recommendations, recommender, recommender system, recommendation engine, product recommendation, bought together, frequently bought together, market basket, basket analysis, association rules, cross-sell, cross sell, cross-selling, upsell, vente croisée, recommandation, recommandation de produits": "or only popular",
  "decision tree, decision trees, random forest, random forests, gradient boosting, xgboost, arbre de décision, forêt aléatoire, supervised learning, supervised, recursion, recursive": "then another",
  "cross validation, cross-validation, k-fold, kfold, folds, hyperparameter, validation set, validation croisée": "five exams",
  "arrow function, arrow functions, fat arrow": "ask any question to a list",
  "template literal, template literals, backtick, backticks, string interpolation, interpolation": "a sentence with values inside",
  "ternary, ternary operator, if statement in javascript": "one result or the other",
  "debounce, throttle, race condition, abortcontroller": "ignore answers that come too late",
  "git revert, git reset, git reflog": "undo what is already saved",
  "git switch, git checkout, git stash, git rebase": "two works at the same time",
  "bash, shell, ssh, jupyter, jupyter notebook, notebook, notebooks, vs code, vscode": "first evening",
  "list comprehension, list comprehensions, comprehension, comprehensions": "fairly ranked",
  "left join, anti join, outer join, inner join": "those who never ordered",
  "deep learning, epoch, epochs, underfitting": "early stopping",
  "roc, roc curve, auc, precision recall curve": "by business cost",
  "rest api, rest, endpoint, endpoints, graphql": "what is in this answer",
  "z-index, specificity, css specificity, font, fonts, font size, police, transition, transitions": "your first colours",
  "chain of thought, cot, prompt evaluation, prompt testing": "is the new prompt better",
  "latency, api cost, model price, quantization, gpu": "what does this chat cost",
  "small model, open source model, local model, model routing, router, routing, cascade, fallback, prompt caching, answer cache, semantic cache, cheap model": "small model first",
  "algorithm, algorithms, big o, time complexity, complexity, algorithme, hash map, hash table, slow program, slow script, performance python, optimize code, optimise code": "takes all night",
  "algorithm, algorithms, sorting algorithm, sort key, algorithme": "sort by what you choose",
  "algorithm, algorithms, binary search, bisect, algorithme, recherche dichotomique": "open the book in the middle",
  "recursion, recursive, recursive function, tree structure, nested categories, récursivité": "boxes inside boxes",
  "entonnoir, tunnel de conversion": "where do people leave",
  "formule, formules": "your first formulas",
  "react, reactjs, react.js, jsx, tsx, typescript, component, components, props, usestate, hooks, composant, composants": "react and typescript",
  "pull request, pull requests, code review, merge request, code owner, feature branch, feature branches": "work with a team",
  "flex, flexible box, justify-content, align-items": "flexbox",
  "media query, breakpoint, breakpoints, mobile first, mobile-first": "media queries",
  "contrast, wcag, colour contrast, color contrast": "hover, focus, sold out",
  "async, asynchronous, race condition, race conditions": "too late",
  "referral, referrals, refer a friend, word of mouth, viral, virality, viral coefficient, k-factor, parrainage, ambassador, ambassadors": "customers who bring customers",
  "b2b, lead, leads, lead generation, lead scoring, mql, sales pipeline, sales funnel, win rate, quotation, prospect, prospects, sales team, devis, abm, account based marketing, account-based marketing, demand generation, demand gen, webinar, webinars, white paper, white papers, sales enablement": "contact to a contract",
  "influencer, influencers, influencer marketing, content creator, ugc, sponsored post, tiktok, instagram, youtube, followers, affiliate, affiliation, commission": "creator",
  "abandoned cart, abandoned carts, cart abandonment, checkout, checkout rate, basket abandonment, cart recovery, panier abandonné, paniers abandonnés": "nobody pays",
  "upsell, upselling, cross sell, cross selling, bundle": "bigger basket",
  "keyword research, keyword, keywords, search intent, intent, user intent, mots clés, mot clé, intention de recherche": "what they want",
  "bayes, bayes theorem, bayesian, false alarm, false alarms, false positives, false negative, false negatives, fraud detection, ai detector, precision and recall": "the alarm that is usually wrong",
  "marketplace, marketplaces, sell on amazon, amazon seller, sell on etsy, etsy, reseller, resellers, wholesale, wholesaler, retailer, distributor, distribution, b2b shop, place de marché, revendeur, cannibalisation, cannibalization": "sell through somebody else",
  "brand awareness, awareness, brand campaign, brand advertising, branding campaign, reach, frequency, reach and frequency, media plan, media planning, radio, television, tv, poster, posters, billboard, billboards, outdoor advertising, notoriété, meta ads, facebook ads, instagram ads, linkedin ads, social ads, paid social, out of home, ooh, billboard, billboards, sponsoring, sponsorship, trade show, trade shows, brand lift, ad fatigue, creative fatigue, affichage, salon": "be known by people",
  "hiring, recruiting, recruitment, recruit, job interview, structured interview, onboarding, salary cost, payroll, headcount, recruter, embauche, embaucher, recrutement, entretien d'embauche, delegation, delegate, délégation": "hire someone",
  "benchmark, benchmarks, benchmarking, market share, industry average, sector average, competitor, competitors, competitive analysis, competition, simpson, simpson's paradox, part de marché, concurrent, concurrence": "compare yourself with the others",
  "brief, creative brief, agency brief, choose an agency, freelance, freelancer, contract, contracts, supplier contract, in-house, outsourcing, negotiation, prestataire, procurement, rfp, tender, call for tenders, appel d'offres, agence": "work with an agency",
  "sql index, create index, slow query, slow queries, query plan, explain query plan, database performance, optimize sql, full table scan": "report that reads everything",
  "crisis, crisis communication, crisis management, product recall, recall, bad buzz, emergency, rappel de produit, communication de crise": "lamp that gets too hot",
  "update set, sql update, sql delete, delete from, commit, rollback, insert into, update without where": "214 rows changed",
  "gdpr, rgpd, right to be forgotten, right to erasure, delete personal data, personal data, anonymize, anonymise, droit à l'oubli": "a customer asks to be forgotten",
  "request a quote, quote form, lead form, lead generation page, b2b page, social proof, testimonial, testimonials, landing page b2b, devis": "asks for a quote",
  "terminal, command line, command prompt, shell, pip, venv, virtual environment, requirements.txt, install python, vs code, vscode, module not found, modulenotfounderror": "the first evening on your own",
  "backlink, backlinks, inbound link, inbound links, link building, linkbuilding, netlinking, referring domain, referring domains, domain authority, nofollow, off-page seo, broken links": "a page that is gone",
  "cannibalisation, cannibalization, keyword cannibalisation, keyword cannibalization": "two pages, one search",
  "agent, agents, ai agent, ai agents, agentic, tool use, function calling, mcp": "looks by itself",
  "ebit, amortization, amortissement, depreciation, operating income, excédent brut d'exploitation, ebe": "ebitda",
  "working capital requirement, bfr, besoin en fonds de roulement, cash conversion cycle, accounts receivable, payment terms": "working capital",
  "interview, interviews, customer interview, customer interviews, user research, ux research, usability, usability test, usability testing, user test, user testing, ux, qualitative research, focus group, entretien client, test utilisateur": "talk to ten customers",
  "cte, ctes, common table expression, subquery, subqueries, nested query, with clause, sous requête": "average order",
  "semicolon, point virgule, export excel, french csv, bom, utf-8-sig, delimiter, decimal comma": "french spreadsheet",
  "read a file, open a file, text file, lire un fichier, read csv file, csv dictreader": "file line by line",
  "unit test, unit tests, test suite, tdd, pytest, tester son code, integration test, integration tests, test driven, test driven development, tdd, mock, mocks, jest, vitest": "tests that catch bugs",
  "cta, call to action, call to actions, appel à l'action": "advert arrives",
  "web scraping, scraping, scrape, scraper": "saved html",
  "monte carlo, monte carlo simulation": "simulation",
  "uplift": "incrementality",
  "margin of error, marge d'erreur": "confidence interval",
  "index match, index equiv": "vlookup",
  "context window, memory of the model": "what it forgets",
  "await, async await, xhr, ajax, fetch api, promise, promises": "say what is happening",
  "ga4, google analytics, analytics tool, tag manager, gtm, event tracking, tracking plan, matomo": "record what really happened",
  "power bi, looker, looker studio, data studio, metabase": "dashboard",
  "alt, alt text, alt attribute, alternative text, texte alternatif": "picture, and its words",
  "xss, cross site scripting, cross-site scripting, html injection, code injection, escaping, escape html, sanitize": "wants to be code",
  "tam, sam, som, tam sam som, addressable market, market sizing, market potential, taille de marché, étude de marché, market study": "market size",
  "satisfaction, customer satisfaction, satisfaction score, net promoter score, csat, questionnaire, feedback, poll": "nps",
  "robots txt, robots, robots.txt, crawl, crawler, googlebot, disallow, indexing, noindex, not indexed, technical seo": "disappeared from google",
  "sitemap, sitemaps, sitemap xml, sitemap.xml": "list that you give to search engines",
  "landing page, landing pages, landing, advert page, conversion page, conversion rate optimization, cro, lp": "advert arrives",
  "emailing, mailing, email marketing, e mail marketing": "newsletter",
  "coupon, coupons, promo code, voucher": "discount",
  "cpa, cost per acquisition": "cac",
  // French, for learners who know the idea before its English name.
  "moyenne, moyennes": "average",
  "médiane": "median",
  "écart type": "standard deviation",
  "marge, marges, marge brute": "margin",
  "chiffre d'affaires, ventes": "revenue",
  "bénéfice, bénéfices, résultat": "profit",
  "coût, coûts, coût fixe, charges": "cost",
  "seuil de rentabilité, point mort": "break-even",
  "transporteur, shipping company, monthly fee, abonnement ou à la pièce": "which carrier",
  "trésorerie": "cash",
  "prévision, prévisions": "forecast",
  "pourcentage, pourcentages": "percentage",
  "tva": "vat",
  "client, clients": "customer",
  "commande, commandes": "order",
  "livraison": "delivery",
  "publicité, pub": "advertising",
  "taux de conversion": "conversion rate",
  "panier moyen": "aov",
  "fidélisation": "retention",
  "tableur, feuille de calcul": "spreadsheet",
  "recherchev, recherchex": "vlookup",
  "supprespace, stxt, gauche, nettoyer, nettoyage, utm, data quality, data cleaning, clean data, nettoyage": "clean the names",
  "somme.si": "sumif",
  "graphique, graphiques, courbe": "chart",
  "tableau, tableaux": "table",
  "boucle, boucles": "loop",
  "liste, listes": "list",
  "dictionnaire, dictionnaires": "dictionary",
  "fonction, fonctions": "function",
  "fichier, fichiers": "file",
  "erreur, erreurs": "error",
  "trier": "sort",
  "filtrer": "filter",
  "star schema, dimension, dimensions, fact table, dimension table, data warehouse, warehouse, data model, data modeling, data modelling, slowly changing dimension, scd, data lake, analytics engineer, schéma en étoile, entrepôt de données": "changed shelf",
  "base de données, bigquery, data warehouse, warehouse, snowflake, redshift, dbt, etl, elt, postgres, postgresql, mysql": "sql",
  "jointure, jointures": "join",
  "chaîne, chaîne de caractères, texte": "text",
  "lien, liens": "link",
  "image de produit, photographie": "picture",
  "couleur, couleurs": "colour",
  "bouton, boutons": "button",
  "formulaire, formulaires": "form",
  "titre, titres": "title",
  "clavier": "keyboard",
  "accessibilité": "screen reader",
  "serveur": "server",
  "mot de passe, mots de passe": "api keys",
  "hasard, probabilité, probabilités": "probability",
  "intervalle de confiance": "confidence interval",
  "ia, intelligence artificielle, modèle de langage": "language model",
  "apprentissage automatique": "predict",
  "débutant, débuter, commencer": "your first",
  "sauvegarde, sauvegarder": "backup",
  "données personnelles, vie privée, sécurité, sécurité des données": "private",
  "expression régulière, expressions régulières": "patterns",
  "menu déroulant": "menu",
  "mode sombre, thème sombre": "theme",
  "rupture, rupture de stock": "stock",
  "somme": "total",
  "écart": "variance",
  "fusion, conflit": "conflict",
  "branche, branches": "branch",
}).flatMap(([typed, found]) => typed.split(", ").map((word) => [searchNormalize(word), found]));
export const SYNONYMS = Object.freeze(Object.fromEntries(NAMES));
// One word can lead to two subjects: “hosting” to the move of a site, and to the
// check before it goes online. Both are looked for: the last line does not hide the first.
const OTHER_NAMES = new Map();
for (const [typed, found] of NAMES) OTHER_NAMES.set(typed, [...new Set([...(OTHER_NAMES.get(typed) ?? []), found])]);

export function searchEntry(entry, order = 0) {
  const { lesson = "", ...shown } = entry;
  const titleN = searchNormalize(entry.title);
  return { ...shown, order, titleN, titleC: titleN.replace(/ /g, ""), hayN: searchNormalize([entry.title, entry.subtitle, entry.keywords, entry.category].filter(Boolean).join(" ")), lesson, lessonN: null };
}

// Finds the letters of a word or phrase from the start of a word, whatever the
// spaces: “breakeven”, “break even” and “break-even” are one question.
// Letters that jump over a space must end with a word: “api” is not “a picture”.
// “tests” also finds “test”.
function finder(question) {
  const asked = question.length > 3 ? question.replace(/([^s])s$/, "$1") : question;
  const letters = [...asked.replace(/ /g, "")].join(" ?");
  const text = `(?:${asked}|${letters}s?(?: |$))`;
  return { first: new RegExp(`^${text}`), start: new RegExp(`(?:^| )${text}`), whole: new RegExp(`(?:^| )${letters}s?(?: |$)`) };
}
const WEIGHT = { lesson: 8, formula: 7, python: 6, atlas: 5, "atlas-js": 4, mission: 3, word: 2, page: 1 };

function search(entries, query) {
  const compact = searchCompact(query);
  if (!compact) return new Map();
  const asked = searchNormalize(query), phrase = finder(asked);
  const kept = asked.split(" ").filter((word) => !SMALL.has(word));
  const words = kept.some((word) => word.length === 1) ? [] : kept.map(finder); // “b test” is not any test
  const found = new Map(), inside = new Map();
  for (const entry of entries) {
    let score;
    if (entry.titleC === compact) score = 1000;
    else if (phrase.first.test(entry.titleN)) score = phrase.whole.test(entry.titleN) ? 800 : 610; // “margin” before “marginal”
    else if (phrase.start.test(entry.titleN)) score = 600;
    else if (phrase.start.test(entry.hayN)) score = 300;
    else if (words.length && words.every((word) => word.start.test(entry.hayN))) score = 200;
    else {
      // In the middle of a word: only when nothing better exists.
      if (compact.length > 3 && entry.hayN.replace(/ /g, "").includes(compact)) inside.set(entry, 20 + (WEIGHT[entry.kind] ?? 0));
      continue;
    }
    if (phrase.whole.test(entry.titleN)) score += 60;
    else if (phrase.whole.test(entry.hayN)) score += 30;
    else if (words.length && words.every((word) => word.whole.test(entry.titleN))) score += 60;
    const at = entry.hayN.replace(/ /g, "").indexOf(compact);
    if (at >= 0) score += Math.max(0, 40 - Math.min(40, Math.floor(at / 8)));
    score += WEIGHT[entry.kind] ?? 0;
    // An explanation comes first for its own name only: activities before texts.
    if (entry.kind === "note" && entry.titleC !== compact && score < 1000) score -= 150;
    found.set(entry, score);
  }
  return found.size ? found : inside;
}

const FEW = 5;
// { results, also }: the entries from best to worst, and the other names that
// were looked for as well, if any.
export function searchAcademy(entries, query) {
  const scores = search(entries, query);
  const asked = searchNormalize(query);
  const bare = asked.split(" ").filter((word) => !SMALL.has(word)).join(" ");
  const used = [];
  for (const other of OTHER_NAMES.get(asked) ?? OTHER_NAMES.get(bare) ?? [])
    for (const [entry, score] of search(entries, other)) {
      const mine = score * 0.35;
      if (mine <= (scores.get(entry) ?? 0)) continue;
      scores.set(entry, mine);
      if (!used.includes(other)) used.push(other);
    }
  const also = used.length ? used.join("”, “") : null;
  // Last chance: the words of the lessons themselves.
  if (scores.size < FEW && searchCompact(query).length > 2) {
    const phrase = finder(asked);
    for (const entry of entries) {
      if (!entry.lesson || scores.has(entry)) continue;
      entry.lessonN ??= searchNormalize(entry.lesson);
      if (phrase.start.test(entry.lessonN)) scores.set(entry, phrase.whole.test(entry.lessonN) ? 15 : 10);
    }
  }
  return { results: [...scores].sort((a, b) => b[1] - a[1] || a[0].order - b[0].order).map(([entry]) => entry), also };
}
