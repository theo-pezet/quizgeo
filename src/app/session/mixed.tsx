import { useLocalSearchParams } from 'expo-router';

import { useContent } from '@/content/useContent';
import { SessionScreen } from '@/features/session/SessionScreen';
import { useT } from '@/i18n';

export default function MixedSessionRoute() {
  const t = useT();
  const { SUBJECT_BY_ID } = useContent();
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const subject = SUBJECT_BY_ID.get(subjectId ?? '');
  return <SessionScreen spec={{ mode: 'mixed', subjectId: subjectId ?? '' }} title={t('session.title.mixed', { subject: subject?.title ?? '' })} />;
}
