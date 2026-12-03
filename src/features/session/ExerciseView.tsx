import type { Exercise } from '@/game';

import { BugLineView } from './BugLineView';
import { CaseView } from './CaseView';
import { ComposeView } from './ComposeView';
import { ClozeView } from './ClozeView';
import { MatchView } from './MatchView';
import { OrderView } from './OrderView';
import { QcmView } from './QcmView';
import { TypeView } from './TypeView';

interface Props {
  exercise: Exercise;
  /**
   * `whyWrong` : l'explication propre au mauvais choix, quand l'exercice en a.
   * `given` : la réponse donnée, en texte (pour « Ask Claude »), quand l'exercice sait la dire.
   */
  onAnswer: (correct: boolean, whyWrong?: string, given?: string) => void;
  locked: boolean;
  /**
   * Unité déjà acquise : un temps de réflexion avant les choix. La réponse à
   * taper revient comme une forme parmi d'autres (voir variants.ts), avec une
   * comparaison tolérante et le dernier mot à l'apprenant.
   */
  hard?: boolean;
  /** Les choix des QCM attendent le temps de lecture de la question (leçons et révisions). */
  readDelay?: boolean;
}

export function ExerciseView({ exercise, onAnswer, locked, hard = false, readDelay = false }: Props) {
  switch (exercise.kind) {
    case 'qcm':
      if (exercise.typedNow && exercise.typed) return <TypeView exercise={{ ...exercise, typed: exercise.typed }} onAnswer={onAnswer} locked={locked} />;
      return <QcmView exercise={exercise} onAnswer={onAnswer} locked={locked} readDelay={readDelay} think={hard && readDelay} />;
    case 'cloze':
      return <ClozeView exercise={exercise} onAnswer={onAnswer} locked={locked} />;
    case 'match':
      return <MatchView exercise={exercise} onAnswer={onAnswer} locked={locked} />;
    case 'order':
      return <OrderView exercise={exercise} onAnswer={onAnswer} locked={locked} />;
    case 'case':
      return <CaseView exercise={exercise} onAnswer={onAnswer} locked={locked} />;
    case 'bugline':
      return <BugLineView exercise={exercise} onAnswer={onAnswer} locked={locked} />;
    case 'compose':
      return <ComposeView exercise={exercise} onAnswer={onAnswer} locked={locked} />;
  }
}
