/**
 * Explications des variantes rédigées (voir src/content/variantAudit.ts).
 *
 * - Aucune variante ne garde une explication héritée qui cite un chiffre, un
 *   code ou un texte qu'elle n'affiche pas.
 * - Toute NOUVELLE variante a son explication propre : seules les variantes
 *   déjà publiées sans explication, listées dans variants-inherited.json,
 *   peuvent encore hériter de celle de l'originale. Cette liste ne fait que
 *   rétrécir : quand une variante reçoit son explication, on l'en retire
 *   (le test le signale).
 */

import codeExtra from '@/data/code.extra.json';
import manual from '@/data/exercises.manual.json';
import unitsExtra from '@/data/units.extra.json';

import { type AuditExercise, inheritingVariants, staleStrongTokens } from '../variantAudit';
import inherited from './variants-inherited.json';

const EXERCISES: AuditExercise[] = [
  ...(manual as unknown as { exercises: AuditExercise[] }).exercises,
  ...(codeExtra as unknown as { exercises: AuditExercise[] }).exercises,
  ...(unitsExtra as unknown as { units: { exercises: AuditExercise[] }[] }).units.flatMap((u) => u.exercises),
];

describe('variantes rédigées', () => {
  it('aucune explication héritée ne cite un chiffre, un code ou un texte absent de la variante', () => {
    const bad: string[] = [];
    for (const e of EXERCISES) {
      (e.variants ?? []).forEach((v, i) => {
        const stale = staleStrongTokens(e, v);
        if (stale.length) bad.push(`${e.key}#${i} : ${stale.join(', ')}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('toute nouvelle variante a son explication propre', () => {
    const allowed = new Set<string>(inherited);
    const missing = inheritingVariants(EXERCISES).filter((ref) => !allowed.has(ref));
    expect(missing).toEqual([]);
  });

  it('la liste des variantes qui héritent encore est à jour', () => {
    const now = new Set(inheritingVariants(EXERCISES));
    const outdated = (inherited as string[]).filter((ref) => !now.has(ref));
    expect(outdated).toEqual([]);
  });
});
