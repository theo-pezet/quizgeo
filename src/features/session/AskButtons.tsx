import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet } from 'react-native';

import { useT } from '@/i18n';
import { ASSISTANTS, assistantId } from '@/lib/assistants';
import { copyText } from '@/lib/copyText';
import { useSettings } from '@/store/progress';
import { Icon, Text, space, useColors } from '@/ui';

/**
 * « Ask Claude » (ou Gemini, ou ChatGPT : réglage du profil) ouvre l'IA avec
 * le message déjà écrit, ou copié si l'IA n'accepte pas de lien (voir
 * assistants.ts). « Share » envoie le même texte où l'on veut (copier, une
 * autre IA, un ami) ; sur le web, sans partage natif, il est copié dans le
 * presse-papiers. À placer dans une rangée qui passe à la ligne.
 */
export function AskButtons({ prompt, tint }: { prompt: () => string; tint: string }) {
  const t = useT();
  const colors = useColors();
  const [copied, setCopied] = useState(false);
  const assistant = ASSISTANTS[assistantId(useSettings((s) => s.assistant))];
  const [askNote, setAskNote] = useState<string | null>(null);
  const openAssistant = async () => {
    const text = prompt();
    const url = assistant.url(text);
    // Copier d'abord : une fois l'IA ouverte, l'app n'a plus la main.
    if (assistant.copy) {
      const ok = await copyText(text);
      setAskNote(t(ok ? 'session.ask.paste' : 'session.ask.copyFailed', { name: assistant.name }));
    }
    // Web : un nouvel onglet, sinon on quitte la leçon en cours.
    if (Platform.OS === 'web') {
      (globalThis as { open?: (url: string, target: string, features: string) => unknown }).open?.(url, '_blank', 'noopener');
      return;
    }
    void Linking.openURL(url).catch(() => undefined);
  };
  const share = async () => {
    const text = prompt();
    if (Platform.OS !== 'web') {
      await Share.share({ message: text }).catch(() => undefined);
      return;
    }
    const nav = (globalThis as { navigator?: { share?: (d: { text: string }) => Promise<void>; clipboard?: { writeText: (s: string) => Promise<void> } } }).navigator;
    if (nav?.share) {
      await nav.share({ text }).catch(() => undefined);
    } else if (nav?.clipboard) {
      const ok = await nav.clipboard.writeText(text).then(
        () => true,
        () => false,
      );
      setCopied(ok);
    }
  };

  return (
    <>
      {askNote && (
        <Text variant="small" secondary style={styles.askNote} accessibilityLiveRegion="polite">
          {askNote}
        </Text>
      )}
      <Pressable onPress={() => void openAssistant()} accessibilityRole="link" accessibilityHint={t(assistant.copy ? 'session.ask.hintCopy' : 'session.ask.hint', { name: assistant.name })} hitSlop={8} style={[styles.askBtn, { borderColor: tint }]}>
        <Icon name="sparkles" size={16} color={tint} />
        <Text variant="small" style={{ color: tint, fontWeight: '800' }}>
          {t('session.ask', { name: assistant.name })}
        </Text>
      </Pressable>
      <Pressable onPress={() => void share()} accessibilityRole="button" accessibilityLabel={t('session.ask.share')} hitSlop={8} style={[styles.askBtn, { borderColor: colors.border }]}>
        <Icon name={copied ? 'checkmark' : 'share-outline'} size={16} color={colors.textSecondary} />
        <Text variant="small" secondary style={{ fontWeight: '700' }}>
          {copied ? t('session.ask.copied') : t('session.ask.share')}
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  askBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: 999, paddingVertical: 4, paddingHorizontal: space.sm },
  askNote: { width: '100%' },
});
