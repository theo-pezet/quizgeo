import { useLocalSearchParams } from 'expo-router';

import { SessionScreen } from '@/features/session/SessionScreen';
import { useT } from '@/i18n';

export default function ReviewSessionRoute() {
  const t = useT();
  const { limit } = useLocalSearchParams<{ limit?: string }>();
  return <SessionScreen spec={{ mode: 'review', limit }} title={t('session.title.review')} />;
}
