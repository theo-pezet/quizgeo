import { applyUnlockAnimationPlayed } from '../apply';
import { progressWith } from './fixtures';

describe('déverrouillage', () => {
  it('applyUnlockAnimationPlayed marque l’unité, connue ou non', () => {
    const p = applyUnlockAnimationPlayed(progressWith(), 'seo-2');
    expect(p.units['seo-2'].unlockAnimationPlayed).toBe(true);
    expect(applyUnlockAnimationPlayed(p, 'seo-2').units['seo-2'].unlockAnimationPlayed).toBe(true);
  });
});
