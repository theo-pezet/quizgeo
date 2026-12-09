/**
 * Web et tests : pas de mise à jour à distance (expo-updates ne vise que
 * Android et iOS). La version native est dans updateInfo.native.ts.
 */

/** Date (AAAA-MM-JJ) de la mise à jour à distance en cours, ou null si l'app tourne sur le code de l'APK. */
export function runningUpdateDate(): string | null {
  return null;
}
