import { codeSize } from '@/lib/code';

describe('taille du code', () => {
  it('garde la taille normale quand tout tient, et sur un extrait vide', () => {
    expect(codeSize('short', 300, 14)).toBe(14);
    expect(codeSize('', 300, 14)).toBe(14);
  });
  it('rétrécit juste assez pour la plus longue ligne', () => {
    const size = codeSize(`a\n${'x'.repeat(40)}   `, 300, 14);
    expect(size).toBeLessThan(14);
    expect(size).toBeGreaterThanOrEqual(11);
    expect(size * 0.6 * 40).toBeLessThanOrEqual(300);
  });
  it('ne descend jamais sous une taille lisible', () => {
    expect(codeSize('x'.repeat(90), 300, 14)).toBe(14);
  });
});
