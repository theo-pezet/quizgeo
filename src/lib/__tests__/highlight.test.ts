import { contentFor } from '@/content';
import { highlight, type TokenKind } from '@/lib/highlight';
import { codeColors, palette } from '@/ui/tokens';

const of = (src: string, lang: string, kind: TokenKind) => highlight(src, lang).filter((x) => x.kind === kind).map((x) => x.text);

describe('coloration du code', () => {
  it('ne change jamais le code, sur tous les extraits de l’app', () => {
    const blocks: { lang: string; src: string }[] = [];
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === 'object') {
        const o = x as Record<string, unknown>;
        if (typeof o.src === 'string' && typeof o.lang === 'string') blocks.push({ lang: o.lang, src: o.src });
        Object.values(o).forEach(walk);
      }
    };
    walk(contentFor('en').EXERCISES);
    expect(blocks.length).toBeGreaterThan(2000);
    for (const { lang, src } of blocks) expect(highlight(src, lang).map((x) => x.text).join('')).toBe(src);
  });

  it('JavaScript : mots-clés, textes, commentaires, appels', () => {
    const src = 'const a = "if // no" // if yes\nrun(classes, 12)';
    expect(of(src, 'js', 'keyword')).toEqual(['const']);
    expect(of(src, 'js', 'string')).toEqual(['"if // no"']);
    expect(of(src, 'js', 'comment')).toEqual(['// if yes']);
    expect(of(src, 'js', 'name')).toEqual(['run']);
    expect(of(src, 'js', 'number')).toEqual(['12']);
  });

  it('Python : un nom qui commence par un mot-clé reste un nom', () => {
    expect(of('def f(x):\n  informed = f"{x}" # in', 'python', 'keyword')).toEqual(['def']);
    expect(of('def f(x):\n  informed = f"{x}" # in', 'python', 'string')).toEqual(['f"{x}"']);
  });

  it('CSS : distingue une propriété d’une pseudo-classe, puis la page qui suit', () => {
    const src = 'a:hover { color: #fff }\n\n<p class="x">Hi</p>';
    expect(of(src, 'css', 'name')).toEqual(['color', 'class']);
    expect(of(src, 'css', 'number')).toEqual(['#fff']);
    expect(of(src, 'css', 'string')).toEqual(['"x"']);
  });

  it('HTML : styles et scripts suivent leur propre langage', () => {
    const src = '<!-- a --><style>p { margin: 2px }</style><script>let x = 1</script>let';
    expect(of(src, 'html', 'comment')).toEqual(['<!-- a -->']);
    expect(of(src, 'html', 'number')).toEqual(['2px', '1']);
    // Le « let » du script est un mot-clé, celui du texte non.
    expect(of(src, 'html', 'keyword').join('').match(/let/g)).toHaveLength(1);
  });

  it('un langage inconnu reste sans couleur', () => {
    expect(highlight('if x', 'text')).toEqual([{ kind: 'plain', text: 'if x' }]);
  });

  it('chaque couleur se lit bien sur le fond du code (4,5:1), en clair et en sombre', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const theme of ['light', 'dark'] as const)
      for (const color of Object.values(codeColors[theme])) {
        const [hi, lo] = [lum(color), lum(palette[theme].surfaceAlt)].sort((a, b) => b - a);
        expect((hi + 0.05) / (lo + 0.05)).toBeGreaterThanOrEqual(4.5);
      }
  });
});
