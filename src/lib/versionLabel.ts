/** « 1.7.27 » ou, quand une mise à jour à distance tourne, « 1.7.27, update 2026-12-09 ». */
export function formatVersion(version: string, updateDate: string | null): string {
  return updateDate ? `${version}, update ${updateDate}` : version;
}
