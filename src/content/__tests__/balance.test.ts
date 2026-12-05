/**
 * Qualité des exercices écrits à la main (clés `:x:`, `:w:`, `:c:`) :
 * - la bonne réponse ne doit pas se deviner à sa longueur : dans un QCM (hors
 *   vrai/faux) comme dans chaque étape de cas pratique, elle ne dépasse jamais
 *   1,6 fois le plus long des distracteurs ;
 * - aucun texte affiché ne garde de Markdown brut (`code`) : l'app l'affiche
 *   dans un simple Text, on écrit “code” ;
 * - pas de « ... » à la place de « … », sauf dans du code cité (spread
 *   « [...arr] », « f(...) », « 0x... ») ;
 * - pas de tiret cadratin.
 */

import { contentFor } from '..';
import type { Exercise, QcmExercise } from '@/game';
import type { Lang } from '@/i18n/translate';

const LANGS: Lang[] = ['en'];
const MAX_RATIO = 1.6;

const HANDWRITTEN = /:(x|w|c):/;
const BACKTICKS = /`[^`\n]+`/;
const DOTS = /\.\.\./;
/** « ... » légitime dans du code cité : spread, appel abrégé, adresse mémoire, valeur élidée. */
const CODE_DOTS = /\[\.\.\.|\(\.\.\.|\{\s*\.\.\.|\.\.\.[A-Za-z_[{(/]|,\s*\.\.\.|[=:]\s*\.\.\.|\.\.\.\s*[\]}),>]|0x\.\.\./;

/** Les questions à choix d'un exercice : le QCM lui-même ou chaque étape du cas. */
function questions(e: Exercise): { id: string; choices: string[]; answer: number }[] {
  if (e.kind === 'qcm') {
    // La question et chacune de ses autres formulations (voir variants.ts).
    const forms = [{ id: e.key, choices: e.choices, answer: e.answer }, ...(e.variants ?? []).map((v, i) => ({ id: `${e.key}~${i + 1}`, choices: v.choices, answer: v.answer }))];
    return forms.filter((f) => f.choices.length >= 3);
  }
  if (e.kind === 'case') return e.steps.map((s, i) => ({ id: `${e.key}#${i}`, choices: s.choices, answer: s.answer }));
  return [];
}

/** Les textes affichés (hors blocs de code, lignes de code et jetons de code). */
function displayedTexts(e: Exercise): string[] {
  const out: (string | null | undefined)[] = [e.explain];
  switch (e.kind) {
    case 'qcm':
      out.push(e.prompt, ...e.choices, ...(e.whyWrong ?? []));
      for (const v of e.variants ?? []) out.push(v.prompt, v.explain, ...v.choices);
      break;
    case 'case':
      out.push(e.title, e.scenario);
      for (const s of e.steps) out.push(s.prompt, s.feedback, ...s.choices);
      break;
    case 'order':
      out.push(e.prompt, ...e.steps);
      break;
    case 'match':
      out.push(e.prompt);
      for (const p of e.pairs) out.push(p.left, p.right);
      break;
    case 'cloze':
      out.push(e.text);
      break;
    case 'bugline':
    case 'compose':
      out.push(e.prompt);
      break;
  }
  return out.filter((t): t is string => typeof t === 'string');
}

describe.each(LANGS)('les exercices écrits à la main en %s', (lang) => {
  const exercises = contentFor(lang).EXERCISES.filter((e) => HANDWRITTEN.test(e.key));

  it('existent', () => {
    expect(exercises.length).toBeGreaterThan(500);
  });

  it('ne trahissent pas la bonne réponse par sa longueur', () => {
    const tooLong: string[] = [];
    for (const e of exercises) {
      for (const q of questions(e)) {
        const right = q.choices[q.answer].length;
        const longestWrong = Math.max(...q.choices.filter((_, i) => i !== q.answer).map((c) => c.length));
        if (right > MAX_RATIO * longestWrong) tooLong.push(`${q.id} (${right} contre ${longestWrong})`);
      }
    }
    expect(tooLong).toEqual([]);
  });

  it('n’affichent ni backticks, ni « ... », ni tiret cadratin', () => {
    const bad: string[] = [];
    for (const e of exercises) {
      for (const t of displayedTexts(e)) {
        if (BACKTICKS.test(t)) bad.push(`${e.key} backticks : ${t}`);
        if (DOTS.test(t) && !CODE_DOTS.test(t)) bad.push(`${e.key} « ... » : ${t}`);
        if (t.includes('—')) bad.push(`${e.key} tiret cadratin : ${t}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

/**
 * Questions générées depuis les cartes (« quel terme ? », « que veut dire ? »),
 * audit 1.7.23 :
 * - aucun piège n'est cité dans la définition affichée (« Border » face à
 *   « …between its content and its border » s'élimine d'un coup d'œil) ;
 * - la bonne réponse ne se devine pas à sa longueur (même seuil de 1,6).
 *   Exceptions : 4 termes longs (souvent à cause d'un sigle entre
 *   parenthèses) sans terme voisin assez long dans l'unité ou son sous-thème.
 */
describe('les questions générées depuis les cartes', () => {
  const generated = contentFor('en').EXERCISES.filter((e): e is QcmExercise => e.kind === 'qcm' && /:(term|def):/.test(e.key));
  const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const forms = (e: QcmExercise) => [{ id: e.key, prompt: e.prompt, choices: e.choices, answer: e.answer }, ...(e.variants ?? []).map((v, i) => ({ id: `${e.key}~${i + 1}`, prompt: v.prompt, choices: v.choices, answer: v.answer }))];
  const LONG_TERM_OK = new Set([
    'ia-9:term:ia-x-modele-ferme-vs-poids-ouverts',
    'ia-data-1:term:ia-x-recherche-approximative-ann',
    'ia-reg-1:term:ia-x-modele-a-usage-general-gpai',
    'web-js-2:term:web-x-asynchrone-async-await',
  ]);

  it('existent', () => {
    expect(generated.length).toBeGreaterThan(500);
  });

  it('ne citent aucun piège dans la définition affichée', () => {
    const bad: string[] = [];
    for (const e of generated.filter((x) => x.key.includes(':term:'))) {
      for (const f of forms(e)) {
        f.choices.forEach((c, i) => {
          if (i !== f.answer && c.length >= 3 && new RegExp(`\\b${escape(fold(c))}\\b`).test(fold(f.prompt))) bad.push(`${f.id} : ${c}`);
        });
      }
    }
    expect(bad).toEqual([]);
  });

  it('ne trahissent pas la bonne réponse par sa longueur', () => {
    const bad: string[] = [];
    for (const e of generated) {
      if (LONG_TERM_OK.has(e.key)) continue;
      for (const f of forms(e)) {
        if (f.choices.length < 3) continue;
        const right = f.choices[f.answer].length;
        const longestWrong = Math.max(...f.choices.filter((_, i) => i !== f.answer).map((c) => c.length));
        if (right > MAX_RATIO * longestWrong) bad.push(`${f.id} (${right} contre ${longestWrong})`);
      }
    }
    expect(bad).toEqual([]);
  });
});
