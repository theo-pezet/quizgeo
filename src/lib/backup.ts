/**
 * Sauvegarde de la progression dans un fichier, et restauration. Le fichier
 * reprend l'état des trois stores tel qu'il est persisté, avec sa version : la
 * restauration passe donc par les mêmes migrations qu'une mise à jour de l'app.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Progress } from '@/game';
import { useProgress, useSettings } from '@/store/progress';
import { useReports } from '@/store/reports';

import { allowWrites, entries } from './bigStorage';
import { hashString } from './random';

const APP = 'skilltrail-backup';

interface Saved {
  state: Record<string, unknown>;
  version: number;
}
interface BackupData {
  progress: Saved & { state: { progress: Progress } };
  settings: Saved;
  reports: Saved;
}
export interface Backup {
  /** Date ISO de la sauvegarde. */
  at: string;
  data: BackupData;
}

const versionOf = (store: { persist: { getOptions: () => { version?: number } } }) => store.persist.getOptions().version ?? 0;
const versions = () => ({ progress: versionOf(useProgress), settings: versionOf(useSettings), reports: versionOf(useReports) });

export function makeBackup(now = new Date()): string {
  const v = versions();
  const data = {
    progress: { state: { progress: useProgress.getState().progress }, version: v.progress },
    // Les fonctions du store disparaissent au passage en JSON.
    settings: { state: useSettings.getState(), version: v.settings },
    reports: { state: useReports.getState(), version: v.reports },
  };
  return JSON.stringify({ app: APP, at: now.toISOString(), sum: hashString(JSON.stringify(data)), data });
}

/** « invalid » : pas une sauvegarde, ou fichier abîmé. « newer » : faite par une version plus récente de l'app. */
export function readBackup(text: string): Backup | 'invalid' | 'newer' {
  try {
    const { app, at, sum, data } = JSON.parse(text);
    if (app !== APP || typeof at !== 'string' || Number.isNaN(Date.parse(at)) || sum !== hashString(JSON.stringify(data))) return 'invalid';
    const v = versions();
    for (const key of ['progress', 'settings', 'reports'] as const) {
      if (typeof data[key].state !== 'object' || typeof data[key].version !== 'number') return 'invalid';
      if (data[key].version > v[key]) return 'newer';
    }
    return typeof data.progress.state.progress.xp === 'number' ? { at, data } : 'invalid';
  } catch {
    return 'invalid';
  }
}

/** Remplace la progression, les réglages et les signalements de cet appareil. */
export async function restoreBackup({ data }: Backup): Promise<void> {
  // La permission de notifier appartient à l'appareil, pas à la sauvegarde.
  const settings = { ...data.settings, state: { ...data.settings.state, reminders: useSettings.getState().reminders } };
  // Rien d'autre ne s'écrit pendant ce temps ; la relecture rouvre les écritures.
  const before = allowWrites(false);
  // Une seule écriture : si elle échoue, rien n'a changé.
  const write = AsyncStorage.multiSet([
    ...entries('progress.v1', JSON.stringify(data.progress)),
    ['settings.v1', JSON.stringify(settings)],
    ['reports.v1', JSON.stringify(data.reports)],
  ]);
  try {
    await write;
  } catch (error) {
    allowWrites(before);
    throw error;
  }
  await Promise.all([useProgress.persist.rehydrate(), useSettings.persist.rehydrate(), useReports.persist.rehydrate()]);
}
