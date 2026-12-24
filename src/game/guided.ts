/**
 * La séance guidée : une suite de blocs courts, enchaînés par l'appli, qui
 * remplit l'objectif du jour en minutes.
 *
 * Ordre fixe, du plus exigeant au plus léger pour la tête fraîche :
 * deck (rappel actif), erreurs à revoir, duels de notions confondues, puis
 * des leçons jusqu'à l'objectif. Les trois premiers sont plafonnés par JOUR :
 * au-delà, la fatigue fait cliquer sans lire, ce qui n'apprend rien.
 *
 * Les révisions se dosent sur l'objectif (guidedCaps) : la moitié du temps au
 * plus, pour qu'il reste toujours de quoi avancer. Et si le temps restant ne
 * permet plus qu'une leçon alors qu'aucune n'est faite, elle passe devant.
 *
 * Dans chaque bloc, les points faibles passent d'abord : cartes fragiles
 * (srs.ts), questions les plus ratées (review.ts), chapitres fragiles
 * (weakUnits). La séance finit par un bilan (dayRecap).
 *
 * La séance ne dépend pas de l'heure : elle commence quand l'apprenant le
 * décide, s'interrompt après n'importe quel bloc et reprend au suivant.
 * La rotation des thèmes compte les leçons FAITES (pas les jours) : un jour
 * court décale les thèmes au lendemain, rien ne se perd.
 */

import { PATH_TRAITS, isUnitUnlocked } from './mastery';
import { daysBetween, toDayKey } from './dates';
import { interleaveBy } from './learning';
import { STEP_GAPS, STREAK_CAP, isStepDue, nextStepDay } from './review';
import { FULL_SESSION_LENGTH, MIN_SESSION_LENGTH } from './xp';
import type { Catalog, DayKey, Exercise, GuidedState, Progress, Traits, UnitId } from './types';
import { emptyGuided, subjectUnits } from './types';

export const DAILY_DECK_CAP = 20;
/** Cartes nouvelles au plus parmi les cartes du deck du jour. */
export const DAILY_NEW_CARDS = 8;
export const DAILY_REVIEW_CAP = 20;
export const DAILY_DUEL_CAP = 5;
/** Objectif, en minutes, à partir duquel la séance guidée utilise les plafonds entiers. */
export const FULL_CAPS_MINUTES = 40;
/** shortcut: durées moyennes estimées, en secondes ; les mesurer par apprenant si l'annonce tombe trop à côté. */
export const BLOCK_SECONDS = { deck: 20, review: 35, duels: 20, lesson: 360 } as const;
/** Temps de réflexion avant de pouvoir retourner une carte du deck. */
export const DECK_THINK_MS = 2000;
/** Pause entre deux blocs, en secondes. */
export const BREAK_SECONDS = 60;

/** Le compteur du jour, remis à zéro un nouveau jour (la rotation des thèmes, elle, reste). */
export function guidedToday(state: GuidedState | undefined, today: DayKey): GuidedState {
  const s = state ?? emptyGuided();
  if (s.day === today) return s;
  return { ...emptyGuided(), day: today, lessonCounts: s.lessonCounts };
}

export type GuidedCounter = 'deck' | 'review' | 'duels';

/** Ajoute `n` au compteur du jour. */
export function countGuided(progress: Progress, counter: GuidedCounter, n: number, today: DayKey): Progress {
  const s = guidedToday(progress.guided, today);
  return { ...progress, guided: { ...s, [counter]: s[counter] + Math.max(0, n) } };
}

/** Une leçon finie : compte pour le jour, pour la rotation de sa matière, et l'unité (aucune : révision mélangée) est marquée faite aujourd'hui. */
export function countLesson(progress: Progress, subjectId: string, unitId: UnitId | null, today: DayKey): Progress {
  const s = guidedToday(progress.guided, today);
  const units = s.units ?? [];
  return {
    ...progress,
    guided: {
      ...s,
      lessons: s.lessons + 1,
      units: unitId === null || units.includes(unitId) ? units : [...units, unitId],
      lessonCounts: { ...s.lessonCounts, [subjectId]: (s.lessonCounts[subjectId] ?? 0) + 1 },
    },
  };
}

/**
 * L'unité à proposer dans une matière : la première pas encore acquise, sauf
 * si elle a déjà été faite aujourd'hui. Refaire la même leçon le même jour,
 * c'est répondre de mémoire immédiate : on prend alors l'unité ouverte
 * suivante pas encore acquise, ou rien (la matière attend demain).
 */
export function guidedUnit(subjectId: string, traits: Record<string, Traits>, catalog: Catalog, doneToday: readonly string[]): UnitId | null {
  for (const unit of subjectUnits(catalog, subjectId)) {
    if (doneToday.includes(unit.id)) continue;
    if ((traits[unit.id] ?? 0) < PATH_TRAITS && isUnitUnlocked(unit.id, traits, catalog)) return unit.id;
  }
  return null;
}

/** En dessous de tant de questions vues, un chapitre n'est pas encore jugé. */
export const WEAK_MIN_SEEN = 5;

export interface WeakUnit {
  unitId: UnitId;
  seen: number;
  /** Questions ratées, pas encore rattrapées (file « à revoir »). */
  missed: number;
}

/** Les chapitres fragiles : ceux dont la plus grande part des questions vues reste à rattraper. */
export function weakUnits(progress: Progress, exercises: readonly Exercise[]): WeakUnit[] {
  const units = new Map<UnitId, WeakUnit>();
  for (const e of exercises) {
    const q = progress.questions[e.key];
    if (q === undefined || q.seen === 0) continue;
    const u = units.get(e.unitId) ?? { unitId: e.unitId, seen: 0, missed: 0 };
    units.set(e.unitId, { ...u, seen: u.seen + 1, missed: u.missed + (q.inReview ? 1 : 0) });
  }
  return [...units.values()].filter((u) => u.missed > 0 && u.seen >= WEAK_MIN_SEEN).sort((a, b) => b.missed / b.seen - a.missed / a.seen || b.missed - a.missed);
}

export interface DayRecap {
  /** Questions répondues aujourd'hui. */
  questions: number;
  /** Erreurs d'un jour passé, répondues juste aujourd'hui. */
  recovered: number;
  /** Questions ratées aujourd'hui : elles reviennent demain. */
  missed: number;
}

/** Le bilan du jour, relu dans les réponses elles-mêmes. */
export function dayRecap(progress: Progress, today: DayKey): DayRecap {
  const on = (iso: string | null | undefined) => (iso ? toDayKey(new Date(iso)) : null);
  const recap = { questions: 0, recovered: 0, missed: 0 };
  for (const q of Object.values(progress.questions)) {
    if (on(q.lastSeenAt) !== today) continue;
    const lastMiss = on(q.lastMissAt);
    recap.questions += 1;
    if (lastMiss === today) recap.missed += 1;
    else if (lastMiss !== null && q.lastAnswerCorrect) recap.recovered += 1;
  }
  return recap;
}

/**
 * Les questions à échéance des unités acquises, les plus en retard d'abord
 * (en proportion de leur délai, et jusqu'à deux fois plus vite dans un
 * chapitre fragile). Celles de la file « à revoir » y restent.
 */
export function dueQuestions(progress: Progress, exercises: readonly Exercise[], traits: Readonly<Record<string, Traits>>, today: DayKey): Exercise[] {
  const weak = new Map(weakUnits(progress, exercises).map((u) => [u.unitId, u.missed / u.seen]));
  const due: { exercise: Exercise; late: number }[] = [];
  for (const exercise of exercises) {
    const q = progress.questions[exercise.key];
    if (q === undefined || q.inReview || (traits[exercise.unitId] ?? 0) < PATH_TRAITS || !isStepDue(q, today)) continue;
    const day = nextStepDay(q) ?? today;
    due.push({ exercise, late: ((daysBetween(day, today) + 1) / Math.max(1, STEP_GAPS[Math.min(q.streak, STREAK_CAP)])) * (1 + (weak.get(exercise.unitId) ?? 0)) });
  }
  return due.sort((a, b) => b.late - a.late).map((d) => d.exercise);
}

/**
 * La révision mélangée : ce qui est à échéance dans TOUTES les unités
 * acquises d'une matière, entrelacé par unité. Réviser unité par unité
 * laissait attendre des mois les dernières questions de chacune, trop peu
 * nombreuses pour remplir une leçon : la 5e couronne ne venait presque jamais.
 */
export function composeMixedSession(due: readonly Exercise[]): Exercise[] {
  return interleaveBy(due.slice(0, FULL_SESSION_LENGTH), (e) => e.unitId);
}

/** Une leçon sur deux est une révision mélangée, si elle est complète ; quand le chemin attend demain, une courte suffit. */
export function isMixedTurn(due: number, lessonsDone: number, pathUnit: UnitId | null): boolean {
  return pathUnit === null ? due >= MIN_SESSION_LENGTH : lessonsDone % 2 === 1 && due >= FULL_SESSION_LENGTH;
}

/** Par unité : les questions qu'une bonne réponse ferait monter aujourd'hui, et le prochain jour où il y en aura. */
export function unitReadiness(progress: Progress, exercises: readonly Exercise[], today: DayKey): { ready: Record<string, number>; nextOn: Record<string, DayKey> } {
  const ready: Record<string, number> = {};
  const nextOn: Record<string, DayKey> = {};
  for (const e of exercises) {
    const q = progress.questions[e.key];
    if (isStepDue(q, today)) ready[e.unitId] = (ready[e.unitId] ?? 0) + 1;
    else {
      const day = nextStepDay(q) as DayKey;
      if (nextOn[e.unitId] === undefined || day < nextOn[e.unitId]) nextOn[e.unitId] = day;
    }
  }
  return { ready, nextOn };
}

export interface GuidedLeft {
  deck: number;
  review: number;
  duels: number;
}

const DAILY_CAPS: GuidedLeft = { deck: DAILY_DECK_CAP, review: DAILY_REVIEW_CAP, duels: DAILY_DUEL_CAP };

/** Les plafonds de la séance guidée : réduits sous 40 min d'objectif, jamais augmentés au-delà (la fatigue, elle, ne change pas). */
export function guidedCaps(goalMinutes: number): GuidedLeft {
  const share = Math.min(1, goalMinutes / FULL_CAPS_MINUTES);
  return { deck: Math.floor(DAILY_DECK_CAP * share), review: Math.floor(DAILY_REVIEW_CAP * share), duels: Math.floor(DAILY_DUEL_CAP * share) };
}

/** Ce qu'il reste à faire aujourd'hui sous chaque plafond (hors séance guidée : les plafonds du jour, entiers). */
export function guidedLeft(progress: Progress, today: DayKey, caps: GuidedLeft = DAILY_CAPS): GuidedLeft {
  const s = guidedToday(progress.guided, today);
  return {
    deck: Math.max(0, caps.deck - s.deck),
    review: Math.max(0, caps.review - s.review),
    duels: Math.max(0, caps.duels - s.duels),
  };
}

/** La taille demandée par la séance guidée (paramètre d'adresse), sans jamais dépasser le plafond du jour. */
export function withLimit(left: number, limit: string | undefined): number {
  const n = Math.floor(Number(limit));
  return n > 0 ? Math.min(left, n) : left;
}

/**
 * La matière de la prochaine leçon : celle qui a le plus grand retard sur
 * sa part (poids / total), au vu des leçons déjà faites. Avec 30/25/25/8/4/4/4,
 * les dix premières leçons donnent marketing 3, IA 3, Python 2 ou 3, et les
 * petites matières à leur tour. À égalité, le plus gros poids, puis l'ordre donné.
 * `subjects` : les matières qui ont encore une leçon à proposer.
 */
export function pickLessonSubject(counts: Readonly<Record<string, number>>, subjects: readonly string[], weights: Readonly<Record<string, number>>): string | null {
  if (subjects.length === 0) return null;
  const weight = (id: string) => weights[id] ?? 1;
  const total = subjects.reduce((sum, id) => sum + weight(id), 0);
  const done = subjects.reduce((sum, id) => sum + (counts[id] ?? 0), 0);
  let best = subjects[0];
  let bestScore = -Infinity;
  for (const id of subjects) {
    const score = (weight(id) / total) * (done + 1) - (counts[id] ?? 0);
    if (score > bestScore + 1e-9 || (Math.abs(score - bestScore) <= 1e-9 && weight(id) > weight(best))) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

export type GuidedBlock =
  | { kind: 'deck'; size: number }
  | { kind: 'review'; size: number }
  | { kind: 'duels'; size: number }
  | { kind: 'lesson'; subjectId: string; extra: boolean }
  | { kind: 'done' };

export interface GuidedInput {
  left: GuidedLeft;
  /** Cartes dues ou nouvelles disponibles dans le deck. */
  deckAvailable: number;
  /** Questions dans la file « à revoir ». */
  reviewAvailable: number;
  /** Duels disponibles. */
  duelsAvailable: number;
  /** La matière de la prochaine leçon (pickLessonSubject), ou null si tout est fini. */
  lessonSubject: string | null;
  /** Leçons déjà finies aujourd'hui. */
  lessonsDone: number;
  /** Minutes avant l'objectif, 0 une fois atteint. */
  minutesLeft: number;
}

export interface GuidedPlan {
  deck: number;
  review: number;
  duels: number;
  lesson: number;
}

/** Le programme restant : les révisions sous leurs plafonds, puis assez de leçons pour finir l'objectif, dont au moins une dans la journée. */
export function guidedPlan(input: GuidedInput): GuidedPlan {
  const deck = Math.min(input.left.deck, input.deckAvailable);
  const review = Math.min(input.left.review, input.reviewAvailable);
  const duels = Math.min(input.left.duels, input.duelsAvailable);
  const room = input.minutesLeft * 60 - deck * BLOCK_SECONDS.deck - review * BLOCK_SECONDS.review - duels * BLOCK_SECONDS.duels;
  const lesson = input.lessonSubject === null ? 0 : Math.max(input.lessonsDone === 0 ? 1 : 0, Math.ceil(room / BLOCK_SECONDS.lesson));
  return { deck, review, duels, lesson };
}

/** Durée estimée d'un bloc, en minutes entières (une au moins). */
export function blockMinutes(kind: keyof GuidedPlan, size: number): number {
  return Math.max(1, Math.round((size * BLOCK_SECONDS[kind]) / 60));
}

/**
 * Le prochain bloc. La première leçon du jour passe devant les révisions
 * quand il ne reste plus que le temps de la faire. Ensuite, une fois
 * l'objectif atteint, la leçon proposée est un « extra » : l'écran la
 * présente comme facultative.
 */
export function nextGuidedBlock(input: GuidedInput): GuidedBlock {
  const first = input.lessonsDone === 0;
  if (first && input.lessonSubject !== null && input.minutesLeft * 60 <= BLOCK_SECONDS.lesson) return { kind: 'lesson', subjectId: input.lessonSubject, extra: false };
  const { deck, review, duels } = guidedPlan(input);
  if (deck > 0) return { kind: 'deck', size: deck };
  if (review > 0) return { kind: 'review', size: review };
  if (duels > 0) return { kind: 'duels', size: duels };
  if (input.lessonSubject === null) return { kind: 'done' };
  return { kind: 'lesson', subjectId: input.lessonSubject, extra: input.minutesLeft === 0 };
}
