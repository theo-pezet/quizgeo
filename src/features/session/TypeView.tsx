import { useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';

import type { QcmExercise } from '@/game';
import { useT } from '@/i18n';
import { answerMatches } from '@/lib/text';
import { Button, CodeBlock, Text, radius, space, useColors } from '@/ui';

import { useSessionAction } from './SessionAction';

interface Props {
  exercise: QcmExercise & { typed: NonNullable<QcmExercise['typed']> };
  onAnswer: (correct: boolean, whyWrong?: string, given?: string) => void;
  locked: boolean;
}

/**
 * La réponse se tape : le rappel sans aucun choix (une forme parmi d'autres,
 * voir variants.ts). La comparaison tolère casse, accents, ponctuation et une
 * faute de frappe. Quand elle refuse, on montre la réponse attendue et c'est
 * l'apprenant qui tranche : une balise ou un détail de forme ne doit pas
 * compter comme un oubli. « Je ne sais pas » montre la réponse sans essai.
 */
export function TypeView({ exercise, onAnswer, locked }: Props) {
  const colors = useColors();
  const t = useT();
  const [value, setValue] = useState('');
  const [doubt, setDoubt] = useState(false);
  const correct = answerMatches(value, exercise.typed.answer, exercise.typed.accept);
  const empty = value.trim() === '';

  // Le clavier se ferme avant le verdict : sinon il recouvre « Continuer ».
  const submit = () => {
    if (empty || locked) return;
    Keyboard.dismiss();
    if (correct) onAnswer(true, undefined, value.trim());
    else setDoubt(true);
  };

  const inlineAction = useSessionAction(locked || doubt ? null : { label: t('common.check'), disabled: empty, onPress: submit });

  return (
    <View style={styles.wrap}>
      <Text variant="small" style={{ color: colors.goldText }}>
        {t('session.typed.mode')}
      </Text>
      <Text variant="h2">{exercise.prompt}</Text>
      {exercise.code && <CodeBlock code={exercise.code} />}
      <TextInput
        value={value}
        onChangeText={setValue}
        editable={!locked && !doubt}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        accessibilityLabel={t('session.typed.placeholder')}
        placeholder={t('session.typed.placeholder')}
        placeholderTextColor={colors.textSecondary}
        onSubmitEditing={submit}
        style={[
          styles.input,
          {
            borderColor: locked || doubt ? (correct ? colors.success : colors.danger) : colors.primary,
            backgroundColor: colors.surface,
            color: colors.text,
          },
        ]}
      />
      {(doubt || (locked && !correct)) && (
        <Text variant="bodyBold" style={{ color: colors.successText }}>
          {t('session.typed.expected', { answer: exercise.typed.answer })}
        </Text>
      )}
      {doubt && !locked && (
        <View style={styles.doubt}>
          <Text variant="small" secondary>
            {t('session.typed.judge')}
          </Text>
          <Button label={t('session.typed.mine')} tone="secondary" onPress={() => onAnswer(true, undefined, value.trim())} />
          <Button label={t('session.typed.wrong')} onPress={() => onAnswer(false, undefined, value.trim())} />
        </View>
      )}
      {!doubt && !locked && <Button label={t('session.typed.unknown')} tone="ghost" onPress={() => onAnswer(false)} />}
      {inlineAction}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg },
  input: { borderWidth: 2, borderRadius: radius.md, padding: space.md, fontSize: 18 },
  doubt: { gap: space.sm },
});
