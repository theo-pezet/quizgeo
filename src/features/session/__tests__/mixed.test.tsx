/** La révision mélangée, sur le vrai contenu : plusieurs unités acquises dans une même séance. */

import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { content } from '@/content/useContent';
import { emptyQuestionProgress, emptyUnitProgress } from '@/game';
import { useProgress } from '@/store/progress';

import { SessionEnd } from '../SessionEnd';
import { useSession } from '../useSession';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-audio', () => ({ createAudioPlayer: () => ({ play: jest.fn(), seekTo: jest.fn() }), setAudioModeAsync: jest.fn() }), { virtual: true });
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => ({ ...jest.requireActual('react-native-safe-area-context'), useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/ui/Icon', () => ({ Icon: () => null }));

it('pose les questions à échéance de plusieurs unités, et compte comme une leçon', () => {
  const [u1, u2] = content().UNITS.filter((u) => u.subjectId === 'marketing');
  const { progress } = useProgress.getState();
  const questions = { ...progress.questions };
  for (const u of [u1, u2]) {
    content().exercisesOfUnit(u.id).forEach((e, i) => {
      // Trois questions à échéance par unité : trop peu pour une leçon d'unité.
      questions[e.key] = { ...emptyQuestionProgress(e.key), seen: 3, streak: i < 3 ? 3 : 5, lastSeenAt: new Date().toISOString(), nextStepOn: i < 3 ? '2026-01-08' : '2999-01-01' };
    });
  }
  const units = Object.fromEntries([u1, u2].map((u) => [u.id, { ...emptyUnitProgress(u.id), firstTraitEarned: true }]));
  useProgress.getState().setProgress({ ...progress, questions, units });

  let api!: ReturnType<typeof useSession>;
  const Probe = () => {
    api = useSession({ mode: 'mixed', subjectId: 'marketing' });
    return null;
  };
  act(() => {
    create(<Probe />);
  });
  expect(api.state.mainCount).toBe(6);
  expect(new Set(api.state.steps.map((s) => s.exercise?.unitId))).toEqual(new Set([u1.id, u2.id]));
  while (api.state.phase !== 'done') {
    act(() => api.answer(true));
    act(() => api.next());
  }
  const after = useProgress.getState().progress;
  expect(after.questions[content().exercisesOfUnit(u1.id)[0].key].streak).toBe(4);
  expect(after.guided).toMatchObject({ lessons: 1, units: [], lessonCounts: { marketing: 1 } });

  // La page « couronne » nomme chaque unité montée.
  let screen!: ReactTestRenderer;
  act(() => {
    screen = create(<SessionEnd state={api.state} spec={{ mode: 'mixed', subjectId: 'marketing' }} color="#000" />);
  });
  act(() => screen.root.findAll((n) => n.props.label === 'Continue' && n.props.onPress)[0].props.onPress());
  const shown = JSON.stringify(screen.toJSON());
  for (const text of ['New crown', u1.title, u2.title]) expect(shown).toContain(text);
  act(() => screen.unmount());
});
