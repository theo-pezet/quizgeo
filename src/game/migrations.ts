/**
 * Migration de la progression persistée. Le schéma s'enrichit (énergie,
 * gemmes, quêtes, ligue, boost) sans jamais perdre ce que l'utilisateur a
 * gagné : chaque champ manquant prend sa valeur par défaut, les champs
 * connus sont conservés tels quels.
 */

import addedKeysV1_5 from './data/added-keys-v1.5.json';
import addedKeysV1_8 from './data/added-keys-v1.8.json';
import addedKeysAcronyms from './data/added-keys-acronyms.json';
import addedKeysGeo from './data/added-keys-geo.json';
import addedKeysIa from './data/added-keys-ia.json';
import addedKeysMarketing from './data/added-keys-marketing.json';
import addedKeysNews2027 from './data/added-keys-news-2027.json';
import addedKeysPython from './data/added-keys-python.json';
import addedKeysRepair from './data/added-keys-repair.json';
import addedKeysSeo from './data/added-keys-seo.json';
import addedKeysSecu from './data/added-keys-secu.json';
import addedKeysWeb from './data/added-keys-web.json';
import codeKeysV1_1 from './data/code-keys-v1.1.json';
import mergedCards from './data/merged-cards-marketing.json';
import movedKeysV1_8 from './data/moved-keys-v1.8.json';
import movedKeysIa from './data/moved-keys-ia.json';
import movedKeysMarketing from './data/moved-keys-marketing.json';
import movedKeysPython from './data/moved-keys-python.json';
import movedKeysSeo from './data/moved-keys-seo.json';
import movedKeysWeb from './data/moved-keys-web.json';
import { STREAK_CAP } from './review';
import { emptyProgress, emptyQuestionProgress, type Progress } from './types';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Fusion superficielle par section : les objets connus sont complétés, pas remplacés. */
export function migrateProgress(raw: unknown): Progress {
  const base = emptyProgress();
  if (!isObject(raw)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base) as (keyof Progress)[]) {
    const incoming = raw[key];
    if (incoming === undefined) continue;
    const template = base[key];
    if (isObject(template) && isObject(incoming)) {
      out[key] = { ...template, ...incoming };
    } else if (typeof template === typeof incoming) {
      out[key] = incoming;
    }
  }
  out.schemaVersion = 1;
  return out as unknown as Progress;
}

// ---------------------------------------------------------------------------
// v3 (Skilltrail 1.1) : les exercices « lis le code » ajoutés aux unités
// Python et Web existantes.
// ---------------------------------------------------------------------------

/**
 * Les clés des 529 exercices ajoutés en 1.1 à des unités qui existaient déjà,
 * par unité. Liste FIGÉE (tirée de src/data/code.extra.json à la sortie de la
 * 1.1.1) : un ajout futur ne doit pas rejouer cette migration, il aura la
 * sienne. Toute clé d'exercice commence par « <unitId>: ».
 */
export const CODE_KEYS_V1_1: Readonly<Record<string, readonly string[]>> = codeKeysV1_1;

/**
 * v4 (1.5) : les exercices écrits ajoutés en 1.4.3 et 1.5 à des unités qui
 * existaient en 1.4.2 (liste FIGÉE à la sortie). Même traitement que la v3 :
 * une unité acquise garde ses couronnes.
 */
export const ADDED_KEYS_V1_5: Readonly<Record<string, readonly string[]>> = addedKeysV1_5;

/** v6 (1.8) : les exercices ajoutés au chapitre local SEO (liste FIGÉE à la sortie). */
export const ADDED_KEYS_V1_8: Readonly<Record<string, readonly string[]>> = addedKeysV1_8;

/**
 * v6 (1.8) : « Local SEO and ASO » devient quatre chapitres. Les exercices
 * partis dans un autre chapitre, ancienne clé → nouvelle clé (liste FIGÉE).
 */
export const MOVED_KEYS_V1_8: Readonly<Record<string, string>> = movedKeysV1_8;

/**
 * v7 : les six chapitres SEO sont réécrits, leurs cartes changent de chapitre
 * ou de sens de question. Listes FIGÉES. Les clés ajoutées comprennent les
 * clés d'arrivée des questions déplacées.
 */
export const ADDED_KEYS_SEO: Readonly<Record<string, readonly string[]>> = addedKeysSeo;
export const MOVED_KEYS_SEO: Readonly<Record<string, string>> = movedKeysSeo;

/** v8 : les exercices ajoutés au chapitre GEO (liste FIGÉE à la sortie). */
export const ADDED_KEYS_GEO: Readonly<Record<string, readonly string[]>> = addedKeysGeo;

/** v9 : les autres chapitres de marketing, réécrits (mêmes règles que la v7 ; listes FIGÉES à la sortie). */
export const ADDED_KEYS_MARKETING: Readonly<Record<string, readonly string[]>> = addedKeysMarketing;
export const MOVED_KEYS_MARKETING: Readonly<Record<string, string>> = movedKeysMarketing;

/** v10 : les chapitres d'IA, réécrits (mêmes règles que la v7 ; listes FIGÉES à la sortie). */
export const ADDED_KEYS_IA: Readonly<Record<string, readonly string[]>> = addedKeysIa;
export const MOVED_KEYS_IA: Readonly<Record<string, string>> = movedKeysIa;

/** v11 : les chapitres de Python, réécrits (mêmes règles que la v7 ; listes FIGÉES à la sortie). */
export const ADDED_KEYS_PYTHON: Readonly<Record<string, readonly string[]>> = addedKeysPython;
export const MOVED_KEYS_PYTHON: Readonly<Record<string, string>> = movedKeysPython;

/** v12 : les chapitres HTML, CSS et JavaScript, réécrits (mêmes règles que la v7 ; listes FIGÉES à la sortie). */
export const ADDED_KEYS_WEB: Readonly<Record<string, readonly string[]>> = addedKeysWeb;
export const MOVED_KEYS_WEB: Readonly<Record<string, string>> = movedKeysWeb;

/** v13 : la sécurité, complétée (liste FIGÉE à la sortie). Aucune question n'y a changé de clé. */
export const ADDED_KEYS_SECU: Readonly<Record<string, readonly string[]>> = addedKeysSecu;

/** v15 : les sujets manquants du marketing (liste FIGÉE à la sortie). */
export const ADDED_KEYS_REPAIR: Readonly<Record<string, readonly string[]>> = addedKeysRepair;

/** v15 : les cartes en double retirées du Deck, ancienne carte → carte gardée (liste FIGÉE à la sortie). */
export const MERGED_CARDS: Readonly<Record<string, string>> = mergedCards;

/** v16 : les cartes AEO, LLMO et AIO, CRO et SXO (liste FIGÉE à la sortie). */
export const ADDED_KEYS_ACRONYMS: Readonly<Record<string, readonly string[]>> = addedKeysAcronyms;

/** v17 : les cartes d'actualité de janvier 2027 (liste FIGÉE à la sortie). */
export const ADDED_KEYS_NEWS_2027: Readonly<Record<string, readonly string[]>> = addedKeysNews2027;

/** La mémoire d'une carte en double passe à la carte gardée, si celle-ci n'a encore rien. */
export function mergeCards(progress: Progress, merged: Readonly<Record<string, string>>): Progress {
  const from = Object.keys(merged).filter((id) => progress.cards[id] !== undefined);
  if (from.length === 0) return progress;
  const cards = { ...progress.cards };
  for (const id of from) {
    cards[merged[id]] ??= { ...cards[id], id: merged[id] };
    delete cards[id];
  }
  return { ...progress, cards };
}

/** Ce que l'apprenant sait d'un exercice suit l'exercice quand il change de chapitre. */
export function moveQuestionKeys(progress: Progress, moved: Readonly<Record<string, string>>): Progress {
  const from = Object.keys(moved).filter((key) => progress.questions[key] !== undefined);
  if (from.length === 0) return progress;
  const questions = { ...progress.questions };
  for (const key of from) {
    const to = moved[key];
    questions[to] ??= { ...questions[key], key: to };
    delete questions[key];
  }
  return { ...progress, questions };
}

/**
 * Hérite le niveau d'une unité sur les exercices qui lui ont été ajoutés.
 *
 * Les couronnes d'une unité sont fixées par le streak MINIMAL de ses
 * exercices : sans cette migration, un exercice jamais vu (streak 0) ramène
 * toute unité terminée en 1.0 à 1 couronne. Pour chaque unité déjà acquise
 * (première couronne latchée) dont les anciens exercices ont tous un streak
 * d'au moins 1, chaque exercice ajouté ABSENT de la progression reçoit le
 * streak minimal de ces anciens exercices et leur date la plus récente :
 * l'unité garde exactement ses couronnes.
 *
 * Ne touche jamais une entrée existante (un joueur de la 1.1 garde ses vraies
 * réponses) et ne fait donc jamais baisser une couronne. Pure et idempotente.
 */
export function grandfatherNewExercises(
  progress: Progress,
  added: Readonly<Record<string, readonly string[]>>,
): Progress {
  const questions = { ...progress.questions };
  let changed = false;
  for (const [unitId, keys] of Object.entries(added)) {
    if (progress.units[unitId]?.firstTraitEarned !== true) continue;
    const addedKeys = new Set(keys);
    const prefix = `${unitId}:`;
    // Entrées illisibles (cache abîmé) : ignorées, jamais recopiées.
    const old = Object.entries(progress.questions)
      .filter(([key, q]) => key.startsWith(prefix) && !addedKeys.has(key) && isObject(q) && Number.isFinite(q.streak))
      .map(([, q]) => q);
    if (old.length === 0) continue;
    const streak = Math.min(...old.map((q) => q.streak));
    if (streak < 1) continue;
    let lastSeenAt: string | null = null;
    for (const q of old) {
      if (typeof q.lastSeenAt === 'string' && (lastSeenAt === null || q.lastSeenAt > lastSeenAt)) lastSeenAt = q.lastSeenAt;
    }
    for (const key of keys) {
      if (questions[key] !== undefined) continue;
      questions[key] = { ...emptyQuestionProgress(key), seen: 1, correct: 1, streak, lastAnswerCorrect: true, lastSeenAt };
      changed = true;
    }
  }
  return changed ? { ...progress, questions } : progress;
}

/**
 * v14 : les couronnes 4 et 5 demandent un cran de streak de plus (rappel
 * espacé). Les questions déjà à ce niveau montent d'un cran : aucune couronne
 * acquise ne se perd.
 */
export function keepCrownsV14(progress: Progress): Progress {
  const questions = { ...progress.questions };
  for (const [key, q] of Object.entries(questions)) {
    if (isObject(q) && q.streak >= 3) questions[key] = { ...q, streak: Math.min(q.streak + 1, STREAK_CAP) };
  }
  return { ...progress, questions };
}

/**
 * Migration d'une progression persistée en version `fromVersion` (celle du
 * store) vers la version courante. Les champs manquants sont toujours
 * complétés ; les transformations datées ne s'appliquent qu'une fois.
 */
export function migratePersistedProgress(raw: unknown, fromVersion: number): Progress {
  let progress = migrateProgress(raw);
  if (fromVersion < 3) progress = grandfatherNewExercises(progress, CODE_KEYS_V1_1);
  if (fromVersion < 4) progress = grandfatherNewExercises(progress, ADDED_KEYS_V1_5);
  // v5 (1.7) : l'objectif par défaut passe de 1 h 30 à 1 h ; un objectif choisi autrement est gardé.
  if (fromVersion < 5 && progress.study.goalMinutes === 90) progress = { ...progress, study: { ...progress.study, goalMinutes: 60 } };
  if (fromVersion < 6) progress = grandfatherNewExercises(moveQuestionKeys(progress, MOVED_KEYS_V1_8), ADDED_KEYS_V1_8);
  // Dans cet ordre : le niveau d'un chapitre acquis se lit sur ses anciennes questions, avant qu'elles partent.
  if (fromVersion < 7) progress = moveQuestionKeys(grandfatherNewExercises(progress, ADDED_KEYS_SEO), MOVED_KEYS_SEO);
  if (fromVersion < 8) progress = grandfatherNewExercises(progress, ADDED_KEYS_GEO);
  if (fromVersion < 9) progress = moveQuestionKeys(grandfatherNewExercises(progress, ADDED_KEYS_MARKETING), MOVED_KEYS_MARKETING);
  if (fromVersion < 10) progress = moveQuestionKeys(grandfatherNewExercises(progress, ADDED_KEYS_IA), MOVED_KEYS_IA);
  if (fromVersion < 11) progress = moveQuestionKeys(grandfatherNewExercises(progress, ADDED_KEYS_PYTHON), MOVED_KEYS_PYTHON);
  if (fromVersion < 12) progress = moveQuestionKeys(grandfatherNewExercises(progress, ADDED_KEYS_WEB), MOVED_KEYS_WEB);
  if (fromVersion < 13) progress = grandfatherNewExercises(progress, ADDED_KEYS_SECU);
  if (fromVersion < 14) progress = keepCrownsV14(progress);
  if (fromVersion < 15) progress = mergeCards(grandfatherNewExercises(progress, ADDED_KEYS_REPAIR), MERGED_CARDS);
  if (fromVersion < 16) progress = grandfatherNewExercises(progress, ADDED_KEYS_ACRONYMS);
  if (fromVersion < 17) progress = grandfatherNewExercises(progress, ADDED_KEYS_NEWS_2027);
  return progress;
}
