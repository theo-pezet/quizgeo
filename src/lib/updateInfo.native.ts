/**
 * Android et iOS : la mise à jour à distance (EAS Update) en cours.
 *
 * L'app vérifie au lancement s'il existe une mise à jour pour sa version
 * (runtimeVersion = version de l'APK, voir app.config.ts) et la télécharge ;
 * elle s'applique au lancement suivant. Si une mise à jour plante au
 * démarrage, expo-updates revient tout seul au code de l'APK.
 */

import * as Updates from 'expo-updates';

export function runningUpdateDate(): string | null {
  if (!Updates.isEnabled || Updates.isEmbeddedLaunch || !Updates.createdAt) return null;
  return Updates.createdAt.toISOString().slice(0, 10);
}
