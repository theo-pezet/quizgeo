import { formCount, presentVariant, type VariantTexts } from '../variants';
import { emptyQuestionProgress, type Exercise, type QcmExercise, type QuestionProgress } from '../types';

const texts: VariantTexts = {
  right: 'Right',
  wrong: 'Wrong',
  proposed: (prompt, answer) => `${prompt} | ${answer}`,
  correctIs: (answer) => `Answer: ${answer}.`,
};

const q: QcmExercise = {
  kind: 'qcm',
  key: 'u:x:1',
  unitId: 'u',
  cardId: 'c0',
  prompt: 'Which P covers SEO?',
  choices: ['Promotion', 'Place', 'Price', 'Product'],
  answer: 0,
  explain: 'Promotion is communication.',
  whyWrong: [null, 'no', 'no', 'no'],
  choiceCards: ['c0', 'c1', 'c2', 'c3'],
  variants: [{ prompt: 'Google Ads belong to which P?', choices: ['Place', 'Promotion', 'Price'], answer: 1 }],
};

const seen = (n: number): QuestionProgress => ({ ...emptyQuestionProgress(q.key), seen: n });

describe('formes d’une question', () => {
  it('un cas alterne ses versions chiffrées, un cas sans version reste tel quel', () => {
    const step = (answer: string) => ({ prompt: 'Decide', choices: [answer, 'no'], answer: 0, feedback: 'f' });
    const base: Exercise = { kind: 'case', key: 'u:x:2', unitId: 'u', title: 'T', scenario: 'A', steps: [step('cut')], explain: 'a' };
    const other = { scenario: 'B', steps: [step('keep')], explain: 'b' };
    const both: Exercise = { ...base, variants: [other] };
    expect(presentVariant(both, seen(0), () => 0, texts)).toBe(both);
    expect(presentVariant(both, seen(1), () => 0, texts)).toEqual({ ...base, ...other, form: 'variant 1' });
    expect(presentVariant(both, seen(2), () => 0, texts)).toBe(both);
    expect(presentVariant(base, seen(1), () => 0, texts)).toBe(base);
  });

  it('compte l’originale, les variantes et la vérification', () => {
    expect(formCount(q)).toBe(3);
    expect(formCount({ ...q, variants: undefined, choices: ['True', 'False'], answer: 0 })).toBe(1);
  });

  it('ne propose pas « vérifie » sur un énoncé négatif (double négation)', () => {
    for (const prompt of ['Which of these is NOT one of the 4 Ps?', 'What is wrong with this code?', "Which one doesn't belong?"]) {
      expect(formCount({ ...q, prompt, variants: undefined })).toBe(1);
    }
    expect(formCount({ ...q, variants: undefined })).toBe(2);
  });

  it('montre l’originale au premier passage et pour les autres exercices', () => {
    expect(presentVariant(q, undefined, () => 0, texts)).toBe(q);
    expect(presentVariant(q, seen(0), () => 0, texts)).toBe(q);
    expect(presentVariant(q, seen(3), () => 0, texts)).toBe(q);
    const order: Exercise = { kind: 'order', key: 'u:o', unitId: 'u', prompt: 'p', steps: ['a', 'b'] };
    expect(presentVariant(order, seen(1), () => 0, texts)).toBe(order);
  });

  it('pose la variante rédigée au deuxième passage', () => {
    const v = presentVariant(q, seen(1), () => 0, texts) as QcmExercise;
    expect(v).toEqual({ kind: 'qcm', key: q.key, unitId: 'u', cardId: 'c0', prompt: 'Google Ads belong to which P?', choices: ['Place', 'Promotion', 'Price'], answer: 1, explain: q.explain, form: 'variant 1' });
    const withOwn = presentVariant({ ...q, variants: [{ prompt: 'p2', choices: ['a', 'b', 'c'], answer: 0, explain: 'own', choiceCards: ['x', 'y', 'z'] }] }, seen(1), () => 0, texts) as QcmExercise;
    expect(withOwn.explain).toBe('own');
    expect(withOwn.choiceCards).toEqual(['x', 'y', 'z']);
  });

  it('propose la bonne réponse à vérifier', () => {
    const v = presentVariant(q, seen(2), () => 0.1, texts) as QcmExercise;
    expect(v.prompt).toBe('Which P covers SEO? | Promotion');
    expect(v.choices).toEqual(['Right', 'Wrong']);
    expect(v.answer).toBe(0);
    expect(v.explain).toBe(q.explain);
    expect(v.choiceCards).toEqual(['c0', 'c0']);
    expect(v.whyWrong).toBeUndefined();
    expect(v.form).toBe('check');
  });

  it('ou un piège, avec la bonne réponse en tête de l’explication', () => {
    const rolls = [0.9, 0.99];
    const v = presentVariant(q, seen(2), () => rolls.shift() as number, texts) as QcmExercise;
    expect(v.prompt).toBe('Which P covers SEO? | Product');
    expect(v.answer).toBe(1);
    expect(v.explain).toBe('Answer: Promotion. no Promotion is communication.');
    expect(v.choiceCards).toEqual(['c3', 'c0']);
    const bare = presentVariant({ ...q, variants: undefined, choiceCards: undefined, explain: undefined, whyWrong: undefined, answer: 2 }, seen(1), () => 0.6, texts) as QcmExercise;
    expect(bare.prompt).toBe('Which P covers SEO? | Place');
    expect(bare.explain).toBe('Answer: Price.');
    expect(bare.choiceCards).toBeUndefined();
  });
});

describe('la forme à taper', () => {
  const typed: QcmExercise = { ...q, typed: { answer: 'Promotion' } };

  it('s’ajoute à la rotation quand la réponse est courte', () => {
    expect(formCount(typed)).toBe(4);
    const v = presentVariant(typed, seen(3), () => 0, texts) as QcmExercise;
    expect(v.typedNow).toBe(true);
    expect(v.prompt).toBe(q.prompt);
    expect(v.form).toBe('typed');
    expect(presentVariant(typed, seen(4), () => 0, texts)).toBe(typed);
  });

  it('remplace « vérifie » sur un vrai/faux qui a une réponse courte', () => {
    const tf: QcmExercise = { ...typed, variants: undefined, choices: ['True', 'False'] };
    expect(formCount(tf)).toBe(2);
    expect((presentVariant(tf, seen(1), () => 0, texts) as QcmExercise).typedNow).toBe(true);
  });
});

describe('les pièges trop proches', () => {
  const out: QcmExercise = {
    kind: 'qcm',
    key: 'py:w:3',
    unitId: 'py',
    prompt: 'What does this print?',
    choices: ['5', '2 + 3', 'print(2 + 3)', '"5"'],
    answer: 0,
    explain: 'Python computes, then prints.',
    whyWrong: [null, 'The expression is computed.', 'That is echo.', 'print shows no quotes.'],
  };

  it('ne propose jamais à juger un piège qui ne diffère que par des guillemets', () => {
    for (const r of [0.6, 0.7, 0.8, 0.99]) {
      const rolls = [0.9, r];
      const v = presentVariant(out, seen(1), () => rolls.shift() as number, texts) as QcmExercise;
      expect(v.prompt).not.toContain('"5"');
    }
  });

  it('dit pourquoi le piège est faux', () => {
    const rolls = [0.9, 0];
    const v = presentVariant(out, seen(1), () => rolls.shift() as number, texts) as QcmExercise;
    expect(v.prompt).toBe('What does this print? | 2 + 3');
    expect(v.explain).toBe('Answer: 5. The expression is computed. Python computes, then prints.');
  });

  it('propose la bonne réponse quand tous les pièges sont trop proches', () => {
    const v = presentVariant({ ...out, choices: ['5', '"5"', " '5' "] }, seen(1), () => 0.9, texts) as QcmExercise;
    expect(v.answer).toBe(0);
    expect(v.prompt).toBe('What does this print? | 5');
  });
});

describe('une variante avec son propre code', () => {
  const code: QcmExercise = {
    kind: 'qcm',
    key: 'py:c:1',
    unitId: 'py',
    prompt: 'What does this print?',
    choices: ['5', '2 + 3', '23'],
    answer: 0,
    code: { lang: 'python', src: 'print(2 + 3)' },
    output: '5',
    variants: [
      { prompt: 'What does this print?', choices: ['12', '4 * 3', '43'], answer: 0, code: { lang: 'python', src: 'print(4 * 3)' }, output: '12' },
      { prompt: 'Same code, new words?', choices: ['5', '6', '7'], answer: 0 },
      { prompt: 'New code, no output', choices: ['a', 'b', 'c'], answer: 0, code: { lang: 'python', src: 'x = 1' } },
    ],
  };

  it('remplace le code et sa sortie', () => {
    const v = presentVariant(code, seen(1), () => 0, texts) as QcmExercise;
    expect(v.code?.src).toBe('print(4 * 3)');
    expect(v.output).toBe('12');
  });

  it('garde le code et la sortie de la question quand la variante n’en a pas', () => {
    const v = presentVariant(code, seen(2), () => 0, texts) as QcmExercise;
    expect(v.code?.src).toBe('print(2 + 3)');
    expect(v.output).toBe('5');
  });

  it('n’affiche pas la sortie de l’original sous un autre code', () => {
    const v = presentVariant(code, seen(3), () => 0, texts) as QcmExercise;
    expect(v.code?.src).toBe('x = 1');
    expect(v.output).toBeUndefined();
    const plain = presentVariant({ ...code, output: undefined }, seen(2), () => 0, texts) as QcmExercise;
    expect(plain.output).toBeUndefined();
  });
});
