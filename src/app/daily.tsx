import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { CATALOG } from '@/content';
import { duelsFor } from '@/content/duels';
import { useContent } from '@/content/useContent';
import { useActiveSubjects } from '@/content/useSubjects';
import {
  BREAK_SECONDS,
  DAILY_NEW_CARDS,
  STUDY_PLAN_WEIGHTS,
  addDays,
  allUnitTraits,
  blockMinutes,
  composeDeckSession,
  dayRecap,
  guidedCaps,
  guidedLeft,
  guidedPlan,
  guidedToday,
  guidedUnit,
  dueQuestions,
  isMixedTurn,
  nextGuidedBlock,
  pickLessonSubject,
  reviewQueueSize,
  studyTarget,
  toDayKey,
  weakUnits,
  type GuidedBlock,
  type GuidedPlan,
} from '@/game';
import { exitSession } from '@/features/session/exit';
import { useT } from '@/i18n';
import { useProgress } from '@/store/progress';
import { useVisibleProgress } from '@/store/useVisibleProgress';
import { Button, Card, Icon, type IconName, ProgressBar, Screen, Text, space, useColors } from '@/ui';

/**
 * La séance guidée : l'appli enchaîne deck, erreurs, duels puis leçons
 * jusqu'à l'objectif du jour, avec une pause entre deux blocs (voir
 * src/game/guided.ts). La pause se conseille, elle ne s'impose pas. Elle ne
 * dépend pas de l'heure : on l'ouvre quand on veut, on s'arrête après
 * n'importe quel bloc, on reprend au suivant. Elle finit par un bilan :
 * quand l'objectif vient d'être atteint, ou quand on s'arrête.
 */
export default function DailyRoute() {
  const colors = useColors();
  const t = useT();
  const { CARD_BY_ID, EXERCISES, EXERCISE_BY_KEY, UNIT_BY_ID, SUBJECT_BY_ID, cardIdsOf, exercisesOfSubject } = useContent();
  const subjects = useActiveSubjects();
  const progress = useVisibleProgress();
  const tick = useProgress((s) => s.tick);
  const now = new Date();
  const today = toDayKey(now);

  // Pause : lancée au retour d'un bloc, jamais à l'ouverture. Elle se règle
  // sur l'heure de fin, pas sur un décompte : téléphone en veille, la minute
  // continue de s'écouler, et elle est finie au réveil si elle devait l'être.
  const launched = useRef(false);
  // L'objectif était-il déjà atteint au lancement du bloc ?
  const metBefore = useRef(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [breakEnd, setBreakEnd] = useState<number | null>(null);
  const [clock, setClock] = useState(Date.now());
  useFocusEffect(
    useCallback(() => {
      tick();
      if (launched.current) {
        launched.current = false;
        setBreakEnd(Date.now() + BREAK_SECONDS * 1000);
        setClock(Date.now());
        const day = toDayKey(new Date());
        if (!metBefore.current && useProgress.getState().progress.study.metOn === day) setRecapOpen(true);
      }
    }, [tick]),
  );
  const breakLeft = breakEnd === null ? 0 : Math.max(0, Math.ceil((breakEnd - clock) / 1000));
  useEffect(() => {
    if (breakLeft <= 0) return undefined;
    const timer = setTimeout(() => setClock(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [breakLeft, clock]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setClock(Date.now());
    });
    return () => sub.remove();
  }, []);

  const g = guidedToday(progress.guided, today);
  const studyDay = progress.study.day === today;
  const doneMinutes = studyDay ? Math.floor(progress.study.seconds / 60) : 0;
  const target = studyTarget(progress.study);
  const goalMet = progress.study.metOn === today;
  const left = guidedLeft(progress, today, guidedCaps(progress.study.goalMinutes));
  const minutesLeft = goalMet ? 0 : Math.max(0, target - (studyDay ? progress.study.seconds / 60 : 0));

  // Une leçon sans unité est une révision mélangée.
  const { block, plan }: { block: GuidedBlock & { unitId?: string }; plan: GuidedPlan } = useMemo(() => {
    const ids = subjects.flatMap((s) => cardIdsOf(s.id));
    const deckAvailable = composeDeckSession(progress.cards, ids, today, Math.random, { limit: left.deck, newLimit: Math.min(DAILY_NEW_CARDS, left.deck) }).length;
    const traits = allUnitTraits(progress, EXERCISES, CATALOG, today);
    const unitOf = new Map<string, string | undefined>();
    for (const s of subjects) {
      const unit = guidedUnit(s.id, traits, CATALOG, g.units ?? []);
      if (isMixedTurn(dueQuestions(progress, exercisesOfSubject(s.id), traits, today).length, g.lessonCounts[s.id] ?? 0, unit)) unitOf.set(s.id, undefined);
      else if (unit && UNIT_BY_ID.has(unit)) unitOf.set(s.id, unit);
    }
    const lessonSubject = pickLessonSubject(g.lessonCounts, [...unitOf.keys()], STUDY_PLAN_WEIGHTS);
    const input = {
      left,
      deckAvailable,
      reviewAvailable: reviewQueueSize(progress, EXERCISE_BY_KEY, today),
      duelsAvailable: duelsFor(progress, CARD_BY_ID, today, left.duels, Math.random).length,
      lessonSubject,
      lessonsDone: g.lessons,
      minutesLeft,
    };
    const next = nextGuidedBlock(input);
    return { block: next.kind === 'lesson' ? { ...next, unitId: unitOf.get(next.subjectId) } : next, plan: guidedPlan(input) };
    // Recalculé quand la progression change (retour d'un bloc).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, today, subjects]);

  const start = () => {
    launched.current = true;
    metBefore.current = goalMet;
    switch (block.kind) {
      case 'deck':
        router.push({ pathname: '/deck/review', params: { limit: block.size } });
        return;
      case 'review':
        router.push({ pathname: '/session/review', params: { limit: block.size } });
        return;
      case 'duels':
        router.push({ pathname: '/session/duels', params: { limit: block.size } });
        return;
      case 'lesson':
        if (block.unitId) router.push({ pathname: '/session/[unitId]', params: { unitId: block.unitId } });
        else router.push({ pathname: '/session/mixed', params: { subjectId: block.subjectId } });
        return;
      case 'done':
        return;
    }
  };

  const subject = block.kind === 'lesson' ? SUBJECT_BY_ID.get(block.subjectId) : undefined;
  const unit = block.kind === 'lesson' && block.unitId ? UNIT_BY_ID.get(block.unitId) : undefined;
  const title =
    block.kind === 'deck' ? t('guided.block.deck', { count: block.size })
    : block.kind === 'review' ? t('guided.block.review', { count: block.size })
    : block.kind === 'duels' ? t('guided.block.duels', { count: block.size })
    : block.kind === 'lesson' ? t(!block.unitId ? 'guided.block.mixed' : block.extra ? 'guided.block.extra' : 'guided.block.lesson', { subject: subject ? `${subject.emoji} ${subject.title}` : block.subjectId })
    : t('guided.block.done');
  const body =
    block.kind === 'deck' ? t('guided.block.deck.body')
    : block.kind === 'review' ? t('guided.block.review.body')
    : block.kind === 'duels' ? t('guided.block.duels.body')
    : block.kind === 'lesson' ? (unit?.title ?? t('guided.block.mixed.body'))
    : t('guided.block.done.body');
  const resting = breakLeft > 0;
  const minutes = Math.floor(breakLeft / 60);
  const seconds = String(breakLeft % 60).padStart(2, '0');

  // Le programme du jour : ce qui est fait, ce qui vient, ce qui reste.
  const rows = (
    [
      { kind: 'deck', done: g.deck },
      { kind: 'review', done: g.review },
      { kind: 'duels', done: g.duels },
      { kind: 'lesson', done: g.lessons },
    ] as const
  )
    .map((r) => ({ ...r, todo: plan[r.kind] }))
    .filter((r) => r.done + r.todo > 0);
  const planMinutes = rows.reduce((sum, r) => sum + (r.todo > 0 ? blockMinutes(r.kind, r.todo) : 0), 0);

  const worked = g.deck + g.review + g.duels + g.lessons > 0;

  if (recapOpen) {
    const recap = dayRecap(progress, today);
    const weak = weakUnits(progress, EXERCISES).slice(0, 3);
    const tomorrow = addDays(today, 1);
    const next = guidedLeft(progress, tomorrow, guidedCaps(progress.study.goalMinutes));
    const cards = composeDeckSession(progress.cards, subjects.flatMap((s) => cardIdsOf(s.id)), tomorrow, Math.random, { limit: next.deck, newLimit: Math.min(DAILY_NEW_CARDS, next.deck) }).length;
    const mistakes = Math.min(next.review, reviewQueueSize(progress, EXERCISE_BY_KEY, tomorrow));
    const learned = (g.units ?? []).map((id) => UNIT_BY_ID.get(id)?.title).filter((x): x is string => x !== undefined);
    const lines = [
      learned.length > 0 ? t('guided.recap.lessons', { titles: learned.join(', ') }) : null,
      recap.questions > 0 ? t('guided.recap.questions', { count: recap.questions }) : null,
      g.deck > 0 ? t('guided.recap.cards', { count: g.deck }) : null,
      recap.recovered > 0 ? t('guided.recap.recovered', { count: recap.recovered }) : null,
    ].filter((x): x is string => x !== null);
    return (
      <Screen
        footer={
          <View style={styles.footer}>
            <Button label={t('guided.recap.finish')} onPress={exitSession} />
            {block.kind !== 'done' && <Button label={t('guided.recap.more')} tone="secondary" onPress={() => setRecapOpen(false)} />}
          </View>
        }>
        <Text variant="title">{t('guided.recap.title')}</Text>
        <Card>
          <Text variant="bodyBold">{goalMet ? t('guided.goal.met') : t('guided.goal', { done: doneMinutes, target })}</Text>
          {lines.map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </Card>
        <Card>
          <Text variant="bodyBold">{t('guided.recap.weak')}</Text>
          {recap.missed > 0 && <Text>{t('guided.recap.missed', { count: recap.missed })}</Text>}
          {weak.map((u) => (
            <Text key={u.unitId}>{t('guided.recap.unit', { unit: UNIT_BY_ID.get(u.unitId)?.title ?? u.unitId, missed: u.missed, seen: u.seen })}</Text>
          ))}
          <Text variant="small" secondary>
            {t(recap.missed > 0 || weak.length > 0 ? 'guided.recap.weak.body' : 'guided.recap.weak.none')}
          </Text>
        </Card>
        <Card>
          <Text variant="bodyBold">{t('guided.recap.tomorrow')}</Text>
          {cards > 0 && <Text>{t('guided.block.deck', { count: cards })}</Text>}
          {mistakes > 0 && <Text>{t('guided.block.review', { count: mistakes })}</Text>}
          <Text>{t('guided.recap.tomorrow.lesson')}</Text>
        </Card>
      </Screen>
    );
  }

  const footer = (
    <View style={styles.footer}>
      {block.kind !== 'done' && (
        <Button
          label={resting ? t('guided.break.skip') : !worked ? t('guided.start') : t('guided.next')}
          tone={resting ? 'secondary' : 'primary'}
          onPress={start}
        />
      )}
      <Button label={t('guided.stop')} tone="secondary" onPress={() => (worked ? setRecapOpen(true) : exitSession())} />
    </View>
  );

  return (
    <Screen footer={footer}>
      <View style={styles.top}>
        <Pressable onPress={exitSession} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('common.close')}>
          <Icon name="close" size={26} color={colors.textSecondary} />
        </Pressable>
        <Text variant="title">{t('guided.title')}</Text>
      </View>

      <Card>
        <Text variant="bodyBold">{goalMet ? t('guided.goal.met') : t('guided.goal', { done: doneMinutes, target })}</Text>
        <ProgressBar ratio={Math.min(1, doneMinutes / Math.max(1, target))} color={goalMet ? colors.success : colors.primary} height={12} />
      </Card>

      {resting && (
        <Card>
          <Text variant="h2">{t('guided.break.title', { time: `${minutes}:${seconds}` })}</Text>
          <Text secondary>{t('guided.break.body')}</Text>
        </Card>
      )}

      <Card>
        <Text variant="small" secondary>
          {t('guided.upnext')}
        </Text>
        <Text variant="h2">{title}</Text>
        {body !== '' && <Text secondary>{body}</Text>}
      </Card>

      {rows.length > 0 && (
        <Card>
          <Text variant="bodyBold">{planMinutes > 0 ? t('guided.plan.left', { n: planMinutes }) : t('guided.plan')}</Text>
          {rows.map((r) => {
            const current = r.kind === block.kind;
            const icon: IconName = r.todo === 0 && !current ? 'checkmark-circle' : current ? 'play-circle' : 'ellipse-outline';
            return (
              <View key={r.kind} style={styles.row}>
                <Icon name={icon} size={20} color={r.todo === 0 && !current ? colors.success : current ? colors.primary : colors.textSecondary} />
                <Text variant={current ? 'bodyBold' : 'body'} style={styles.rowLabel}>
                  {t(`guided.plan.${r.kind}`, { done: r.done, total: r.done + r.todo })}
                </Text>
                <Text variant="small" secondary>
                  {r.todo > 0 ? t('guided.plan.minutes', { n: blockMinutes(r.kind, r.todo) }) : t('guided.plan.done')}
                </Text>
              </View>
            );
          })}
        </Card>
      )}

      <Text variant="small" secondary>
        {t('guided.rules')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  footer: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  rowLabel: { flex: 1 },
});
