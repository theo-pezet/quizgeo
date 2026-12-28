import { useIsFocused } from 'expo-router';
import { useRef } from 'react';

import type { Progress } from '@/game';

import { useProgress } from './progress';

/**
 * La progression, pour un écran qui peut rester monté derrière un autre (les
 * onglets, la séance du jour). Caché, il garde la dernière valeur vue et ne se
 * redessine pas ; de retour au premier plan, il lit la valeur à jour.
 *
 * Sans cela, chaque réponse d'une leçon recalcule tous les écrans cachés
 * AVANT d'afficher le verdict : une seconde de retard sur téléphone.
 */
export function useVisibleProgress(): Progress {
  const focused = useIsFocused();
  const live = useProgress((s) => (focused ? s.progress : null));
  const last = useRef<Progress | null>(null);
  if (live !== null || last.current === null) last.current = live ?? useProgress.getState().progress;
  return last.current;
}
