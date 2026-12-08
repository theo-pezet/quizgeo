import { buildReport } from '../reports';
import { formatVersion } from '../versionLabel';

describe('formatVersion', () => {
  it('donne la version seule quand l’app tourne sur le code de l’APK', () => {
    expect(formatVersion('1.7.27', null)).toBe('1.7.27');
  });

  it('ajoute la date de la mise à jour à distance en cours', () => {
    expect(formatVersion('1.7.27', '2026-12-09')).toBe('1.7.27, update 2026-12-09');
  });

  it('figure en tête du signalement', () => {
    expect(buildReport([], new Map(), '1.7.27, update 2026-12-09')).toMatch(/^Skilltrail 1\.7\.27, update 2026-12-09: 0 question/);
    expect(buildReport([], new Map())).toMatch(/^Skilltrail: 0 question/);
  });
});
