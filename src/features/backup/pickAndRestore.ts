import { toDayKey } from '@/game';
import { currentLang, formatDay, t } from '@/i18n';
import { readBackup, restoreBackup } from '@/lib/backup';
import { openFile } from '@/lib/backupFile';
import { confirm } from '@/lib/confirm';
import { useProgress } from '@/store/progress';

/** Choisir un fichier de sauvegarde, confirmer, restaurer. `say` reçoit le résultat, en clair. */
export async function pickAndRestore(say: (note: string) => void): Promise<void> {
  const failed = () => say(t('profile.backup.restoreFailed'));
  try {
    const text = await openFile();
    if (text === null) return;
    const backup = readBackup(text);
    if (typeof backup === 'string') {
      say(t(`profile.backup.${backup}`));
      return;
    }
    const { xp } = backup.data.progress.state.progress;
    const date = formatDay(toDayKey(new Date(backup.at)), currentLang());
    confirm(t('profile.backup.confirm.title'), t('profile.backup.confirm.body', { date, xp, current: useProgress.getState().progress.xp }), () => {
      restoreBackup(backup).then(() => say(t('profile.backup.restored')), failed);
    });
  } catch {
    failed();
  }
}
