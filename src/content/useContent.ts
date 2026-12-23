import { currentLang, useLang } from '@/i18n';
import { asideKeys, type ReportItem } from '@/lib/reports';
import { useReports } from '@/store/reports';

import { contentFor, type Content } from './index';

let last: { base: Content; items: Record<string, ReportItem>; out: Content } | null = null;

/**
 * Le contenu sans les questions bannies ou signalées. Filtré ici, et ici
 * seulement : leçons, révisions, blitz, placement et couronnes passent tous
 * par ces deux fonctions. Mémorisé tant que la liste ne change pas.
 */
function visible(base: Content, items: Record<string, ReportItem>): Content {
  if (last?.base === base && last.items === items) return last.out;
  const aside = asideKeys(Object.values(items), base.EXERCISES, base.EXERCISE_BY_KEY);
  let out = base;
  if (aside.size > 0) {
    const EXERCISES = base.EXERCISES.filter((e) => !aside.has(e.key));
    out = {
      ...base,
      EXERCISES,
      EXERCISE_BY_KEY: new Map(EXERCISES.map((e) => [e.key, e])),
      exercisesOfUnit: (id) => base.exercisesOfUnit(id).filter((e) => !aside.has(e.key)),
      exercisesOfSubject: (id) => base.exercisesOfSubject(id).filter((e) => !aside.has(e.key)),
    };
  }
  last = { base, items, out };
  return out;
}

/** Le contenu dans la langue de l'utilisateur ; change avec le réglage. */
export function useContent(): Content {
  return visible(contentFor(useLang()), useReports((s) => s.items));
}

/** Hors React : le contenu dans la langue courante. */
export function content(): Content {
  return visible(contentFor(currentLang()), useReports.getState().items);
}
