/**
 * Les mondes : chaque matière est découpée en sections thématiques, comme
 * les « sections » de Duolingo. Un monde a son nom, sa couleur, son emblème ;
 * le parcours change de visage à chaque monde. Les unités gardent leur ordre
 * (units.ts) : un monde n'est qu'un regroupement d'unités consécutives.
 */

import type { SubjectId } from '@/game';

import { EXTRA_UNIT_WORLDS } from './extra';

export type WorldText = string;

export interface World {
  id: string;
  subjectId: SubjectId;
  /** Numéro dans la matière, à partir de 1. */
  index: number;
  emoji: string;
  color: string;
  title: WorldText;
  subtitle: WorldText;
  unitIds: readonly string[];
}

const w = (
  subjectId: SubjectId,
  index: number,
  emoji: string,
  color: string,
  title: WorldText,
  subtitle: WorldText,
  unitIds: string[],
): World => ({ id: `${subjectId}-w${index}`, subjectId, index, emoji, color, title, subtitle, unitIds });

const BASE_WORLDS: World[] = [
  // ------------------------------------------------------------- Marketing
  // Les fondamentaux (1.5, units.extra.json) ouvrent le chemin : mix, STP, marché, prix, distribution, études.
  w('marketing', 1, '🌱', '#E8562B', 'First steps', 'The mix, targeting, pricing and the funnel', [
    'mkt-mix-1',
    'mkt-stp-1',
    'mkt-market-1',
    'mkt-price-1',
    'mkt-dist-1',
    'mkt-research-1',
    'mkt-bases-1',
    'mkt-bases-2',
  ]),
  w('marketing', 2, '🔍', '#D9480F', 'SEO', 'Getting found on Google', ['mkt-seo-1', 'mkt-seo-2', 'mkt-seo-3', 'mkt-seo-4', 'mkt-seo-5', 'mkt-seo-6']),
  w('marketing', 3, '🤖', '#B5179E', 'GEO', 'Getting cited by AI', ['mkt-geo-1', 'mkt-geo-2', 'mkt-case-2']),
  w('marketing', 4, '📣', '#B45309', 'Advertising', 'Buying traffic without wasting it', ['mkt-paid-1', 'mkt-paid-2', 'mkt-paid-3', 'mkt-paid-4']),
  w('marketing', 5, '📊', '#0891B2', 'Analytics', 'Measuring and attributing', ['mkt-analytics-1', 'mkt-analytics-2', 'mkt-analytics-3', 'mkt-analytics-4', 'mkt-case-3']),
  w('marketing', 6, '✍️', '#16A34A', 'Conversion and content', 'Pages, emails, social', ['mkt-cro-1', 'mkt-cro-2', 'mkt-content-1', 'mkt-email-1', 'mkt-social-1']),
  w('marketing', 7, '🚀', '#7C3AED', 'Growth and strategy', 'From product to market', ['mkt-growth-1', 'mkt-growth-2', 'mkt-growth-3', 'mkt-strategy-1', 'mkt-strategy-2', 'mkt-strategy-3', 'mkt-case-1']),
  w('marketing', 8, '💌', '#DB2777', 'Customer relationship', 'CRM, automation, e-commerce', []),
  w('marketing', 9, '🎬', '#9333EA', 'Brand and influence', 'Brand, psychology, copy, creators', []),
  // 1.5 : le droit français du marketing, puis le pilotage (média, budget, go-to-market).
  w('marketing', 10, '⚖️', '#475569', 'Marketing law in France', 'Consent, advertising rules, accessibility', []),
  w('marketing', 11, '🧭', '#0F766E', 'Leading marketing', 'Media, budgets, finance, agencies, go-to-market', []),
  // 1.6 : la grande distribution, le retail media et le social commerce, les relations presse.
  w('marketing', 12, '🛒', '#B45309', 'Retail, commerce and press', 'Trade marketing, retail media, PR and crisis', []),

  // -------------------------------------------------------------------- IA
  w('ia', 1, '🧠', '#7C3AED', 'Discovering AI', 'The words, the history, the players', ['ia-start-1', 'ia-1', 'ia-hist-1', 'ia-2', 'ia-9']),
  w('ia', 2, '⚙️', '#2563EB', 'Inside the machine', 'How an LLM reads and answers', ['ia-4', 'ia-llm-2', 'ia-3', 'ia-prompt-2']),
  w('ia', 3, '🏗️', '#0F766E', 'Building', 'RAG, data, training, vision', ['ia-5', 'ia-data-1', 'ia-6', 'ia-train-2', 'ia-8']),
  w('ia', 4, '⚖️', '#DC2626', 'Responsibility', 'Safety, law, marketing uses', ['ia-7', 'ia-reg-1', 'ia-mkt-1', 'ia-case-1']),
  w('ia', 5, '🧰', '#0891B2', 'Everyday AI', 'Tools, images, automations', []),
  // De vibe coder à ingénieur agentique : API, outils, contexte, agents de code, evals, sécurité.
  w('ia', 6, '🛠️', '#4338CA', 'Agentic engineering', 'APIs, tools, context, coding agents, evals', ['ia-agents-1']),
  // Les chapitres experts : les décisions d'un responsable IA.
  w('ia', 7, '🧭', '#0F766E', 'Leading AI projects', 'Value, choices, production, proof, governance', []),

  // ---------------------------------------------------------------- Python
  // Les unités « premiers pas » (units.extra.json) ouvrent le chemin, avant py-1.
  w('python', 1, '🐣', '#2563EB', 'Getting started', 'First lines, variables, decisions, loops, functions, terminal', [
    'py-start-1',
    'py-start-2',
    'py-start-3',
    'py-start-4',
    'py-start-5',
    'py-1',
    'py-2',
    'py-concepts-1',
    'py-3',
  ]),
  w('python', 2, '🧱', '#0891B2', 'Structures', 'Lists, dictionaries, text', ['py-4', 'py-concepts-2', 'py-5', 'py-6']),
  // 1.7.26 : le chapitre « erreurs » (units.extra.json, py-err-1 à 4) ouvre ce monde.
  w('python', 3, '🛠️', '#A16207', 'Errors and good code', 'Reading and handling errors, operators, practices', [
    'py-err-1',
    'py-err-2',
    'py-err-3',
    'py-err-4',
    'py-7',
    'py-8',
    'py-pratiques-1',
    'py-outils-1',
  ]),
  w('python', 4, '📈', '#16A34A', 'Data', 'Pandas from A to Z', ['py-9', 'py-10', 'py-11', 'py-data-1']),
  w('python', 5, '🌐', '#7C3AED', 'Python and the web', 'Requests, files, APIs, automation', ['py-12', 'py-13', 'py-web-1', 'py-http-1', 'py-case-1']),
  // Les chapitres experts : les décisions d'un développeur expérimenté.
  w('python', 6, '🏗️', '#B45309', 'Expert Python', 'Speed, internals, design, data, production', []),

  // ------------------------------------------------------------------ HTML
  // Les unités « premiers pas » (units.extra.json) ouvrent le chemin, avant web-1.
  w('html', 1, '🧩', '#C2410C', 'The basics', 'First tags, links, images, page skeleton, the web', [
    'html-start-1',
    'html-start-2',
    'html-start-3',
    'web-1',
    'web-2',
  ]),
  w('html', 2, '🔎', '#DB2777', 'Pro HTML', 'Semantics, SEO, tracking', ['web-html-2', 'web-mkt-1']),
  // Les chapitres experts : choisir un élément, guider le focus, ne rien perdre.
  w('html', 3, '🏗️', '#B45309', 'Expert HTML', 'Usable by everyone, forms that lose nothing', []),

  // ------------------------------------------------------------------- CSS
  // Les unités « premiers pas » (1.4, units.extra.json) ouvrent le chemin, avant web-3.
  w('css', 1, '🎨', '#0369A1', 'The basics', 'First rules, colors, classes, boxes, flexbox', ['css-start-1', 'css-start-2', 'css-start-3', 'css-start-4', 'web-3']),
  w('css', 2, '📐', '#7C3AED', 'Layout and style', 'Responsive, colors, animations', ['web-css-2', 'web-css-3']),
  w('css', 3, '🧪', '#16A34A', 'Pro CSS', 'Typography, transforms, organization', []),
  // Les chapitres experts : diagnostiquer une page et décider.
  w('css', 4, '🏗️', '#B45309', 'Expert CSS', 'Diagnosis, real sizes, layers, decisions', []),

  // ------------------------------------------------------------ JavaScript
  w('js', 1, '⚡', '#B45309', 'The basics', 'First lines, variables, conditions, loops, functions, DOM', [
    'js-start-1',
    'js-start-2',
    'js-start-3',
    'js-start-4',
    'js-start-5',
    'js-start-6',
    'web-4',
    'web-js-2',
  ]),
  w('js', 2, '🛠️', '#0F766E', 'Tools', 'Git, Node, TypeScript, HTTP APIs', ['web-5']),
  w('js', 3, '🚀', '#16A34A', 'In production', 'Performance, deployment, case studies', ['web-6', 'web-7', 'js-deploy-1', 'web-case-1']),
  // Les chapitres experts : expliquer l'ordre, la mémoire, l'état, la mise en production.
  w('js', 4, '🏗️', '#B45309', 'Expert JavaScript', 'What the code really does, and how to decide', []),

  // ------------------------------------------------------- Sécurité web (facultatif)
  w('secu', 1, '🔐', '#475569', 'The basics', 'Scams, HTTPS, passwords, sessions', []),
  w('secu', 2, '🕷️', '#B91C1C', 'Classic attacks', 'Injection, XSS, access control, files', []),
  w('secu', 3, '🧯', '#0F766E', 'Protecting a project', 'Encryption, secrets, cloud, OWASP, AI, incidents', []),
  // Les chapitres experts : juger une attaque, choisir une défense, prouver qu'elle tient.
  w('secu', 4, '🎯', '#6D28D9', 'Expert security', 'Think like an attacker, and decide what to protect first', []),
];

// Les unités rédigées en JSON rejoignent le monde qu'elles déclarent, à la suite.
for (const extra of EXTRA_UNIT_WORLDS) {
  const world = BASE_WORLDS.find((wd) => wd.id === extra.world);
  if (world && !world.unitIds.includes(extra.id)) (world.unitIds as string[]).push(extra.id);
}

export const WORLDS: readonly World[] = BASE_WORLDS;

export const WORLD_BY_UNIT: ReadonlyMap<string, World> = new Map(WORLDS.flatMap((wd) => wd.unitIds.map((u) => [u, wd] as const)));

export function worldsOf(subjectId: string): World[] {
  return WORLDS.filter((wd) => wd.subjectId === subjectId);
}

/** Un monde est terminé quand toutes ses unités ont au moins `threshold` couronnes (jamais s'il est vide). */
export function isWorldComplete(world: World, traits: Record<string, number>, threshold: number): boolean {
  return world.unitIds.length > 0 && world.unitIds.every((id) => (traits[id] ?? 0) >= threshold);
}

export function worldProgress(world: World, traits: Record<string, number>, threshold: number): number {
  return world.unitIds.filter((id) => (traits[id] ?? 0) >= threshold).length;
}
