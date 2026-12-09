/**
 * « Signaler une erreur » : les questions marquées pendant les leçons, mises
 * en forme pour être envoyées d'un coup (Claude, mail, copier-coller) et
 * corrigées dans le contenu. Fonctions pures : __tests__/reports.test.ts.
 */

import type { Exercise } from '@/game';

import { describe } from './askClaude';

export interface ReportItem {
  key: string;
  /** Date ISO du signalement. */
  at: string;
  unitTitle?: string;
  /**
   * Ce qui était à l'écran, figé au moment du signalement (depuis la 1.7.24) :
   * la forme (« variant 2 », « check », « typed », absente pour l'originale),
   * l'énoncé, la réponse et l'explication affichés. Sans lui, le rapport
   * reconstruisait l'originale, même quand une variante avait été signalée.
   */
  shown?: ShownForm;
}

export interface ShownForm {
  form?: string;
  question: string[];
  answer: string;
  explain?: string;
}

/** La forme affichée d'un exercice, telle que le rapport la recopiera. */
export function shownForm(e: Exercise): ShownForm {
  const { question, answer } = describe(e);
  return {
    ...(e.form ? { form: e.form } : {}),
    question: e.kind === 'qcm' && e.typedNow ? question.filter((q) => !q.startsWith('Choices:')) : question,
    answer,
    ...(e.explain ? { explain: e.explain } : {}),
  };
}

const FORM_LABEL: Record<string, string> = { check: 'check this answer (right or wrong)', typed: 'typed answer, no choices shown' };

/** Le texte d'un lot de signalements, dans l'ordre où ils ont été faits ; `version` dit quel contenu tournait (APK, mise à jour à distance). */
export function buildReport(items: readonly ReportItem[], byKey: ReadonlyMap<string, Exercise>, version?: string): string {
  const lines = [
    `Skilltrail${version ? ` ${version}` : ''}: ${items.length} question(s) reported as wrong, outdated or off-topic.`,
    'For each one, check the facts (search the web when it is about the present), then fix it in the content.',
  ];
  const sorted = [...items].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  sorted.forEach((item, i) => {
    lines.push('', `${i + 1}. [${item.key}]${item.unitTitle ? ` ${item.unitTitle}` : ''}`);
    const e = byKey.get(item.key);
    const shown = item.shown ?? (e ? shownForm(e) : undefined);
    if (!shown) {
      lines.push('(this question no longer exists in the app)');
      return;
    }
    const form = shown.form ? (FORM_LABEL[shown.form] ?? shown.form.replace(/^variant (\d+)$/, 'rewritten variant $1')) : 'original';
    lines.push(`Form shown: ${form}`, ...shown.question, `App's answer: ${shown.answer}`);
    if (shown.explain) lines.push(`App's explanation: ${shown.explain}`);
    if (!e) lines.push('(this question no longer exists in the app)');
  });
  return lines.join('\n');
}
