import { Stack, router } from 'expo-router';

import { useT } from '@/i18n';
import { Button, Screen, Text } from '@/ui';

/** Adresse inconnue (lien abîmé, ancien raccourci) : le chemin du retour, aux couleurs de l'app. */
export default function NotFoundScreen() {
  const t = useT();
  return (
    <Screen footer={<Button label={t('notFound.home')} onPress={() => router.replace('/')} />}>
      <Stack.Screen options={{ title: t('notFound.title') }} />
      <Text variant="h2">{t('notFound.title')}</Text>
      <Text secondary>{t('notFound.body')}</Text>
    </Screen>
  );
}
