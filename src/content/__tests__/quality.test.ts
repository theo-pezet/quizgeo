/**
 * Contrôleur qualité du contenu (npm run content:check) : ce qui permet de
 * réussir SANS savoir. Une question qui ne passe pas n'entre pas dans l'app.
 *
 * Trois tricheurs jouent à la place de l'apprenant :
 * - il prend la réponse nettement plus longue que les autres ;
 * - il prend toujours la plus longue (le hasard donne 25 %) ;
 * - il élimine les réponses hors du sujet du chapitre.
 */

import pairReview from '@/data/pair-review.json';
import type { Exercise } from '@/game';

import { contentFor } from '..';
import { isConfusable, resolveUnitCards } from '../generate';

const c = contentFor('en');

/** Au-delà, la bonne réponse saute aux yeux (à partir de 4 caractères d'écart). */
const MAX_RATIO = 1.25;
const MIN_GAP = 4;
/** Part maximale de questions gagnées en prenant la plus longue, par matière. */
const MAX_LONGEST = 0.35;

/** Chapitre de 4 cartes seulement : à retirer d'ici quand il sera complété. */
const FEW_CARDS = new Set(['py-13:term:python-with-open-as-f']);

interface Question {
  id: string;
  choices: readonly string[];
  answer: number;
}

/** Chaque formulation posée à la main : question, variantes, étapes de cas. */
function written(e: Exercise): Question[] {
  if (e.kind === 'case') return [e, ...(e.variants ?? [])].flatMap((v, n) => v.steps.map((s, i) => ({ id: `${e.key}${n ? `#${n - 1}` : ''}/${i}`, choices: s.choices, answer: s.answer })));
  if (e.kind !== 'qcm' || e.choiceCards) return [];
  const all = [{ id: e.key, choices: e.choices, answer: e.answer }, ...(e.variants ?? []).map((v, i) => ({ id: `${e.key}#${i}`, choices: v.choices, answer: v.answer }))];
  return all.filter((q) => q.choices.length >= 3);
}

const lengths = (q: Question) => ({
  right: q.choices[q.answer].length,
  wrong: Math.max(...q.choices.filter((_, i) => i !== q.answer).map((x) => x.length)),
});

describe('contrôleur qualité', () => {
  it('la bonne réponse n’est jamais nettement plus longue que toutes les autres', () => {
    const bad: string[] = [];
    for (const q of c.EXERCISES.flatMap(written)) {
      const { right, wrong } = lengths(q);
      if (right >= MAX_RATIO * wrong && right - wrong >= MIN_GAP) bad.push(`${q.id} (${right} contre ${wrong})`);
    }
    expect(bad).toEqual([]);
  });

  it('prendre toujours la réponse la plus longue ne permet pas de réussir', () => {
    const score = new Map<string, { won: number; total: number }>();
    for (const e of c.EXERCISES) {
      const subject = c.UNIT_BY_ID.get(e.unitId)!.subjectId;
      const s = score.get(subject) ?? { won: 0, total: 0 };
      for (const q of written(e)) {
        const top = Math.max(...q.choices.map((x) => x.length));
        const tied = q.choices.filter((x) => x.length === top).length;
        if (q.choices[q.answer].length === top) s.won += 1 / tied;
        s.total += 1;
      }
      score.set(subject, s);
    }
    const bad = [...score].filter(([, s]) => s.won / s.total > MAX_LONGEST).map(([id, s]) => `${id} : ${Math.round((100 * s.won) / s.total)} %`);
    expect(bad).toEqual([]);
  });

  it('chaque question générée a au moins deux pièges de son chapitre ou de son sous-thème', () => {
    const bad: string[] = [];
    for (const e of c.EXERCISES) {
      if (e.kind !== 'qcm' || !e.choiceCards || !e.cardId) continue;
      const card = c.CARD_BY_ID.get(e.cardId)!;
      const siblings = new Set(resolveUnitCards(c.UNIT_BY_ID.get(e.unitId)!, c.CARDS).map((x) => x.id));
      const near = e.choiceCards.filter((id) => id !== e.cardId && (siblings.has(id) || c.CARD_BY_ID.get(id)?.topic === card.topic));
      if (near.length < 2 && !FEW_CARDS.has(e.key)) bad.push(`${e.key} (${near.length})`);
    }
    expect(bad).toEqual([]);
  });

  it('toute paire de cartes proches d’un même chapitre a été relue (src/data/pair-review.json)', () => {
    const reviewed = new Set([...pairReview.distinct, ...pairReview.ambiguous].map(([a, b]) => `${a}|${b}`));
    const bad = new Set<string>();
    for (const u of c.UNITS) {
      const ids = resolveUnitCards(u, c.CARDS).map((x) => x.id).sort();
      ids.forEach((a, i) => {
        for (const b of ids.slice(i + 1)) if (isConfusable(a, b) && !reviewed.has(`${a}|${b}`)) bad.add(`${a}|${b}`);
      });
    }
    expect([...bad]).toEqual([]);
  });

  it('aucune question n’est posée deux fois dans un chapitre', () => {
    const seen = new Map<string, string>();
    const bad: string[] = [];
    for (const e of c.EXERCISES) {
      if (e.kind !== 'qcm' || e.choiceCards) continue;
      const id = [e.unitId, e.prompt, e.code?.src ?? '', ...[...e.choices].sort()].join('\n').toLowerCase();
      if (seen.has(id)) bad.push(`${e.key} = ${seen.get(id)}`);
      seen.set(id, e.key);
    }
    expect(bad).toEqual([]);
  });

  it('chaque chapitre enseigne au moins 20 sujets (hors études de cas et audits de code)', () => {
    const isCase = (id: string) => /-(case|audit)-\d+$/.test(id);
    const bad = c.UNITS.filter((u) => !isCase(u.id)).map((u) => ({ id: u.id, n: resolveUnitCards(u, c.CARDS).length })).filter((u) => u.n < 20);
    expect(bad).toEqual([]);
  });

  it('chaque question à choix existe en au moins deux formulations', () => {
    expect(c.EXERCISES.filter((e) => e.kind === 'qcm' && !e.variants?.length).map((e) => e.key)).toEqual([]);
  });

  it('aucune carte n’est hors chapitre', () => {
    const taught = new Set(c.UNITS.flatMap((u) => resolveUnitCards(u, c.CARDS).map((x) => x.id)));
    expect(c.CARD_IDS.filter((id) => !taught.has(id))).toEqual([]);
  });

  it('chaque question a une explication (sauf les associations)', () => {
    expect(c.EXERCISES.filter((e) => e.kind !== 'match' && !e.explain?.trim()).map((e) => e.key)).toEqual([]);
  });
});
