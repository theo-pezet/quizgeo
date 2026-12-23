/**
 * Les questions mises de côté pendant les leçons. Bannie : elle ne revient
 * plus. Signalée : elle disparaît jusqu'à ce que son contenu soit corrigé, et
 * rejoint la liste à envoyer d'un coup (Claude, mail, copier-coller).
 * Fonctions pures : __tests__/reports.test.ts.
 */

import type { Exercise } from '@/game';

import { describe } from './askClaude';
import { hashString } from './random';

export const ASIDE_REASONS = ['wrong', 'unclear', 'outdated', 'ban'] as const;
export type AsideReason = (typeof ASIDE_REASONS)[number];

export interface ReportItem {
  key: string;
  /** Date ISO du signalement. */
  at: string;
  unitTitle?: string;
  /** Absent : signalement d'avant le choix du motif. */
  reason?: AsideReason;
  /** Empreinte du contenu au moment du signalement : différente, la question a été corrigée. */
  sig?: number;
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

/** Un chapitre garde au moins ce nombre de questions, le minimum pour qu'une leçon compte. */
export const MIN_UNIT_QUESTIONS = 5;

export function signature(e: Exercise): number {
  return hashString(JSON.stringify(e));
}

/** Signalée, puis modifiée ou retirée du contenu depuis. Une question bannie le reste. */
export function isFixed(item: ReportItem, byKey: ReadonlyMap<string, Exercise>): boolean {
  if (item.reason === 'ban') return false;
  const e = byKey.get(item.key);
  return e === undefined || (item.sig !== undefined && item.sig !== signature(e));
}

/** Les questions à ne plus poser. Les plus anciennes d'abord : passé MIN_UNIT_QUESTIONS, les suivantes restent dans leur chapitre. */
export function asideKeys(items: readonly ReportItem[], exercises: readonly Exercise[], byKey: ReadonlyMap<string, Exercise>): Set<string> {
  const left = new Map<string, number>();
  for (const e of exercises) left.set(e.unitId, (left.get(e.unitId) ?? 0) + 1);
  const out = new Set<string>();
  for (const item of [...items].sort((a, b) => (a.at < b.at ? -1 : 1))) {
    const e = byKey.get(item.key);
    if (!e || isFixed(item, byKey)) continue;
    const n = left.get(e.unitId) ?? 0;
    if (n <= MIN_UNIT_QUESTIONS) continue;
    left.set(e.unitId, n - 1);
    out.add(item.key);
  }
  return out;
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

const REASON_LABEL: Record<AsideReason, string> = { wrong: 'the answer looks wrong', unclear: 'the question is unclear', outdated: 'outdated', ban: 'banned' };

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
    if (item.reason) lines.push(`Problem: ${REASON_LABEL[item.reason]}`);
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
