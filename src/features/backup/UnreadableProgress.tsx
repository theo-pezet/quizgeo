import { useState } from 'react';

import { useT } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useProgress } from '@/store/progress';
import { Button, Screen, Text } from '@/ui';

import { pickAndRestore } from './pickAndRestore';

/**
 * La progression enregistrée n'a pas pu être relue. On s'arrête ici plutôt que
 * de repartir de zéro en silence : la première réponse remplacerait l'ancienne.
 */
export function UnreadableProgress() {
  const t = useT();
  const [note, setNote] = useState<string | null>(null);
  return (
    <Screen footer={<Button label={t('unreadable.retry')} onPress={() => void useProgress.persist.rehydrate()} />}>
      <Text variant="title">{t('unreadable.title')}</Text>
      <Text variant="body">{t('unreadable.body')}</Text>
      <Button label={t('unreadable.restore')} tone="secondary" onPress={() => void pickAndRestore(setNote)} />
      <Button label={t('unreadable.startOver')} tone="ghost" onPress={() => confirm(t('unreadable.confirm.title'), t('unreadable.confirm.body'), () => useProgress.getState().startOver())} />
      {note && (
        <Text variant="small" secondary accessibilityLiveRegion="polite">
          {note}
        </Text>
      )}
    </Screen>
  );
}
