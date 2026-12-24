import AsyncStorage from '@react-native-async-storage/async-storage';

import { ASSISTANTS, ASSISTANT_IDS, assistantId } from '@/lib/assistants';
import { useSettings } from '@/store/progress';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('l’IA choisie', () => {
  it('pré-remplit la question quand le service le permet, sinon la fait copier', () => {
    expect(ASSISTANTS.claude.url('a b&c')).toBe('https://claude.ai/new?q=a%20b%26c');
    expect(ASSISTANTS.chatgpt.url('a b&c')).toBe('https://chatgpt.com/?q=a%20b%26c');
    for (const id of ASSISTANT_IDS) {
      const a = ASSISTANTS[id];
      expect(a.copy || a.url('question').includes('question')).toBe(true);
    }
  });

  it('retombe sur Claude pour une valeur inconnue', () => {
    expect(assistantId('gemini')).toBe('gemini');
    expect(assistantId('autre')).toBe('claude');
    expect(assistantId(undefined)).toBe('claude');
  });

  it('est retenue, et les réglages d’avant ce choix restent valables', async () => {
    await AsyncStorage.setItem('settings.v1', JSON.stringify({ state: { onboardingDone: true, sound: false }, version: 4 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState()).toMatchObject({ onboardingDone: true, sound: false, assistant: 'claude' });
    useSettings.getState().setAssistant('gemini');
    await new Promise((r) => setTimeout(r, 0));
    expect(JSON.parse((await AsyncStorage.getItem('settings.v1')) as string).state).toMatchObject({ onboardingDone: true, assistant: 'gemini' });
  });
});
