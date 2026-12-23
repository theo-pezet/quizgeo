import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyProgress, emptyQuestionProgress } from '@/game';
import { makeBackup, readBackup, restoreBackup, type Backup } from '@/lib/backup';
import { hashString } from '@/lib/random';
import { useProgress, useSettings } from '@/store/progress';
import { useReports } from '@/store/reports';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = 'mkt-mix-1:q:1';

/** Une vraie sauvegarde modifiée, avec une empreinte juste. */
function altered(change: (data: any) => void): string {
  const file = JSON.parse(makeBackup());
  change(file.data);
  return JSON.stringify({ ...file, sum: hashString(JSON.stringify(file.data)) });
}

beforeEach(() => {
  useProgress.setState({ progress: { ...emptyProgress(), xp: 1234, questions: { [KEY]: { ...emptyQuestionProgress(KEY), seen: 5, correct: 5, streak: 5 } } } });
  useSettings.setState({ onboardingDone: true, sound: false, reminders: true, subjects: ['marketing'] });
  useReports.setState({ items: { a: { key: 'a', at: '2026-12-01T00:00:00.000Z', reason: 'ban' } } });
});

/** Un téléphone neuf. */
async function wipe() {
  useProgress.setState({ progress: emptyProgress() });
  useSettings.setState({ onboardingDone: false, sound: true, reminders: false, subjects: null });
  useReports.setState({ items: { b: { key: 'b', at: '2026-12-02T00:00:00.000Z' } } });
  await AsyncStorage.clear();
}

describe('sauvegarde', () => {
  it('se restaure sur un téléphone neuf, sauf la permission de notifier', async () => {
    const text = makeBackup();
    await wipe();
    await restoreBackup(readBackup(text) as Backup);
    const { progress } = useProgress.getState();
    expect(progress.xp).toBe(1234);
    expect(progress.questions[KEY].streak).toBe(5);
    expect(useSettings.getState()).toMatchObject({ onboardingDone: true, sound: false, subjects: ['marketing'], reminders: false });
    expect(Object.keys(useReports.getState().items)).toEqual(['a']);
    expect(JSON.parse((await AsyncStorage.getItem('progress.v1')) as string).state.progress.xp).toBe(1234);
  });

  it('d’une ancienne version passe par les migrations', async () => {
    const text = altered((d) => {
      d.progress.version = 4;
      d.progress.state.progress.study.goalMinutes = 90;
    });
    await wipe();
    await restoreBackup(readBackup(text) as Backup);
    expect(useProgress.getState().progress.study.goalMinutes).toBe(60);
  });

  it('refuse un fichier étranger, coupé ou modifié', () => {
    const text = makeBackup();
    for (const bad of ['', 'null', '{}', '[1]', 'hello', text.slice(0, -20), text.replace('1234', '9999'), altered((d) => delete d.reports), altered((d) => (d.progress.state = {}))]) {
      expect(readBackup(bad)).toBe('invalid');
    }
    expect(readBackup(altered((d) => (d.progress.version = 999)))).toBe('newer');
  });

  it('ne change rien si l’écriture échoue', async () => {
    const backup = readBackup(altered((d) => (d.progress.state.progress.xp = 1))) as Backup;
    jest.mocked(AsyncStorage.multiSet).mockRejectedValueOnce(new Error('disque plein'));
    await expect(restoreBackup(backup)).rejects.toThrow('disque plein');
    expect(useProgress.getState().progress.xp).toBe(1234);
  });
});
