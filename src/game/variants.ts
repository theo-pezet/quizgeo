/**
 * Les formes d'une question. Une question revue souvent finit par être
 * reconnue à son énoncé : on clique la réponse retenue sans réfléchir. Aux
 * passages suivants, la question change donc de forme, à tour de rôle :
 *
 * - l'originale ;
 * - ses variantes rédigées (énoncé, choix et bonne réponse reformulés, autre
 *   cas ou autre exemple), quand il y en a ;
 * - « vérifie cette réponse » : l'énoncé avec UNE réponse proposée, la bonne
 *   ou un piège tiré au sort, à juger juste ou fausse. Il faut alors connaître
 *   la réponse, pas la reconnaître parmi d'autres. Réservée aux QCM d'au moins
 *   trois choix (un vrai/faux le serait déjà) ;
 * - la réponse à taper, pour les questions qui en ont une courte (`typed`) :
 *   le rappel sans aucun choix, le plus efficace pour retenir. Une forme
 *   parmi les autres, pour s'entraîner sans en être assailli.
 *
 * Le premier passage montre toujours l'originale. La clé de la question ne
 * change pas : la progression reste celle de la même notion.
 */

import type { Exercise, QcmExercise, QuestionProgress, Rng } from './types';

export interface VariantTexts {
  right: string;
  wrong: string;
  /** L'énoncé suivi de la réponse proposée. */
  proposed: (prompt: string, answer: string) => string;
  /** En tête de l'explication quand la réponse proposée était un piège. */
  correctIs: (answer: string) => string;
}

/**
 * Énoncé négatif (« Which is NOT… », « What is wrong with… ») : jugé « Right »
 * ou « Wrong », il devient une double négation. Pas de forme « vérifie » pour
 * eux (audit 1.7.23). La règle ratisse large : elle écarte aussi quelques
 * énoncés qui ne gênaient pas, ce qui ne coûte qu'une forme de moins.
 */
const NEGATIVE = /\b(not|never|except|wrong|false|incorrect)\b|n't\b/i;

function hasCheck(exercise: QcmExercise): boolean {
  return exercise.choices.length >= 3 && !NEGATIVE.test(exercise.prompt);
}

/** Nombre de formes d'un QCM : l'originale, ses variantes, « vérifie » s'il y a assez de choix, « tape » s'il y a une réponse courte. */
export function formCount(exercise: QcmExercise): number {
  return 1 + (exercise.variants?.length ?? 0) + (hasCheck(exercise) ? 1 : 0) + (exercise.typed ? 1 : 0);
}

/** Lettres et chiffres seulement : « "5" » et « 5 » se ressemblent trop pour être jugés seuls. */
function skeleton(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function checkForm(exercise: QcmExercise, rng: Rng, texts: VariantTexts): QcmExercise {
  // Un piège qui ne diffère de la bonne réponse que par des guillemets, des
  // espaces ou la casse se départage côte à côte, pas seul : on ne le propose
  // pas à juger.
  const right = skeleton(exercise.choices[exercise.answer]);
  const wrongs = exercise.choices.map((_, i) => i).filter((i) => i !== exercise.answer && skeleton(exercise.choices[i]) !== right);
  const honest = wrongs.length === 0 || rng() < 0.5;
  const shown = honest ? exercise.answer : wrongs[Math.min(wrongs.length - 1, Math.floor(rng() * wrongs.length))];
  const correctText = exercise.choices[exercise.answer];
  const cards = exercise.choiceCards;
  const { variants: _v, whyWrong: _w, choiceCards: _c, ...base } = exercise;
  return {
    ...base,
    form: 'check',
    prompt: texts.proposed(exercise.prompt, exercise.choices[shown]),
    choices: [texts.right, texts.wrong],
    answer: honest ? 0 : 1,
    // Le piège jugé « juste » : pourquoi il est faux, puis l'explication.
    explain: honest ? exercise.explain : [texts.correctIs(correctText), exercise.whyWrong?.[shown], exercise.explain].filter((x) => x).join(' '),
    // Juger « juste » un piège, c'est confondre le piège avec la bonne notion.
    ...(cards ? { choiceCards: [cards[shown], cards[exercise.answer]] } : {}),
  };
}

/**
 * La forme à poser maintenant, selon le nombre de passages déjà faits :
 * passage n → forme n modulo le nombre de formes. Les autres exercices
 * (association, ordre…) passent tels quels ; un cas alterne ses versions chiffrées.
 */
export function presentVariant(exercise: Exercise, question: QuestionProgress | undefined, rng: Rng, texts: VariantTexts): Exercise {
  if (!question || question.seen === 0) return exercise;
  if (exercise.kind === 'case' && exercise.variants) {
    const { variants, ...rest } = exercise;
    const turn = question.seen % (variants.length + 1);
    return turn === 0 ? exercise : { ...rest, ...variants[turn - 1], form: `variant ${turn}` };
  }
  if (exercise.kind !== 'qcm') return exercise;
  const index = question.seen % formCount(exercise);
  const variants = exercise.variants ?? [];
  if (index === 0) return exercise;
  if (index <= variants.length) {
    const v = variants[index - 1];
    const { variants: _v, whyWrong: _w, choiceCards: _c, output: _o, ...rest } = exercise;
    // Un autre code remplace aussi la sortie : celle de l'original ne lui correspond plus.
    const base = v.code ? rest : { ...rest, ...(exercise.output !== undefined ? { output: exercise.output } : {}) };
    return {
      ...base,
      form: `variant ${index}`,
      prompt: v.prompt,
      choices: [...v.choices],
      answer: v.answer,
      explain: v.explain ?? exercise.explain,
      ...(v.choiceCards ? { choiceCards: [...v.choiceCards] } : {}),
      ...(v.code ? { code: v.code } : {}),
      ...(v.code && v.output !== undefined ? { output: v.output } : {}),
    };
  }
  if (index === variants.length + 1 && hasCheck(exercise)) return checkForm(exercise, rng, texts);
  return { ...exercise, typedNow: true, form: 'typed' };
}
