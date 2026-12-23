import { content } from '@/content/useContent';
import type { Exercise } from '@/game';
import { useReports } from '@/store/reports';

import { MIN_UNIT_QUESTIONS, asideKeys, buildReport, isFixed, shownForm, signature, type ReportItem } from '../reports';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const q = { kind: 'qcm', key: 'u:x:1', unitId: 'u', prompt: 'What are the 4 Ps?', choices: ['Product, price, place, promotion', 'People'], answer: 0, explain: 'The marketing mix.' } as unknown as Exercise;
const v = { kind: 'order', key: 'u:x:2', unitId: 'u', prompt: 'Order', steps: ['a', 'b', 'c'], explain: '' } as unknown as Exercise;

describe('buildReport', () => {
  it('liste les questions dans l’ordre des signalements, avec la réponse de l’app', () => {
    const text = buildReport(
      [
        { key: 'u:x:2', at: '2026-11-21T10:00:00Z' },
        { key: 'u:x:1', at: '2026-11-21T09:00:00Z', unitTitle: 'Marketing mix' },
        { key: 'gone:x:9', at: '2026-11-21T09:30:00Z' },
        { key: 'u:x:3', at: '2026-11-21T10:00:00Z' },
      ],
      new Map([
        ['u:x:1', q],
        ['u:x:2', v],
      ]),
    );
    expect(text).toContain('4 question(s) reported');
    expect(text.indexOf('[u:x:1] Marketing mix')).toBeLessThan(text.indexOf('[gone:x:9]'));
    expect(text).toContain("App's answer: Product, price, place, promotion");
    expect(text).toContain("App's explanation: The marketing mix.");
    expect(text).toContain('(this question no longer exists in the app)');
    expect(text).not.toContain("App's explanation: \n");
  });

  it('recopie la forme affichée, pas l’originale, quand une variante a été signalée', () => {
    const variant = { ...q, form: 'variant 2', prompt: 'Which P is SEO?', choices: ['Promotion', 'Price'], answer: 0, explain: 'SEO is communication.' } as unknown as Exercise;
    const text = buildReport([{ key: 'u:x:1', at: '2026-12-05T10:00:00Z', shown: shownForm(variant) }], new Map([['u:x:1', q]]));
    expect(text).toContain('Form shown: rewritten variant 2');
    expect(text).toContain('Question: Which P is SEO?');
    expect(text).toContain("App's explanation: SEO is communication.");
    expect(text).not.toContain('What are the 4 Ps?');
  });

  it('dit « original » pour l’originale et masque les choix d’une réponse tapée', () => {
    expect(buildReport([{ key: 'u:x:1', at: '2026-12-05T10:00:00Z' }], new Map([['u:x:1', q]]))).toContain('Form shown: original');
    const typed = shownForm({ ...q, typedNow: true, form: 'typed' } as unknown as Exercise);
    expect(typed.form).toBe('typed');
    expect(typed.question.some((l) => l.startsWith('Choices:'))).toBe(false);
  });

  it('garde ce qui était à l’écran même si la question a disparu depuis', () => {
    const text = buildReport([{ key: 'gone:x:1', at: '2026-12-05T10:00:00Z', shown: shownForm(q) }], new Map());
    expect(text).toContain('Question: What are the 4 Ps?');
    expect(text).toContain('(this question no longer exists in the app)');
  });
});

describe('questions mises de côté', () => {
  const unit = Array.from({ length: MIN_UNIT_QUESTIONS + 1 }, (_, i) => ({ ...q, key: `u:x:${i}` })) as Exercise[];
  const byKey = new Map(unit.map((e) => [e.key, e]));
  const item = (i: number, extra: Partial<ReportItem> = {}): ReportItem => ({ key: `u:x:${i}`, at: `2026-12-23T10:0${i}:00Z`, reason: 'wrong', sig: signature(unit[i]), ...extra });

  it('une question signalée revient quand son contenu change, une bannie jamais', () => {
    const fixed = new Map([...byKey, ['u:x:1', { ...unit[1], explain: 'Corrected.' } as Exercise]]);
    expect(asideKeys([item(1)], unit, byKey)).toEqual(new Set(['u:x:1']));
    expect(asideKeys([item(1)], unit, fixed).size).toBe(0);
    expect(asideKeys([item(1, { reason: 'ban' })], unit, fixed).size).toBe(1);
    expect(isFixed(item(1), new Map())).toBe(true);
  });

  it('un ancien signalement, sans empreinte, met aussi la question de côté', () => {
    expect(asideKeys([{ key: 'u:x:1', at: '2026-12-01T10:00:00Z' }], unit, byKey).size).toBe(1);
  });

  it('ne vide jamais un chapitre : les premières mises de côté passent, pas les suivantes', () => {
    expect(asideKeys([item(2), item(1)], unit, byKey)).toEqual(new Set(['u:x:1']));
  });

  it('le motif part avec le signalement', () => {
    expect(buildReport([item(1, { reason: 'unclear' })], byKey)).toContain('Problem: the question is unclear');
  });

  it('les leçons et la file de révision ne voient plus la question ; annuler la rend', () => {
    const before = content().EXERCISES.length;
    const e = content().EXERCISES[0];
    useReports.getState().add({ key: e.key, reason: 'ban' });
    expect(content().EXERCISE_BY_KEY.has(e.key)).toBe(false);
    expect(content().exercisesOfUnit(e.unitId).some((x) => x.key === e.key)).toBe(false);
    expect(content().EXERCISES).toHaveLength(before - 1);
    useReports.getState().remove([e.key]);
    expect(content().EXERCISES).toHaveLength(before);
  });
});
