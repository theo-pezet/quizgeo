/**
 * La version affichée (pied du profil, signalements) : la version de l'APK,
 * plus la date du contenu quand une mise à jour à distance (EAS Update) tourne.
 * Ainsi on sait, sur le téléphone, si la dernière mise à jour est arrivée.
 */

import Constants from 'expo-constants';

import { runningUpdateDate } from './updateInfo';
import { formatVersion } from './versionLabel';

export const APP_VERSION: string = Constants.expoConfig?.version ?? '';

/** La version qui tourne sur ce téléphone, au moment de l'appel. */
export function versionLabel(): string {
  return formatVersion(APP_VERSION, runningUpdateDate());
}
