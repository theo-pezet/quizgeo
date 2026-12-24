/**
 * L'IA du bouton « Ask … » sous les questions, choisie dans le profil.
 *
 * `url` : le lien qui ouvre l'IA (son app sur Android si elle est installée).
 * `copy` : la question est aussi copiée, à coller si le champ arrive vide.
 *  - Claude : champ pré-rempli par ?q=.
 *  - ChatGPT : ?q= marche aussi, mais OpenAI ne le documente pas : on copie en plus.
 *  - Gemini : aucun lien pré-rempli (vérifié en décembre 2026) : on copie, l'apprenant colle.
 */

import { claudeUrl } from './askClaude';

export const ASSISTANT_IDS = ['claude', 'gemini', 'chatgpt'] as const;
export type AssistantId = (typeof ASSISTANT_IDS)[number];

export interface Assistant {
  name: string;
  copy: boolean;
  url: (prompt: string) => string;
}

export const ASSISTANTS: Record<AssistantId, Assistant> = {
  claude: { name: 'Claude', copy: false, url: claudeUrl },
  gemini: { name: 'Gemini', copy: true, url: () => 'https://gemini.google.com/app' },
  chatgpt: { name: 'ChatGPT', copy: true, url: (prompt) => `https://chatgpt.com/?q=${encodeURIComponent(prompt)}` },
};

/** Une valeur inconnue (réglage abîmé, sauvegarde modifiée) redonne Claude. */
export function assistantId(value: unknown): AssistantId {
  return ASSISTANT_IDS.find((id) => id === value) ?? 'claude';
}
