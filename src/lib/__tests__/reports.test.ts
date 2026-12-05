import type { Exercise } from '@/game';

import { buildReport, shownForm } from '../reports';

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
