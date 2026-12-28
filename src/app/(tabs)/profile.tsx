import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Platform, Share, StyleSheet, Switch, View } from 'react-native';

import { CATALOG, contentFor } from '@/content';
import { useContent } from '@/content/useContent';
import { useActiveSubjects } from '@/content/useSubjects';
import { BADGES, MAX_FREEZES, MONTHLY_TARGET, SHOP, STUDY_GOAL_CHOICES, allUnitTraits, boostMinutesLeft, buyBoost, buyFreeze, deckStats, displayedStreak, lastWeekMinutes, setStudyGoal, isActiveToday, levelProgress, reviewQueueSize, streakIsAtRisk, toDayKey } from '@/game';
import { formatDay, monthLabel, useLang, useT, type Key } from '@/i18n';
import { makeBackup, readBackup, restoreBackup } from '@/lib/backup';
import { openFile, saveFile } from '@/lib/backupFile';
import { confirm } from '@/lib/confirm';
import { requestReminderPermission } from '@/lib/notifications';
import { claudeUrl } from '@/lib/askClaude';
import { ASSISTANTS, ASSISTANT_IDS, assistantId } from '@/lib/assistants';
import { versionLabel } from '@/lib/appVersion';
import { buildReport, isFixed } from '@/lib/reports';
import { useProgress, useSettings } from '@/store/progress';
import { useVisibleProgress } from '@/store/useVisibleProgress';
import { useReports } from '@/store/reports';
import { Button, Card, Icon, ProgressBar, Screen, Text, radius, space, useColors, type IconName } from '@/ui';

const HOURS = [8, 12, 19, 21];

export default function ProfileScreen() {
  const colors = useColors();
  const t = useT();
  const uiLang = useLang();
  const { lang, CARDS, EXERCISES, EXERCISE_BY_KEY, SUBJECTS: ALL_SUBJECTS, UNITS } = useContent();
  const SUBJECTS = useActiveSubjects();
  const chosen = useSettings((s) => s.subjects);
  const setSubjects = useSettings((s) => s.setSubjects);
  const placements = useSettings((s) => s.placements);
  const progress = useVisibleProgress();
  const reset = useProgress((s) => s.reset);
  const setProgress = useProgress((s) => s.setProgress);
  const hapticsOn = useSettings((s) => s.haptics);
  const setHaptics = useSettings((s) => s.setHaptics);
  const remindersOn = useSettings((s) => s.reminders);
  const setReminders = useSettings((s) => s.setReminders);
  const reminderHour = useSettings((s) => s.reminderHour);
  const setReminderHour = useSettings((s) => s.setReminderHour);
  const soundOn = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);
  const assistant = assistantId(useSettings((s) => s.assistant));
  const setAssistant = useSettings((s) => s.setAssistant);
  const tick = useProgress((s) => s.tick);
  const reports = useReports((s) => s.items);
  const removeReports = useReports((s) => s.remove);
  const [listOpen, setListOpen] = useState(false);
  const allByKey = contentFor(lang).EXERCISE_BY_KEY;
  const asideList = Object.values(reports).sort((a, b) => (a.at < b.at ? 1 : -1));
  const fixedList = asideList.filter((r) => isFixed(r, allByKey));
  const pending = asideList.filter((r) => !fixedList.includes(r));
  const reportList = pending.filter((r) => r.reason !== 'ban');
  const keysOf = (list: typeof asideList) => list.map((r) => r.key);
  const reportText = () => buildReport(reportList, allByKey, versionLabel());
  const sendReports = () => {
    // Une URL trop longue est refusée : au-delà, on passe par le partage.
    const text = reportText();
    if (text.length > 6000) {
      void Share.share({ message: text }).catch(() => undefined);
      return;
    }
    const url = claudeUrl(text);
    if (Platform.OS === 'web') (globalThis as { open?: (u: string, t: string, f: string) => unknown }).open?.(url, '_blank', 'noopener');
    else void Linking.openURL(url).catch(() => undefined);
  };
  const [backupNote, setBackupNote] = useState<string | null>(null);
  const saveBackup = async () => {
    const name = `skilltrail-backup-${toDayKey(new Date())}.json`;
    try {
      if (await saveFile(name, makeBackup())) setBackupNote(t('profile.backup.saved', { name }));
    } catch {
      setBackupNote(t('profile.backup.saveFailed'));
    }
  };
  const loadBackup = async () => {
    const failed = () => setBackupNote(t('profile.backup.restoreFailed'));
    try {
      const text = await openFile();
      if (text === null) return;
      const backup = readBackup(text);
      if (typeof backup === 'string') {
        setBackupNote(t(`profile.backup.${backup}`));
        return;
      }
      const { xp } = backup.data.progress.state.progress;
      const date = formatDay(toDayKey(new Date(backup.at)), uiLang);
      confirm(t('profile.backup.confirm.title'), t('profile.backup.confirm.body', { date, xp, current: useProgress.getState().progress.xp }), () => {
        restoreBackup(backup).then(() => setBackupNote(t('profile.backup.restored')), failed);
      });
    } catch {
      failed();
    }
  };
  // Au retour sur l'onglet : nouvelle journée, énergie, boost à jour. Puis
  // toutes les 30 s tant qu'il reste affiché (minutes de boost, énergie).
  const [, setClock] = useState(0);
  useFocusEffect(
    useCallback(() => {
      tick();
      const id = setInterval(() => setClock((c) => c + 1), 30_000);
      return () => clearInterval(id);
    }, [tick]),
  );
  const [lastSubjectWarning, setLastSubjectWarning] = useState(false);
  useEffect(() => {
    if (!lastSubjectWarning) return;
    const id = setTimeout(() => setLastSubjectWarning(false), 3000);
    return () => clearTimeout(id);
  }, [lastSubjectWarning]);

  const now = new Date();
  const today = toDayKey(now);
  const level = levelProgress(progress.xp);
  const traits = allUnitTraits(progress, EXERCISES, CATALOG, today);
  const week = lastWeekMinutes(progress.study, today);
  const boostLeft = boostMinutesLeft(progress.boost, now);
  // Achats : toujours une confirmation, puis on relit l'état le plus récent.
  const buy = (item: string, cost: number, apply: (p: typeof progress) => typeof progress | null) =>
    confirm(t('profile.shop.confirm.title'), t('profile.shop.confirm.body', { item, cost }), () => {
      const next = apply(useProgress.getState().progress);
      if (next) setProgress(next);
    });
  const crowns = Object.values(traits).reduce<number>((a, tr) => a + tr, 0);
  const queue = reviewQueueSize(progress, EXERCISE_BY_KEY, today);
  const deck = deckStats(progress.cards, CARDS.map((c) => c.id), today);
  const badgesEarned = BADGES.filter((b) => progress.badges[b.id] !== undefined).length;
  const streakActive = isActiveToday(progress.streak, today);
  const atRisk = streakIsAtRisk(progress.streak, today);
  const shownStreak = displayedStreak(progress.streak, today);
  const gems = (cost: number) => `${cost} 💎`;

  return (
    <Screen>
      <Text variant="title">{t('profile.title')}</Text>

      <Card>
        <Text variant="h2">{t('common.level', { level: level.level })}</Text>
        <ProgressBar ratio={level.ratio} />
        <Text variant="small" secondary>
          {t('profile.level.detail', { xp: progress.xp, toNext: level.xpToNextLevel, next: level.level + 1 })}
        </Text>
      </Card>

      <View style={styles.grid}>
        <Tile icon={streakActive ? 'flame' : atRisk ? 'alert-circle' : 'flame-outline'} color={streakActive ? colors.streak : atRisk ? colors.danger : colors.textSecondary} value={`${shownStreak}`} label={t('profile.tile.streak', { best: progress.streak.best, count: shownStreak })} />
        <Tile icon="snow" color={colors.gem} value={`${progress.streak.freezes}`} label={t('profile.tile.freezes', { count: progress.streak.freezes })} />
        <Tile icon="trophy" color={colors.gold} value={`${crowns}`} label={t('profile.tile.crowns', { total: UNITS.length * 5, count: crowns })} />
        <Tile icon="albums" color={colors.success} value={`${deck.review}`} label={t('profile.tile.cards', { total: deck.total, count: deck.review })} />
      </View>

      {atRisk && (
        <Card color={colors.danger}>
          <Text variant="bodyBold">{t('profile.risk.title')}</Text>
          <Text variant="small" secondary>
            {t('profile.risk.body')}
          </Text>
        </Card>
      )}

      <Card>
        <Text variant="h2">{t('profile.assistant')}</Text>
        <View style={styles.choices}>
          {ASSISTANT_IDS.map((id) => (
            <Button key={id} label={ASSISTANTS[id].name} size="sm" tone={id === assistant ? 'primary' : 'secondary'} style={styles.choice} onPress={() => setAssistant(id)} />
          ))}
        </View>
        <Text variant="small" secondary>
          {t(`profile.assistant.${assistant}`)}
        </Text>
      </Card>

      <Card color={reportList.length > 0 ? colors.danger : undefined}>
        <Text variant="h2">{t('profile.reports.title')}</Text>
        {asideList.length === 0 && (
          <Text variant="small" secondary>
            {t('profile.reports.empty')}
          </Text>
        )}
        {fixedList.length > 0 && (
          <View style={styles.row}>
            <Text variant="small" style={styles.asideText}>
              {t('profile.reports.fixed', { count: fixedList.length })}
            </Text>
            <Button label={t('study.report.ok')} tone="secondary" size="sm" onPress={() => removeReports(keysOf(fixedList))} />
          </View>
        )}
        {reportList.length > 0 && (
          <Text variant="small" secondary>
            {t('profile.reports.body', { count: reportList.length })}
          </Text>
        )}
        {pending.length > reportList.length && (
          <Text variant="small" secondary>
            {t('profile.reports.banned', { count: pending.length - reportList.length })}
          </Text>
        )}
        {reportList.length > 0 && (
          <>
            <Button label={t('profile.reports.send')} onPress={sendReports} />
            <Button label={t('profile.reports.share')} tone="secondary" onPress={() => void Share.share({ message: reportText() }).catch(() => undefined)} />
            <Button label={t('profile.reports.clear')} tone="ghost" onPress={() => confirm(t('profile.reports.clear'), t('profile.reports.clear.body', { count: reportList.length }), () => removeReports(keysOf(reportList)))} />
          </>
        )}
        {pending.length > 0 && <Button label={t(listOpen ? 'profile.reports.hide' : 'profile.reports.list')} tone="ghost" onPress={() => setListOpen((v) => !v)} />}
        {listOpen &&
          pending.map((r) => (
            <View key={r.key} style={styles.row}>
              <View style={styles.asideText}>
                <Text variant="small" numberOfLines={3}>
                  {r.shown?.question[0].replace(/^Question: /, '') ?? r.unitTitle ?? r.key}
                </Text>
                <Text variant="small" secondary>
                  {[r.unitTitle, r.reason && t(`session.aside.${r.reason}`)].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Button label={t('profile.reports.restore')} tone="secondary" size="sm" onPress={() => removeReports([r.key])} />
            </View>
          ))}
      </Card>

      <Card>
        <View style={styles.row}>
          <Text variant="h2">{t('profile.shop')}</Text>
          <View style={styles.inline}>
            <Icon name="diamond" size={20} color={colors.gem} />
            <Text variant="h2">{progress.gems}</Text>
          </View>
        </View>
        <Button
          label={t('profile.shop.freeze', { have: progress.streak.freezes, max: MAX_FREEZES, cost: gems(SHOP.freeze.cost) })}
          tone="secondary"
          disabled={progress.gems < SHOP.freeze.cost || progress.streak.freezes >= MAX_FREEZES}
          onPress={() => buy(t('profile.shop.item.freeze'), SHOP.freeze.cost, buyFreeze)}
        />
        <Button
          label={boostLeft > 0 ? t('profile.shop.boostActive', { minutes: boostLeft, cost: gems(SHOP.boost.cost) }) : t('profile.shop.boost', { minutes: SHOP.boost.minutes, cost: gems(SHOP.boost.cost) })}
          tone="secondary"
          disabled={progress.gems < SHOP.boost.cost}
          onPress={() => buy(t('profile.shop.item.boost'), SHOP.boost.cost, (p) => buyBoost(p, new Date()))}
        />
        <Text variant="small" secondary>
          {t('profile.shop.hint')}
        </Text>
      </Card>

      <Card>
        <Text variant="h2">{t('profile.training')}</Text>
        <Button label={queue > 0 ? t('profile.training.review', { count: queue }) : t('profile.training.none')} tone="secondary" disabled={queue === 0} onPress={() => router.push('/session/review')} />
        {SUBJECTS.map((s) => (
          <Button key={s.id} label={`${s.emoji} ${s.title}`} color={s.color} onPress={() => router.push({ pathname: '/session/free', params: { subjectId: s.id } })} />
        ))}
      </Card>

      <Card>
        <Text variant="h2">{t('profile.placement')}</Text>
        <Text variant="small" secondary>
          {t('profile.placement.hint')}
        </Text>
        {SUBJECTS.map((s) => (
          <Button
            key={`placement-${s.id}`}
            label={`${s.emoji} ${s.title}${placements[s.id] ? ` · ${placements[s.id].score}/${placements[s.id].total}` : ''}`}
            tone="secondary"
            onPress={() => router.push({ pathname: '/placement/[subjectId]', params: { subjectId: s.id } })}
          />
        ))}
      </Card>

      <Card>
        <View style={styles.inline}>
          <Icon name="timer" size={22} color={colors.streak} />
          <Text variant="h2">{t('profile.blitz')}</Text>
        </View>
        <Text variant="small" secondary>
          {t('profile.blitz.body')}
        </Text>
        {SUBJECTS.map((s) => (
          <Button
            key={s.id}
            label={`${s.emoji} ${s.title}${progress.blitz[s.id] ? ` · ${t('common.record', { value: progress.blitz[s.id] })}` : ''}`}
            tone="secondary"
            onPress={() => router.push({ pathname: '/session/blitz', params: { subjectId: s.id } })}
          />
        ))}
      </Card>

      <Card>
        <Text variant="h2">{t('profile.badges', { earned: badgesEarned, total: BADGES.length })}</Text>
        <View style={styles.badges}>
          {BADGES.map((b) => {
            const earned = progress.badges[b.id] !== undefined;
            return (
              <View key={b.id} style={[styles.badge, { backgroundColor: earned ? colors.goldSoft : colors.surfaceAlt, borderColor: earned ? colors.gold : colors.border, opacity: earned ? 1 : 0.6 }]}>
                <Icon name={earned ? 'medal' : 'lock-closed'} size={14} color={earned ? colors.gold : colors.textSecondary} />
                <Text variant="small">{t(`badge.${b.id}` as Key)}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Card>
        <Text variant="h2">{t('profile.medals')}</Text>
        {progress.monthly.medals.length === 0 ? (
          <Text variant="small" secondary>
            {t('profile.medals.empty', { target: MONTHLY_TARGET })}
          </Text>
        ) : (
          <View style={styles.badges}>
            {progress.monthly.medals.map((m) => (
              <View key={m} style={[styles.badge, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
                <Icon name="medal" size={14} color={colors.gold} />
                <Text variant="small">{monthLabel(uiLang, m, true)}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card>
        <Text variant="h2">{t('profile.backup')}</Text>
        <Text variant="small" secondary>
          {t('profile.backup.body')}
        </Text>
        <Button label={t('profile.backup.save')} onPress={() => void saveBackup()} />
        <Button label={t('profile.backup.restore')} tone="secondary" onPress={() => void loadBackup()} />
        {backupNote && (
          <Text variant="small" accessibilityLiveRegion="polite">
            {backupNote}
          </Text>
        )}
      </Card>

      <Card>
        <Text variant="h2">{t('profile.settings')}</Text>

        <Text variant="bodyBold">{t('profile.subjects')}</Text>
        <View style={styles.choices}>
          {ALL_SUBJECTS.map((s) => {
            const active = !chosen || chosen.length === 0 || chosen.includes(s.id);
            return (
              <Button
                key={s.id}
                label={`${s.emoji} ${s.title}`}
                size="sm"
                tone={active ? 'primary' : 'secondary'}
                color={active ? s.color : undefined}
                style={styles.choice}
                onPress={() => {
                  const current = !chosen || chosen.length === 0 ? ALL_SUBJECTS.map((x) => x.id) : chosen;
                  const next = active ? current.filter((x) => x !== s.id) : [...current, s.id];
                  if (next.length === 0) {
                    setLastSubjectWarning(true);
                    return;
                  }
                  setSubjects(next.length === ALL_SUBJECTS.length ? null : next);
                }}
              />
            );
          })}
        </View>
        {lastSubjectWarning && (
          <Text variant="small" style={{ color: colors.danger }} accessibilityLiveRegion="polite">
            {t('profile.subjects.last')}
          </Text>
        )}
        <Text variant="small" secondary>
          {t('profile.subjects.hint')}
        </Text>

        <Text variant="bodyBold">{t('profile.study.title')}</Text>
        <View style={styles.choices}>
          {STUDY_GOAL_CHOICES.map((m) => (
            <Button key={m} label={t('profile.study.minutes', { n: m })} size="sm" tone={m === progress.study.goalMinutes ? 'primary' : 'secondary'} style={styles.choice} onPress={() => setProgress(setStudyGoal(useProgress.getState().progress, m))} />
          ))}
        </View>
        <View style={styles.week}>
          {week.map((d) => (
            <View key={d.day} style={styles.weekDay}>
              <View style={[styles.weekBar, { height: 4 + Math.min(60, (d.minutes / Math.max(1, progress.study.goalMinutes)) * 60), backgroundColor: d.minutes >= progress.study.goalMinutes ? colors.success : colors.primary }]} />
              <Text variant="small" secondary>
                {d.minutes}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="small" secondary>
          {t('profile.study.body')}
        </Text>

        <View style={styles.row}>
          <Text variant="body">{t('profile.settings.sound')}</Text>
          <Switch value={soundOn} onValueChange={setSound} trackColor={{ true: colors.success }} />
        </View>
        <View style={styles.row}>
          <Text variant="body">{t('profile.settings.haptics')}</Text>
          <Switch value={hapticsOn} onValueChange={setHaptics} trackColor={{ true: colors.success }} />
        </View>
        <View style={styles.row}>
          <Text variant="body" style={styles.grow}>
            {t('profile.settings.reminders')}
          </Text>
          <Switch
            value={remindersOn}
            // Sur le web il n'y a pas de rappels (voir la note dessous).
            disabled={Platform.OS === 'web'}
            trackColor={{ true: colors.success }}
            onValueChange={async (on) => {
              if (on && !(await requestReminderPermission())) {
                setReminders(false);
                // Refus déjà donné : Android ne redemande plus, il faut passer par les réglages.
                Alert.alert(t('profile.reminders.denied.title'), t('profile.reminders.denied.body'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('common.openSettings'), onPress: () => void Linking.openSettings().catch(() => undefined) },
                ]);
                return;
              }
              setReminders(on);
            }}
          />
        </View>
        {remindersOn && (
          <>
            <Text variant="small" secondary>
              {t('profile.settings.reminderHour', { hour: reminderHour })}
            </Text>
            <View style={styles.choices}>
              {HOURS.map((h) => (
                <Button key={h} label={t('common.clock', { hour: h })} size="sm" tone={h === reminderHour ? 'primary' : 'secondary'} style={styles.choice} onPress={() => setReminderHour(h)} />
              ))}
            </View>
          </>
        )}
        <Text variant="small" secondary>
          {t('profile.settings.remindersNote')}
        </Text>
        {/* Relecture de l'intro : les réglages actuels y sont repris, et « retour » ramène ici sans rien changer. */}
        <Button label={t('profile.settings.intro')} tone="secondary" onPress={() => router.push({ pathname: '/onboarding', params: { replay: '1' } })} />
        <Button label={t('profile.settings.privacy')} tone="secondary" onPress={() => router.push('/privacy')} />
        <Button label={t('profile.settings.reset')} tone="danger" onPress={() =>
            confirm(t('profile.reset.title'), t('profile.reset.body'), () => {
              reset();
              // Les scores des tests de niveau partent avec la progression.
              useSettings.setState({ placements: {} });
            })
          }
        />
      </Card>

      <Text variant="small" secondary style={styles.footer}>
        {t('profile.footer', { version: versionLabel(), units: UNITS.length, exercises: EXERCISES.length, cards: CARDS.length })}
      </Text>
    </Screen>
  );
}

function Tile({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  const colors = useColors();
  return (
    <View style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.inline}>
        <Icon name={icon} size={20} color={color} />
        <Text variant="h2">{value}</Text>
      </View>
      <Text variant="small" secondary>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 84 },
  weekDay: { alignItems: 'center', gap: 2, flex: 1 },
  weekBar: { width: 18, borderRadius: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { width: '48%', flexGrow: 1, borderWidth: 2, borderRadius: radius.md, padding: space.md, gap: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: space.md },
  asideText: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  grow: { flex: 1 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: { flexGrow: 1, minWidth: 64 },
  footer: { textAlign: 'center', paddingBottom: space.xl },
});
