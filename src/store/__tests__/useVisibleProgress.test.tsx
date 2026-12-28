import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { emptyProgress } from '@/game';
import { useProgress } from '@/store/progress';
import { useVisibleProgress } from '@/store/useVisibleProgress';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
let mockFocused = true;
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused }));

it('un écran caché ne se redessine pas, et se met à jour à son retour', () => {
  const seen: number[] = [];
  function Probe() {
    seen.push(useVisibleProgress().xp);
    return null;
  }
  const xp = (value: number) => act(() => {
      useProgress.getState().setProgress({ ...emptyProgress(), xp: value });
    });
  let tree!: ReactTestRenderer;
  xp(1);
  act(() => {
    tree = create(<Probe />);
  });
  xp(2);
  expect(seen.at(-1)).toBe(2);

  mockFocused = false;
  act(() => tree.update(<Probe />));
  const renders = seen.length;
  xp(3);
  xp(4);
  expect(seen).toHaveLength(renders);

  mockFocused = true;
  act(() => tree.update(<Probe />));
  expect(seen.at(-1)).toBe(4);
  act(() => tree.unmount());
});
