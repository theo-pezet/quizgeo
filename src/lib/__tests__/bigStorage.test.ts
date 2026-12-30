import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyProgress, emptyQuestionProgress, type Progress } from '@/game';
import { makeBackup, readBackup, restoreBackup, type Backup } from '@/lib/backup';
import { PART_LENGTH, cut } from '@/lib/bigStorage';
import { useProgress } from '@/store/progress';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = 'progress.v1';
/** La limite d'Android pour une valeur relue d'un bloc (config_cursorWindowSize). */
const ANDROID_LIMIT = 2048 * 1024;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Tout le contenu répondu : environ 3 Mo. */
function huge(): Progress {
  const questions: Progress['questions'] = {};
  for (let i = 0; i < 20_000; i++) questions[`unit-${i}:x:1`] = { ...emptyQuestionProgress(`unit-${i}:x:1`), seen: 3, correct: 2, lastSeenAt: '2026-12-30T10:00:00.000Z' };
  return { ...emptyProgress(), xp: 9000, questions };
}

async function sizes(): Promise<number[]> {
  const pairs = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());
  return pairs.map(([, value]) => (value ?? '').length);
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await useProgress.persist.rehydrate();
});
afterEach(() => jest.restoreAllMocks());

describe('rangement de la progression', () => {
  it('ne coupe jamais un emoji en deux', () => {
    const text = 'ab🔥cd🔥';
    expect(cut(text, 3)).toEqual(['ab', '🔥c', 'd🔥']);
    expect(cut(text, 3).join('')).toBe(text);
  });

  it('garde une seule valeur tant que la progression est courte', async () => {
    useProgress.getState().setProgress({ ...emptyProgress(), xp: 10 });
    await settle();
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) as string).state.progress.xp).toBe(10);
    expect((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(`${KEY}#`))).toEqual([]);
  });

  it('range une très longue progression en valeurs qu’Android sait relire, et la relit', async () => {
    const progress = huge();
    expect(JSON.stringify(progress).length).toBeGreaterThan(ANDROID_LIMIT);
    useProgress.getState().setProgress(progress);
    await settle();
    expect(Math.max(...(await sizes()))).toBeLessThan(ANDROID_LIMIT);

    await useProgress.persist.rehydrate();
    expect(useProgress.getState().unreadable).toBe(false);
    expect(useProgress.getState().progress.questions).toEqual(progress.questions);
  });

  it('relit une longue progression rangée d’un seul bloc par l’ancienne version, puis la découpe', async () => {
    const progress = huge();
    await AsyncStorage.setItem(KEY, JSON.stringify({ state: { progress }, version: 15 }));
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().progress.xp).toBe(9000);
    await settle();
    expect(Math.max(...(await sizes()))).toBeLessThan(ANDROID_LIMIT);
  });

  it('efface les morceaux devenus inutiles après une remise à zéro', async () => {
    useProgress.getState().setProgress(huge());
    await settle();
    expect((await AsyncStorage.getAllKeys()).length).toBeGreaterThan(3);
    useProgress.getState().reset();
    await settle();
    expect((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(`${KEY}#`))).toEqual([]);
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().progress.xp).toBe(0);
  });

  it('restaure une sauvegarde très longue', async () => {
    useProgress.getState().setProgress(huge());
    const file = makeBackup();
    useProgress.getState().reset();
    await settle();
    await restoreBackup(readBackup(file) as Backup);
    expect(useProgress.getState().progress.xp).toBe(9000);
    expect(Math.max(...(await sizes()))).toBeLessThan(ANDROID_LIMIT);
  });
});

describe('progression illisible', () => {
  /** Toutes les façons connues d'agir sur le store, comme le ferait l'app. */
  async function useTheApp() {
    useProgress.getState().tick();
    useProgress.getState().setProgress({ ...emptyProgress(), xp: 5 });
    await settle();
  }

  it('une lecture qui échoue n’efface rien, et réessayer suffit', async () => {
    const value = JSON.stringify({ state: { progress: { ...emptyProgress(), xp: 777 } }, version: 15 });
    await AsyncStorage.setItem(KEY, value);
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('Row too big to fit into CursorWindow'));
    await useProgress.persist.rehydrate();
    expect(useProgress.getState()).toMatchObject({ hydrated: true, unreadable: true });
    await useTheApp();
    expect(await AsyncStorage.getItem(KEY)).toBe(value);

    await useProgress.persist.rehydrate();
    expect(useProgress.getState().unreadable).toBe(false);
    expect(useProgress.getState().progress.xp).toBe(777);
  });

  it('un morceau manquant est repéré, et le reste n’est pas écrasé', async () => {
    useProgress.getState().setProgress(huge());
    await settle();
    await AsyncStorage.removeItem(`${KEY}#1`);
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().unreadable).toBe(true);
    await useTheApp();
    expect((await AsyncStorage.getItem(`${KEY}#0`))?.length).toBe(PART_LENGTH);
  });

  it('se répare en restaurant une sauvegarde, ou en repartant de zéro', async () => {
    useProgress.getState().setProgress({ ...emptyProgress(), xp: 42 });
    const file = makeBackup();
    await settle();
    await AsyncStorage.setItem(KEY, '{abîmé');
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().unreadable).toBe(true);
    await restoreBackup(readBackup(file) as Backup);
    expect(useProgress.getState().unreadable).toBe(false);
    expect(useProgress.getState().progress.xp).toBe(42);

    await AsyncStorage.setItem(KEY, '{abîmé');
    await useProgress.persist.rehydrate();
    useProgress.getState().startOver();
    await settle();
    expect(useProgress.getState().unreadable).toBe(false);
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) as string).state.progress.xp).toBe(0);
  });

  it('une restauration qui échoue laisse tout en place', async () => {
    const file = makeBackup();
    await AsyncStorage.setItem(KEY, '{abîmé');
    await useProgress.persist.rehydrate();
    jest.spyOn(AsyncStorage, 'multiSet').mockRejectedValueOnce(new Error('disk full'));
    await expect(restoreBackup(readBackup(file) as Backup)).rejects.toThrow('disk full');
    await useTheApp();
    expect(await AsyncStorage.getItem(KEY)).toBe('{abîmé');
  });
});
