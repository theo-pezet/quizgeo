import { unitTraits } from '../mastery';
import {
  ADDED_KEYS_ACRONYMS, ADDED_KEYS_GEO, ADDED_KEYS_IA, ADDED_KEYS_MARKETING, ADDED_KEYS_NEWS_2027,
  ADDED_KEYS_PYTHON, ADDED_KEYS_REPAIR, ADDED_KEYS_SECU, ADDED_KEYS_SEO, ADDED_KEYS_WEB, ADDED_KEYS_V1_5, ADDED_KEYS_V1_8, CODE_KEYS_V1_1, grandfatherNewExercises, migratePersistedProgress, migrateProgress, moveQuestionKeys, MOVED_KEYS_IA, MOVED_KEYS_MARKETING,
  MERGED_CARDS, MOVED_KEYS_PYTHON, MOVED_KEYS_SEO, MOVED_KEYS_V1_8, MOVED_KEYS_WEB,
} from '../migrations';
import { emptyCardState } from '../srs';
import { emptyProgress, emptyQuestionProgress, emptyUnitProgress, type Progress } from '../types';
import { makeExercise } from './fixtures';

describe('migrateProgress', () => {
  it('rend un état vide pour n’importe quoi d’autre qu’un objet', () => {
    expect(migrateProgress(null)).toEqual(emptyProgress());
    expect(migrateProgress('x')).toEqual(emptyProgress());
    expect(migrateProgress([1])).toEqual(emptyProgress());
  });

  it('complète une progression v0.1 sans énergie, gemmes, quêtes ni ligue', () => {
    const old = {
      schemaVersion: 1,
      xp: 340,
      questions: { k: { key: 'k', seen: 2, correct: 2, streak: 2, lastAnswerCorrect: true, lastSeenAt: null, inReview: false } },
      units: {},
      cards: {},
      streak: { current: 3, best: 5, lastActiveDay: '2026-09-09', freezes: 1, freezeUsedOn: [] },
      badges: { first_session: '2026-09-01T00:00:00.000Z' },
      counters: { sessionsCompleted: 4, reviewRecovered: 0, sourcesOpened: 0, chronoPerfects: 0, perfectSessions: 1, earlySessions: 0, nightSessions: 0, cardsReviewed: 3 },
      ads: { sessionsSinceLastAd: 4, lastAdAt: null, adsShown: 0 },
    };
    const p = migrateProgress(old);
    expect(p.xp).toBe(340);
    expect(p.streak.current).toBe(3);
    expect(p.counters.sessionsCompleted).toBe(4);
    expect(p.counters.questsCompleted).toBe(0);
    expect(p.questions.k.streak).toBe(2);
    expect(p.gems).toBe(0);
    expect('energy' in p).toBe(false);
    expect(p.quests).toEqual(emptyProgress().quests);
    expect(p.league).toEqual(emptyProgress().league);
    expect(p.boost).toEqual(emptyProgress().boost);
  });

  it('ignore une valeur d’un mauvais type et les clés inconnues', () => {
    const p = migrateProgress({ xp: 'beaucoup', gems: 12, foo: 1, streak: 'nope' });
    expect(p.xp).toBe(0);
    expect(p.gems).toBe(12);
    expect(p.streak).toEqual(emptyProgress().streak);
    expect('foo' in p).toBe(false);
  });

  it('est idempotente sur un état déjà à jour', () => {
    const current = emptyProgress();
    current.gems = 50;
    expect(migrateProgress(current)).toEqual(current);
  });
});

describe('v3 : exercices « lis le code » ajoutés en 1.1', () => {
  // py-1 en 1.0 : 4 exercices ; la 1.1 en ajoute 2.
  const oldKeys = ['py-1:def:a', 'py-1:def:b', 'py-1:term:a', 'py-1:x:1'];
  const added = { 'py-1': ['py-1:w:1', 'py-1:w:2'] };
  const exercises = [...oldKeys, ...added['py-1']].map((key) => makeExercise(key, 'py-1'));

  function v10(streak: number, latched = true): Progress {
    let p = emptyProgress();
    p = {
      ...p,
      units: { 'py-1': { ...emptyUnitProgress('py-1'), firstTraitEarned: latched } },
      questions: Object.fromEntries(
        oldKeys.map((key, i) => [
          key,
          { ...emptyQuestionProgress(key), seen: 5, correct: 5, streak, lastAnswerCorrect: true, lastSeenAt: `2026-0${i + 1}-15T10:00:00.000Z` },
        ]),
      ),
    };
    return p;
  }

  it('garde les couronnes d’une unité terminée en 1.0', () => {
    for (const streak of [1, 2, 3, 4, 5]) {
      const before = v10(streak);
      const crownsIn10 = unitTraits(before, 'py-1', exercises.slice(0, 4));
      // Sans migration, le contenu 1.1 fait retomber l'unité à 1 couronne.
      expect(unitTraits(before, 'py-1', exercises)).toBe(1);
      const after = grandfatherNewExercises(before, added);
      expect(unitTraits(after, 'py-1', exercises)).toBe(crownsIn10);
      expect(after.questions['py-1:w:1']).toEqual({
        key: 'py-1:w:1', seen: 1, correct: 1, streak, lastAnswerCorrect: true, lastSeenAt: '2026-04-15T10:00:00.000Z', inReview: false,
      });
    }
  });

  it('prend le streak le plus bas des anciens exercices', () => {
    const p = v10(4);
    p.questions['py-1:def:b'] = { ...p.questions['py-1:def:b'], streak: 2 };
    const after = grandfatherNewExercises(p, added);
    expect(after.questions['py-1:w:2'].streak).toBe(2);
    expect(unitTraits(after, 'py-1', exercises)).toBe(3);
  });

  it('ne touche pas une vraie réponse de la 1.1 et ne fait jamais baisser une couronne', () => {
    const p = v10(3);
    p.questions['py-1:w:1'] = { ...emptyQuestionProgress('py-1:w:1'), seen: 1, streak: 0, lastAnswerCorrect: false, inReview: true, lastSeenAt: '2026-09-01T10:00:00.000Z' };
    const after = grandfatherNewExercises(p, added);
    expect(after.questions['py-1:w:1']).toBe(p.questions['py-1:w:1']);
    expect(after.questions['py-1:w:2'].streak).toBe(3);
    expect(unitTraits(after, 'py-1', exercises)).toBe(unitTraits(p, 'py-1', exercises));
  });

  it('laisse intactes les unités non acquises, pas commencées, ou sans streak', () => {
    const notLatched = v10(3, false);
    expect(grandfatherNewExercises(notLatched, added)).toBe(notLatched);
    const zero = v10(0);
    expect(grandfatherNewExercises(zero, added)).toBe(zero);
    const empty = { ...emptyProgress(), units: { 'py-1': { ...emptyUnitProgress('py-1'), firstTraitEarned: true } } };
    expect(grandfatherNewExercises(empty, added)).toBe(empty);
    // Clé d'une autre unité au préfixe proche (« py-10: ») : ignorée.
    const other = v10(3);
    const onlyOther = { ...other, questions: { 'py-10:def:a': { ...other.questions['py-1:def:a'], key: 'py-10:def:a' } } };
    expect(grandfatherNewExercises(onlyOther, added)).toBe(onlyOther);
  });

  it('ignore des entrées illisibles', () => {
    const p = v10(3);
    const broken = { ...p, questions: { ...p.questions, 'py-1:bad': null, 'py-1:nan': { key: 'py-1:nan', streak: 'x' } } } as unknown as Progress;
    const after = grandfatherNewExercises(broken, added);
    expect(after.questions['py-1:w:1'].streak).toBe(3);
    const noDate = v10(2);
    for (const key of oldKeys) noDate.questions[key] = { ...noDate.questions[key], lastSeenAt: null };
    expect(grandfatherNewExercises(noDate, added).questions['py-1:w:1'].lastSeenAt).toBeNull();
  });

  it('est idempotente', () => {
    const once = grandfatherNewExercises(v10(3), added);
    expect(grandfatherNewExercises(once, added)).toBe(once);
  });

  it('la liste figée compte les 529 exercices des 45 unités, tous préfixés par leur unité', () => {
    const units = Object.keys(CODE_KEYS_V1_1);
    expect(units).toHaveLength(45);
    const keys = units.flatMap((u) => CODE_KEYS_V1_1[u].map((k) => [u, k] as const));
    expect(keys).toHaveLength(529);
    expect(new Set(keys.map(([, k]) => k)).size).toBe(529);
    for (const [u, k] of keys) expect(k.startsWith(`${u}:`)).toBe(true);
  });

  it('migratePersistedProgress ne l’applique qu’en venant d’une version antérieure à 3', () => {
    const raw = {
      ...v10(3),
      units: { 'py-1': { ...emptyUnitProgress('py-1'), firstTraitEarned: true } },
      questions: { 'py-1:def:a': { ...emptyQuestionProgress('py-1:def:a'), seen: 1, streak: 3 } },
    };
    const from2 = migratePersistedProgress(raw, 2);
    expect(from2.questions['py-1:w:1']?.streak).toBe(4);
    expect(from2.questions['py-1:w:10']?.streak).toBe(4);
    const from0 = migratePersistedProgress(raw, 0);
    expect(from0.questions['py-1:w:1']?.streak).toBe(4);
    const from3 = migratePersistedProgress(raw, 3);
    expect(from3.questions['py-1:w:1']).toBeUndefined();
    expect(migratePersistedProgress(undefined, 2)).toEqual(emptyProgress());
  });

  it('v4 : les unités IA acquises gardent leurs couronnes malgré les questions de la 1.4.3', () => {
    const [added] = ADDED_KEYS_V1_5['ia-1'];
    const raw = {
      ...emptyProgress(),
      units: { 'ia-1': { ...emptyUnitProgress('ia-1'), firstTraitEarned: true } },
      questions: { 'ia-1:def:ia-hallucination': { ...emptyQuestionProgress('ia-1:def:ia-hallucination'), seen: 2, streak: 2 } },
    };
    expect(migratePersistedProgress(raw, 3).questions[added]?.streak).toBe(2);
    expect(migratePersistedProgress(raw, 4).questions[added]).toBeUndefined();
  });

  it('v5 : l’objectif par défaut de 1 h 30 devient 1 h, un autre objectif est gardé, et la séance guidée apparaît', () => {
    const at = (goalMinutes: number) => ({ ...emptyProgress(), study: { ...emptyProgress().study, goalMinutes } });
    expect(migratePersistedProgress(at(90), 4).study.goalMinutes).toBe(60);
    expect(migratePersistedProgress(at(120), 4).study.goalMinutes).toBe(120);
    expect(migratePersistedProgress(at(90), 5).study.goalMinutes).toBe(90);
    const { guided: _g, confusions: _c, ...old } = emptyProgress();
    const migrated = migratePersistedProgress(old, 4);
    expect(migrated.guided).toEqual(emptyProgress().guided);
    expect(migrated.confusions).toEqual({});
  });

  it('v6 : le chapitre local SEO garde ses couronnes, et les questions ASO partent avec leur progression', () => {
    const [from, to] = Object.entries(MOVED_KEYS_V1_8)[0];
    const kept = 'mkt-local-1:x:1';
    const question = (key: string, streak: number) => ({ ...emptyQuestionProgress(key), seen: 5, correct: 5, streak, lastAnswerCorrect: true });
    const raw = {
      ...emptyProgress(),
      units: { 'mkt-local-1': { ...emptyUnitProgress('mkt-local-1'), firstTraitEarned: true } },
      questions: { [kept]: question(kept, 3), [from]: question(from, 5) },
    };
    const after = migratePersistedProgress(raw, 5);
    expect(after.questions[from]).toBeUndefined();
    expect(after.questions[to]).toEqual(question(to, 6));
    const exercises = [kept, ...ADDED_KEYS_V1_8['mkt-local-1']].map((key) => makeExercise(key, 'mkt-local-1'));
    expect(unitTraits(after, 'mkt-local-1', exercises)).toBe(4);
    expect(migratePersistedProgress(after, 17)).toEqual(after);
    expect(migratePersistedProgress(raw, 6).questions[from]).toBeDefined();
  });

  it('v7 : chaque chapitre SEO acquis garde ses couronnes, même quand il reçoit une question d’un chapitre jamais joué', () => {
    const question = (key: string, streak: number) => ({ ...emptyQuestionProgress(key), seen: 5, correct: 5, streak, lastAnswerCorrect: true });
    const oldKeys = (unitId: string) => [...Object.keys(MOVED_KEYS_SEO).filter((k) => k.startsWith(`${unitId}:`)), `${unitId}:match:0`];
    const raw = {
      ...emptyProgress(),
      units: { 'mkt-seo-1': { ...emptyUnitProgress('mkt-seo-1'), firstTraitEarned: true } },
      questions: Object.fromEntries([
        ...oldKeys('mkt-seo-1').map((k) => [k, question(k, 3)]),
        ...oldKeys('mkt-seo-3').map((k) => [k, question(k, 0)]),
      ]),
    };
    const after = migratePersistedProgress(raw, 6);
    const exercises = ['mkt-seo-1:match:0', ...ADDED_KEYS_SEO['mkt-seo-1']].map((key) => makeExercise(key, 'mkt-seo-1'));
    expect(unitTraits(after, 'mkt-seo-1', exercises)).toBe(4);
    for (const [from, to] of Object.entries(MOVED_KEYS_SEO)) {
      expect(after.questions[from]).toBeUndefined();
      if (raw.questions[from]) expect(after.questions[to]).toBeDefined();
    }
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v8 : le chapitre GEO acquis garde ses couronnes malgré ses nouvelles questions', () => {
    const old = Array.from({ length: 9 }, (_, i) => `mkt-geo-1:x:${i + 1}`);
    const raw = {
      ...emptyProgress(),
      units: { 'mkt-geo-1': { ...emptyUnitProgress('mkt-geo-1'), firstTraitEarned: true } },
      questions: Object.fromEntries(old.map((k) => [k, { ...emptyQuestionProgress(k), seen: 5, correct: 5, streak: 3, lastAnswerCorrect: true }])),
    };
    const exercises = [...old, ...ADDED_KEYS_GEO['mkt-geo-1']].map((key) => makeExercise(key, 'mkt-geo-1'));
    expect(unitTraits(migratePersistedProgress(raw, 7), 'mkt-geo-1', exercises)).toBe(4);
    expect(unitTraits(migratePersistedProgress(raw, 8), 'mkt-geo-1', exercises)).toBeLessThan(4);
  });

  it('v9 : un chapitre de marketing réécrit garde ses couronnes, et chaque question déplacée garde sa progression', () => {
    const old = [...Object.keys(MOVED_KEYS_MARKETING).filter((k) => k.startsWith('mkt-paid-2:')), 'mkt-paid-2:match:0'];
    const raw = {
      ...emptyProgress(),
      units: { 'mkt-paid-2': { ...emptyUnitProgress('mkt-paid-2'), firstTraitEarned: true } },
      questions: Object.fromEntries(old.map((k) => [k, { ...emptyQuestionProgress(k), seen: 5, correct: 5, streak: 3, lastAnswerCorrect: true }])),
    };
    const after = migratePersistedProgress(raw, 8);
    const exercises = ['mkt-paid-2:match:0', ...ADDED_KEYS_MARKETING['mkt-paid-2']].map((key) => makeExercise(key, 'mkt-paid-2'));
    expect(unitTraits(after, 'mkt-paid-2', exercises)).toBe(4);
    for (const k of old.slice(0, -1)) expect(after.questions[MOVED_KEYS_MARKETING[k]]).toBeDefined();
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v10 : un chapitre d’IA réécrit garde ses couronnes, et chaque question déplacée garde sa progression', () => {
    const old = [...Object.keys(MOVED_KEYS_IA).filter((k) => k.startsWith('ia-6:')), 'ia-6:match:0'];
    const raw = {
      ...emptyProgress(),
      units: { 'ia-6': { ...emptyUnitProgress('ia-6'), firstTraitEarned: true } },
      questions: Object.fromEntries(old.map((k) => [k, { ...emptyQuestionProgress(k), seen: 5, correct: 5, streak: 3, lastAnswerCorrect: true }])),
    };
    const after = migratePersistedProgress(raw, 9);
    const exercises = ['ia-6:match:0', ...ADDED_KEYS_IA['ia-6']].map((key) => makeExercise(key, 'ia-6'));
    expect(old.length).toBeGreaterThan(1);
    expect(unitTraits(after, 'ia-6', exercises)).toBe(4);
    for (const k of old.slice(0, -1)) expect(after.questions[MOVED_KEYS_IA[k]]).toBeDefined();
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v11 : un chapitre de Python réécrit garde ses couronnes, et chaque question déplacée garde sa progression', () => {
    const old = [...Object.keys(MOVED_KEYS_PYTHON).filter((k) => k.startsWith('py-2:')), 'py-2:match:0'];
    const raw = {
      ...emptyProgress(),
      units: { 'py-2': { ...emptyUnitProgress('py-2'), firstTraitEarned: true } },
      questions: Object.fromEntries(old.map((k) => [k, { ...emptyQuestionProgress(k), seen: 5, correct: 5, streak: 3, lastAnswerCorrect: true }])),
    };
    const after = migratePersistedProgress(raw, 10);
    const exercises = ['py-2:match:0', ...ADDED_KEYS_PYTHON['py-2']].map((key) => makeExercise(key, 'py-2'));
    expect(old.length).toBeGreaterThan(1);
    expect(unitTraits(after, 'py-2', exercises)).toBe(4);
    for (const k of old.slice(0, -1)) expect(after.questions[MOVED_KEYS_PYTHON[k]]).toBeDefined();
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v12 : un chapitre du web réécrit garde ses couronnes, et chaque question déplacée garde sa progression', () => {
    const old = [...Object.keys(MOVED_KEYS_WEB).filter((k) => k.startsWith('html-start-1:')), 'html-start-1:match:0'];
    const raw = {
      ...emptyProgress(),
      units: { 'html-start-1': { ...emptyUnitProgress('html-start-1'), firstTraitEarned: true } },
      questions: Object.fromEntries(old.map((k) => [k, { ...emptyQuestionProgress(k), seen: 5, correct: 5, streak: 3, lastAnswerCorrect: true }])),
    };
    const after = migratePersistedProgress(raw, 11);
    const exercises = ['html-start-1:match:0', ...ADDED_KEYS_WEB['html-start-1']].map((key) => makeExercise(key, 'html-start-1'));
    expect(old.length).toBeGreaterThan(1);
    expect(unitTraits(after, 'html-start-1', exercises)).toBe(4);
    for (const k of old.slice(0, -1)) expect(after.questions[MOVED_KEYS_WEB[k]]).toBeDefined();
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v13 : un chapitre de sécurité complété garde ses couronnes', () => {
    const old = ['sec-1:x:1', 'sec-1:x:2', 'sec-1:match:0'];
    const raw = {
      ...emptyProgress(),
      units: { 'sec-1': { ...emptyUnitProgress('sec-1'), firstTraitEarned: true } },
      questions: Object.fromEntries(old.map((k) => [k, { ...emptyQuestionProgress(k), seen: 5, correct: 5, streak: 3, lastAnswerCorrect: true }])),
    };
    const after = migratePersistedProgress(raw, 12);
    const exercises = [...old, ...ADDED_KEYS_SECU['sec-1']].map((key) => makeExercise(key, 'sec-1'));
    expect(unitTraits(after, 'sec-1', exercises)).toBe(4);
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v14 : aucune couronne ne baisse avec les nouveaux paliers', () => {
    const exercises = ['u:a', 'u:b'].map((key) => makeExercise(key, 'u'));
    // L'ancienne règle : le streak minimal, 1 à 4, donnait 2 à 5 couronnes.
    for (const a of [1, 2, 3, 4, 5]) {
      for (const b of [1, 2, 3, 4, 5]) {
        const raw = { ...emptyProgress(), questions: Object.fromEntries([a, b].map((streak, i) => [exercises[i].key, { ...emptyQuestionProgress(exercises[i].key), seen: 5, streak }])) };
        expect(unitTraits(migratePersistedProgress(raw, 13), 'u', exercises)).toBe(Math.min(4, a, b) + 1);
      }
    }
  });

  it('v15 : un chapitre complété garde ses couronnes, une carte en double transmet sa mémoire', () => {
    const [unit, added] = Object.entries(ADDED_KEYS_REPAIR)[0];
    const [twin, kept] = Object.entries(MERGED_CARDS)[0];
    const old = `${unit}:x:0`;
    const raw = {
      ...emptyProgress(),
      units: { [unit]: { ...emptyUnitProgress(unit), firstTraitEarned: true } },
      questions: { [old]: { ...emptyQuestionProgress(old), seen: 5, correct: 5, streak: 4, lastAnswerCorrect: true } },
      cards: { [twin]: { ...emptyCardState(twin), intervalDays: 9 } },
    };
    const after = migratePersistedProgress(raw, 14);
    expect(unitTraits(after, unit, [old, ...added].map((key) => makeExercise(key, unit)))).toBe(4);
    expect(after.cards).toEqual({ [kept]: { ...raw.cards[twin], id: kept } });
    // La carte gardée a déjà sa mémoire : elle l'emporte.
    const both = { ...raw, cards: { ...raw.cards, [kept]: emptyCardState(kept) } };
    expect(migratePersistedProgress(both, 14).cards).toEqual({ [kept]: emptyCardState(kept) });
    expect(migratePersistedProgress(after, 17)).toEqual(after);
  });

  it('v16 : un chapitre acquis garde ses couronnes avec les cartes AEO, LLMO, CRO et SXO', () => {
    for (const [unit, added] of Object.entries(ADDED_KEYS_ACRONYMS)) {
      const old = `${unit}:x:0`;
      const raw = {
        ...emptyProgress(),
        units: { [unit]: { ...emptyUnitProgress(unit), firstTraitEarned: true } },
        questions: { [old]: { ...emptyQuestionProgress(old), seen: 5, correct: 5, streak: 4, lastAnswerCorrect: true } },
      };
      const exercises = [old, ...added].map((key) => makeExercise(key, unit));
      const after = migratePersistedProgress(raw, 15);
      expect(unitTraits(after, unit, exercises)).toBe(unitTraits(raw, unit, exercises.slice(0, 1)));
      expect(unitTraits(raw, unit, exercises)).toBeLessThan(unitTraits(after, unit, exercises));
      expect(migratePersistedProgress(after, 17)).toEqual(after);
    }
  });

  it('v17 : un chapitre acquis garde ses couronnes avec les cartes d’actualité de janvier 2027', () => {
    for (const [unit, added] of Object.entries(ADDED_KEYS_NEWS_2027)) {
      const old = `${unit}:x:0`;
      const raw = {
        ...emptyProgress(),
        units: { [unit]: { ...emptyUnitProgress(unit), firstTraitEarned: true } },
        questions: { [old]: { ...emptyQuestionProgress(old), seen: 5, correct: 5, streak: 4, lastAnswerCorrect: true } },
      };
      const exercises = [old, ...added].map((key) => makeExercise(key, unit));
      const after = migratePersistedProgress(raw, 16);
      expect(unitTraits(after, unit, exercises)).toBe(unitTraits(raw, unit, exercises.slice(0, 1)));
      expect(unitTraits(raw, unit, exercises)).toBeLessThan(unitTraits(after, unit, exercises));
      expect(migratePersistedProgress(after, 17)).toEqual(after);
    }
  });

  it('moveQuestionKeys n’écrase jamais une réponse déjà donnée sous la nouvelle clé', () => {
    const p = { ...emptyProgress(), questions: { a: emptyQuestionProgress('a'), b: { ...emptyQuestionProgress('b'), seen: 3 } } };
    expect(moveQuestionKeys(p, { a: 'b' }).questions).toEqual({ b: p.questions.b });
  });
});
