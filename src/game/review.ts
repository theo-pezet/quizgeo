/**
 * La réponse et la file de révision
 *
 * Entrée dans la file : toute question dont la dernière réponse est fausse.
 * Sortie : dès que `streak >= 2`. Une question sortie peut rentrer à nouveau.
 *
 * Espacement (1.4) : une question de la file n'est proposée qu'à partir de sa
 * date `reviewDue`. Une erreur la replanifie au lendemain (REVIEW_GAPS[0]),
 * une bonne réponse qui ne suffit pas encore à la faire sortir la repousse de
 * REVIEW_GAPS[1] jours. Les deux bonnes réponses qui font sortir une question
 * sont donc espacées, au lieu de tomber deux jours de suite.
 */

import { addDays, toDayKey } from './dates';
import {
  emptyQuestionProgress,
  type DayKey,
  type IsoDate,
  type Progress,
  type QuestionProgress,
} from './types';

/**
 * Rappel espacé : le délai, en jours, avant qu'une bonne réponse fasse de
 * nouveau monter le streak, selon le streak atteint. Répondre plus tôt
 * entraîne, mais ne prouve rien. 5 couronnes demandent le streak 5, donc
 * 1 + 3 + 7 + 21 = 32 jours au moins.
 */
export const STEP_GAPS = [0, 1, 3, 7, 21, 60, 120] as const;
/** Le dernier palier prolonge la maîtrise : 5 couronnes tiennent alors 120 jours au lieu de 60. */
export const STREAK_CAP = STEP_GAPS.length - 1;
export const REVIEW_EXIT_STREAK = 2;

/** Jour à partir duquel une bonne réponse fait monter le streak ; null : tout de suite (jamais vue). */
export function nextStepDay(q: QuestionProgress): DayKey | null {
  if (q.nextStepOn !== undefined) return q.nextStepOn;
  // Sauvegarde d'avant la v14, ou streak posé par un test de niveau.
  return q.lastSeenAt === null ? null : addDays(toDayKey(new Date(q.lastSeenAt)), STEP_GAPS[Math.min(q.streak, STREAK_CAP)]);
}

/** Une bonne réponse aujourd'hui ferait-elle monter la question ? */
export function isStepDue(q: QuestionProgress | undefined, today: DayKey): boolean {
  if (q === undefined) return true;
  const day = nextStepDay(q);
  return day === null || day <= today;
}

/** Ce que rend `lessonStrength`, au minimum, pour une question qui ne peut pas encore monter. */
export const NOT_READY = 10;

/** L'ordre des questions d'une leçon : jamais vues, ratées, puis celles à échéance ; les autres en dernier. */
export function lessonStrength(q: QuestionProgress | undefined, today: DayKey): number {
  if (q === undefined || q.seen === 0) return -0.5;
  return isStepDue(q, today) ? q.streak : NOT_READY + q.streak;
}

/** Écarts, en jours, avant de reproposer une question de la file : après une erreur, puis après une bonne réponse. */
export const REVIEW_GAPS = [1, 3] as const;

export interface AnswerOutcome {
  progress: QuestionProgress;
  enteredQueue: boolean;
  leftQueue: boolean;
}

/**
 * Applique une réponse à la progression d'une question.
 *
 * `confident` : l'apprenant s'est dit « sûr » avant de valider ; une erreur
 * l'est alors aussi (`confidentMiss`), une bonne réponse efface la marque.
 *
 * `creditedThisSession` : la question a déjà reçu une bonne réponse dans la
 * session en cours. Une nouvelle bonne réponse est alors comptée (`correct`,
 * `seen`) mais ne fait pas progresser le streak — voir AnswerAction dans
 * apply.ts. De même avant l'échéance (STEP_GAPS). Une mauvaise réponse remet
 * toujours le streak à 0.
 *
 * Fonction pure : elle ne mute pas l'entrée, elle en rend une nouvelle.
 */
export function applyAnswer(
  before: QuestionProgress | undefined,
  key: string,
  correct: boolean,
  now: IsoDate,
  creditedThisSession = false,
  confident = false,
): AnswerOutcome {
  const prev = before ?? emptyQuestionProgress(key);
  const wasInQueue = prev.inReview;

  const today = toDayKey(new Date(now));
  const steps = correct && !creditedThisSession && isStepDue(prev, today);
  const streak = correct ? Math.min(prev.streak + (steps ? 1 : 0), STREAK_CAP) : 0;
  const inReview = correct ? wasInQueue && streak < REVIEW_EXIT_STREAK : true;

  const progress: QuestionProgress = {
    key,
    seen: prev.seen + 1,
    correct: prev.correct + (correct ? 1 : 0),
    streak,
    lastAnswerCorrect: correct,
    lastSeenAt: now,
    inReview,
    // Une réponse donnée trop tôt ne repousse pas l'échéance.
    nextStepOn: correct && !steps ? (nextStepDay(prev) ?? today) : addDays(today, STEP_GAPS[streak]),
  };
  // Erreur commise en étant sûr : à revoir en premier (voir learning.ts).
  if (!correct && confident) progress.confidentMiss = true;
  // Date de la dernière erreur : « I'm sure » est masqué le jour même.
  if (!correct) progress.lastMissAt = now;
  else if (prev.lastMissAt !== undefined) progress.lastMissAt = prev.lastMissAt;
  // Prochaine date de passage dans la file (voir REVIEW_GAPS).
  if (inReview) {
    if (!correct) progress.reviewDue = addDays(today, REVIEW_GAPS[0]);
    else if (steps) progress.reviewDue = addDays(today, REVIEW_GAPS[1]);
    else if (prev.reviewDue !== undefined) progress.reviewDue = prev.reviewDue;
  }

  return {
    progress,
    enteredQueue: !wasInQueue && inReview,
    leftQueue: wasInQueue && !inReview,
  };
}

/**
 * Une question de la file est-elle à revoir le jour `today` ? Sans `today`, ou
 * sans date (sauvegarde d'avant la 1.4) : oui.
 */
export function isReviewDue(q: QuestionProgress, today?: DayKey): boolean {
  return q.inReview && (today === undefined || q.reviewDue === undefined || q.reviewDue <= today);
}

/**
 * Les questions de la file à revoir le jour `today` (toutes sans `today`) :
 * les erreurs « sûres » d'abord, puis les plus souvent ratées, puis les plus anciennes.
 */
export function reviewQueue(progress: Progress, today?: DayKey): QuestionProgress[] {
  return Object.values(progress.questions)
    .filter((q) => isReviewDue(q, today))
    .sort(compareReview);
}

/** Ordre de la file : erreurs commises en étant sûr en tête, puis les plus souvent ratées, puis par ancienneté. */
export function compareReview(a: QuestionProgress, b: QuestionProgress): number {
  const ca = a.confidentMiss === true;
  const cb = b.confidentMiss === true;
  if (ca !== cb) return ca ? -1 : 1;
  const misses = b.seen - b.correct - (a.seen - a.correct);
  if (misses !== 0) return misses;
  return compareByLastSeen(a, b);
}

/**
 * Taille de la file (à revoir le jour `today`, ou toute la file). `known` écarte les questions retirées du contenu depuis
 * (elles restent dans la sauvegarde mais ne peuvent plus être rejouées).
 */
export function reviewQueueSize(progress: Progress, known?: { has(key: string): boolean }, today?: DayKey): number {
  let size = 0;
  for (const q of Object.values(progress.questions)) if (isReviewDue(q, today) && (!known || known.has(q.key))) size += 1;
  return size;
}

/**
 * Tri par `lastSeenAt` croissant. Une question sans date passe en tête : elle
 * n'a en principe pas pu entrer dans la file, mais un cache corrompu ne doit
 * pas faire planter le tri.
 */
export function compareByLastSeen(a: QuestionProgress, b: QuestionProgress): number {
  if (a.lastSeenAt === b.lastSeenAt) return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  if (a.lastSeenAt === null) return -1;
  if (b.lastSeenAt === null) return 1;
  return a.lastSeenAt < b.lastSeenAt ? -1 : 1;
}
