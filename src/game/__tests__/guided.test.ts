import { applyAnswerAction, applyCardReview, applySessionEnd } from '../apply';
import {
  BLOCK_SECONDS,
  DAILY_DECK_CAP,
  DAILY_DUEL_CAP,
  DAILY_REVIEW_CAP,
  blockMinutes,
  countGuided,
  countLesson,
  dayRecap,
  guidedCaps,
  guidedLeft,
  guidedPlan,
  guidedToday,
  composeMixedSession,
  dueQuestions,
  guidedUnit,
  isMixedTurn,
  unitReadiness,
  nextGuidedBlock,
  pickLessonSubject,
  weakUnits,
  withLimit,
  type GuidedInput,
} from '../guided';
import { STUDY_GOAL_CHOICES, STUDY_PLAN_WEIGHTS } from '../study';
import { catalogFrom, emptyGuided, emptyProgress, emptyQuestionProgress, type Exercise } from '../types';
import { makeUnit } from './fixtures';

const D1 = '2026-11-27';
const D2 = '2026-11-28';

const q: Exercise = { kind: 'qcm', key: 'u1:x:1', unitId: 'u1', prompt: 'p', choices: ['a', 'b'], answer: 0 };

describe('compteurs du jour', () => {
  it('repart à zéro un nouveau jour mais garde la rotation', () => {
    let p = countGuided(emptyProgress(), 'deck', 3, D1);
    p = countLesson(p, 'marketing', 'm1', D1);
    p = countLesson(p, 'marketing', 'm1', D1);
    expect(p.guided).toEqual({ day: D1, deck: 3, review: 0, duels: 0, lessons: 2, units: ['m1'], lessonCounts: { marketing: 2 } });
    // Une révision mélangée compte sans marquer d'unité.
    expect(countLesson(p, 'marketing', null, D1).guided).toMatchObject({ lessons: 3, units: ['m1'], lessonCounts: { marketing: 3 } });
    // État d'avant la 1.7.1, sans la liste des unités du jour.
    const old = { ...p, guided: { ...p.guided, units: undefined as unknown as string[] } };
    expect(countLesson(old, 'ia', 'i1', D1).guided.units).toEqual(['i1']);
    const next = guidedToday(p.guided, D2);
    expect(next).toEqual({ ...emptyGuided(), day: D2, lessonCounts: { marketing: 2 } });
    expect(guidedToday(p.guided, D1)).toBe(p.guided);
    expect(guidedToday(undefined, D1).day).toBe(D1);
  });

  it('ne compte jamais en négatif', () => {
    expect(countGuided(emptyProgress(), 'duels', -2, D1).guided.duels).toBe(0);
  });

  it('calcule ce qui reste sous chaque plafond', () => {
    let p = countGuided(emptyProgress(), 'deck', DAILY_DECK_CAP + 2, D1);
    p = countGuided(p, 'review', 4, D1);
    p = countGuided(p, 'duels', 1, D1);
    expect(guidedLeft(p, D1)).toEqual({ deck: 0, review: DAILY_REVIEW_CAP - 4, duels: DAILY_DUEL_CAP - 1 });
    expect(guidedLeft(p, D2)).toEqual({ deck: DAILY_DECK_CAP, review: DAILY_REVIEW_CAP, duels: DAILY_DUEL_CAP });
    expect(guidedLeft(p, D1, guidedCaps(10))).toEqual({ deck: 0, review: 1, duels: 0 });
  });

  it('dose les révisions sur l’objectif : la moitié du temps au plus, sans dépasser les plafonds', () => {
    expect(guidedCaps(10)).toEqual({ deck: 5, review: 5, duels: 1 });
    expect(guidedCaps(20)).toEqual({ deck: 10, review: 10, duels: 2 });
    for (const goal of [40, 60, 120]) expect(guidedCaps(goal)).toEqual({ deck: DAILY_DECK_CAP, review: DAILY_REVIEW_CAP, duels: DAILY_DUEL_CAP });
    for (const goal of STUDY_GOAL_CHOICES) {
      const c = guidedCaps(goal);
      const seconds = c.deck * BLOCK_SECONDS.deck + c.review * BLOCK_SECONDS.review + c.duels * BLOCK_SECONDS.duels;
      expect(seconds).toBeLessThanOrEqual(goal * 30);
    }
  });

  it('la taille demandée ne dépasse jamais le plafond et ignore une adresse fausse', () => {
    expect(withLimit(20, '5')).toBe(5);
    expect(withLimit(3, '5')).toBe(3);
    for (const bad of [undefined, '', 'abc', '0', '-4']) expect(withLimit(20, bad)).toBe(20);
  });
});

describe('rotation des thèmes', () => {
  const all = ['marketing', 'ia', 'python', 'js', 'html', 'css', 'secu'];

  it('suit les poids sur la durée', () => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < 100; i += 1) {
      const id = pickLessonSubject(counts, all, STUDY_PLAN_WEIGHTS) as string;
      counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(counts).toEqual({ marketing: 30, ia: 25, python: 25, js: 8, html: 4, css: 4, secu: 4 });
  });

  it('commence par le plus gros poids et alterne les grands thèmes', () => {
    const counts: Record<string, number> = {};
    const order: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const id = pickLessonSubject(counts, all, STUDY_PLAN_WEIGHTS) as string;
      order.push(id);
      counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(order).toEqual(['marketing', 'ia', 'python']);
  });

  it('rattrape un thème en retard', () => {
    expect(pickLessonSubject({ marketing: 10, ia: 10, python: 0 }, ['marketing', 'ia', 'python'], STUDY_PLAN_WEIGHTS)).toBe('python');
  });

  it('ignore les matières sans leçon et accepte une matière inconnue', () => {
    expect(pickLessonSubject({}, [], STUDY_PLAN_WEIGHTS)).toBeNull();
    expect(pickLessonSubject({}, ['zzz', 'yyy'], {})).toBe('zzz');
    // À égalité de retard, le plus gros poids passe devant, quel que soit l'ordre donné.
    expect(pickLessonSubject({}, ['a', 'b'], { a: 1, b: 1 })).toBe('a');
    expect(pickLessonSubject({ a: 1, b: 1 }, ['a', 'b'], { a: 1, b: 1 })).toBe('a');
    // Retards égaux (0,5 chacun) : le poids 3 l'emporte sur le poids 1.
    expect(pickLessonSubject({ b: 1 }, ['a', 'b'], { a: 1, b: 3 })).toBe('b');
  });
});

describe('unité proposée', () => {
  const catalog = catalogFrom([
    { id: 'p1', subjectId: 'python' },
    { id: 'p2', subjectId: 'python' },
    { id: 'p3', subjectId: 'python' },
  ]);

  it('prend l’unité du chemin si elle n’a pas été faite aujourd’hui', () => {
    expect(guidedUnit('python', {}, catalog, [])).toBe('p1');
  });

  it('passe à l’unité ouverte suivante quand celle du chemin a été faite aujourd’hui', () => {
    expect(guidedUnit('python', { p1: 1 }, catalog, ['p1'])).toBe('p2');
  });

  it('attend demain quand la suivante est fermée ou que tout est fait', () => {
    expect(guidedUnit('python', {}, catalog, ['p1'])).toBeNull();
    expect(guidedUnit('python', { p1: 3, p2: 1 }, catalog, ['p2'])).toBe('p3');
    expect(guidedUnit('python', { p1: 3, p2: 3, p3: 3 }, catalog, ['p3'])).toBeNull();
    expect(guidedUnit('vide', {}, catalog, [])).toBeNull();
  });

  it('révise une leçon sur deux, ou dès que le chemin attend demain', () => {
    expect(isMixedTurn(10, 1, 'p3')).toBe(true);
    expect(isMixedTurn(10, 2, 'p3')).toBe(false);
    expect(isMixedTurn(9, 1, 'p3')).toBe(false);
    expect(isMixedTurn(5, 2, null)).toBe(true);
    expect(isMixedTurn(4, 1, null)).toBe(false);
  });

  it('mélange ce qui est à échéance dans les unités acquises, le plus en retard d’abord', () => {
    const [a1, a2, a3, a4] = makeUnit('p1', 4);
    const [b1] = makeUnit('p2', 1);
    const [c1] = makeUnit('p3', 1);
    const p = emptyProgress();
    const set = (e: Exercise, streak: number, nextStepOn: string | undefined, inReview = false) => {
      p.questions[e.key] = { ...emptyQuestionProgress(e.key), seen: 1, streak, nextStepOn, inReview };
    };
    set(a1, 4, '2026-11-13'); // 7 jours de retard sur 21
    set(a2, 2, '2026-11-14'); // 6 sur 3
    set(a3, 2, '2026-11-21'); // demain
    set(a4, 1, '2026-11-01', true); // dans la file « à revoir »
    set(b1, 0, undefined); // sauvegarde sans date
    set(c1, 1, '2026-11-01'); // unité pas encore acquise
    const [d1] = makeUnit('p4', 1);
    set(d1, 1, '2026-11-01'); // unité inconnue
    const due = dueQuestions(p, [a1, a2, a3, a4, b1, c1, d1, ...makeUnit('p5', 1)], { p1: 3, p2: 5, p3: 2 }, '2026-11-20');
    // b1, jamais réussie, passe devant a1, déjà réussie 4 fois.
    expect(due).toEqual([a2, b1, a1]);
    expect(composeMixedSession(due)).toEqual([a2, b1, a1]);
    expect(composeMixedSession(makeUnit('p1', 14))).toHaveLength(10);
  });

  it('repère les chapitres fragiles et y pioche d’abord', () => {
    const p = emptyProgress();
    const strong = makeUnit('p1', 6);
    const weak = makeUnit('p2', 6);
    const few = makeUnit('p3', 2);
    const set = (e: Exercise, inReview: boolean) => {
      p.questions[e.key] = { ...emptyQuestionProgress(e.key), seen: 1, streak: 2, nextStepOn: '2026-11-18', inReview };
    };
    strong.forEach((e, i) => set(e, i < 1));
    weak.forEach((e, i) => set(e, i < 3));
    few.forEach((e) => set(e, true));
    p.questions['p4:x'] = { ...emptyQuestionProgress('p4:x') };
    const all = [...strong, ...weak, ...few, { ...q, key: 'p4:x', unitId: 'p4' }, ...makeUnit('p5', 1)];
    // p3 : trop peu de questions vues pour juger.
    expect(weakUnits(p, all)).toEqual([
      { unitId: 'p2', seen: 6, missed: 3 },
      { unitId: 'p1', seen: 6, missed: 1 },
    ]);
    // Même retard partout : le chapitre fragile passe devant.
    expect(dueQuestions(p, all, { p1: 3, p2: 3, p3: 3 }, '2026-11-20').map((e) => e.unitId)).toEqual(['p2', 'p2', 'p2', 'p1', 'p1', 'p1', 'p1', 'p1']);
    // À part égale, le plus d'erreurs d'abord.
    const two = makeUnit('p6', 12);
    two.forEach((e, i) => set(e, i < 2));
    expect(weakUnits(p, [...strong, ...two]).map((u) => u.unitId)).toEqual(['p6', 'p1']);
  });

  it('fait le bilan du jour', () => {
    const p = emptyProgress();
    const at = (day: string) => new Date(`${day}T10:00:00`).toISOString();
    const set = (key: string, seen: string | null, right: boolean, miss?: string) => {
      p.questions[key] = { ...emptyQuestionProgress(key), seen: 1, lastSeenAt: seen, lastAnswerCorrect: right, lastMissAt: miss };
    };
    set('juste', at(D2), true);
    set('rattrapée', at(D2), true, at(D1));
    set('ratée', at(D2), false, at(D2));
    set('ratée puis juste', at(D2), true, at(D2));
    set('hier', at(D1), true);
    set('jamais', null, true);
    expect(dayRecap(p, D2)).toEqual({ questions: 4, recovered: 1, missed: 2 });
  });

  it('compte les questions prêtes à monter et le prochain jour', () => {
    const [a, b, c] = makeUnit('p1', 3);
    const p = emptyProgress();
    p.questions[a.key] = { ...emptyQuestionProgress(a.key), nextStepOn: '2026-11-22' };
    p.questions[b.key] = { ...emptyQuestionProgress(b.key), nextStepOn: '2026-11-21' };
    expect(unitReadiness(p, [a, b, c], '2026-11-20')).toEqual({ ready: { p1: 1 }, nextOn: { p1: '2026-11-21' } });
    expect(unitReadiness(p, [b, a], '2026-11-20').nextOn).toEqual({ p1: '2026-11-21' });
  });
});

describe('prochain bloc', () => {
  const base: GuidedInput = {
    left: { deck: 10, review: 10, duels: 5 },
    deckAvailable: 30,
    reviewAvailable: 25,
    duelsAvailable: 8,
    lessonSubject: 'marketing',
    lessonsDone: 0,
    minutesLeft: 60,
  };

  it('deck, puis erreurs, puis duels, puis leçons', () => {
    expect(nextGuidedBlock(base)).toEqual({ kind: 'deck', size: 10 });
    expect(nextGuidedBlock({ ...base, left: { ...base.left, deck: 0 } })).toEqual({ kind: 'review', size: 10 });
    expect(nextGuidedBlock({ ...base, deckAvailable: 0, reviewAvailable: 3 })).toEqual({ kind: 'review', size: 3 });
    expect(nextGuidedBlock({ ...base, deckAvailable: 0, reviewAvailable: 0 })).toEqual({ kind: 'duels', size: 5 });
    expect(nextGuidedBlock({ ...base, deckAvailable: 0, reviewAvailable: 0, duelsAvailable: 0 })).toEqual({ kind: 'lesson', subjectId: 'marketing', extra: false });
  });

  it('propose une leçon en plus après l\'objectif, et rien quand tout est fini', () => {
    const empty = { ...base, deckAvailable: 0, reviewAvailable: 0, duelsAvailable: 0 };
    expect(nextGuidedBlock({ ...empty, minutesLeft: 0, lessonsDone: 1 })).toEqual({ kind: 'lesson', subjectId: 'marketing', extra: true });
    expect(nextGuidedBlock({ ...empty, lessonSubject: null })).toEqual({ kind: 'done' });
  });

  it('garantit une leçon : elle passe devant quand il ne reste que son temps', () => {
    const lesson = { kind: 'lesson', subjectId: 'marketing', extra: false };
    expect(nextGuidedBlock({ ...base, minutesLeft: 6 })).toEqual(lesson);
    expect(nextGuidedBlock({ ...base, minutesLeft: 0 })).toEqual(lesson);
    expect(nextGuidedBlock({ ...base, minutesLeft: 7 }).kind).toBe('deck');
    // Déjà faite, ou aucune à proposer : l'ordre habituel.
    expect(nextGuidedBlock({ ...base, minutesLeft: 6, lessonsDone: 1 }).kind).toBe('deck');
    expect(nextGuidedBlock({ ...base, minutesLeft: 6, lessonSubject: null }).kind).toBe('deck');
  });

  it('annonce le programme restant', () => {
    // 60 min − (200 + 350 + 100) s de révisions : 49 min, soit 9 leçons.
    expect(guidedPlan(base)).toEqual({ deck: 10, review: 10, duels: 5, lesson: 9 });
    expect(guidedPlan({ ...base, minutesLeft: 0 }).lesson).toBe(1);
    expect(guidedPlan({ ...base, minutesLeft: 0, lessonsDone: 2 }).lesson).toBe(0);
    expect(guidedPlan({ ...base, lessonSubject: null }).lesson).toBe(0);
    expect(blockMinutes('deck', 1)).toBe(1);
    expect(blockMinutes('lesson', 2)).toBe(12);
  });
});

describe('branchements dans apply', () => {
  const now = new Date(`${D1}T10:00:00`);

  it('une erreur revue compte une fois, pas son rattrapage', () => {
    let p = applyAnswerAction(emptyProgress(), { question: q, correct: false, mode: 'review', chrono: false, now, creditedThisSession: false }).progress;
    p = applyAnswerAction(p, { question: q, correct: true, mode: 'review', chrono: false, now, creditedThisSession: false, retry: true }).progress;
    p = applyAnswerAction(p, { question: q, correct: true, mode: 'unit', chrono: false, now, creditedThisSession: false }).progress;
    expect(p.guided.review).toBe(1);
  });

  it('une carte du deck compte une fois par jour', () => {
    let p = applyCardReview(emptyProgress(), { cardId: 'c1', grade: 'again', now }).progress;
    p = applyCardReview(p, { cardId: 'c1', grade: 'good', now }).progress;
    expect(p.guided.deck).toBe(1);
  });

  it('une leçon d\'unité finie nourrit la rotation de sa matière', () => {
    const catalog = catalogFrom([{ id: 'u1', subjectId: 'python' }]);
    const end = (skipTest: boolean, unitId: string | null, questionCount = 10) =>
      applySessionEnd(emptyProgress(), { mode: 'unit', unitId, questionCount, correctCount: 8, chrono: false, now, questions: [q], catalog, skipTest, progressAtSessionStart: emptyProgress() }).progress.guided;
    expect(end(false, 'u1').lessonCounts).toEqual({ python: 1 });
    expect(end(false, 'u1').units).toEqual(['u1']);
    expect(end(true, 'u1').lessonCounts).toEqual({});
    expect(end(false, null).lessonCounts).toEqual({});
    expect(end(false, 'inconnue').lessonCounts).toEqual({});
    expect(end(false, 'u1', 1).lessonCounts).toEqual({});
  });
});
