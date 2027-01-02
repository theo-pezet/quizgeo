import { useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { CodeBlock as CodeBlockType } from '@/game';
import { useT } from '@/i18n';
import { codeSize } from '@/lib/code';
import { highlight } from '@/lib/highlight';

import { codeColors, font, radius, space, useColors, useIsDark } from './tokens';

/** Un extrait de code ; `output`, quand il est donné, révèle la sortie réelle en dessous. */
export function CodeBlock({ code, output }: { code: CodeBlockType; output?: string }) {
  const colors = useColors();
  const t = useT();
  const { width } = useWindowDimensions();
  // Largeur du texte : l'écran (560 au plus, voir Screen), moins ses marges et celles du cadre.
  const size = codeSize(output === undefined ? code.src : `${code.src}\n${output}`, Math.min(width, 560) - 2 * (space.lg + space.md + 1), font.mono.fontSize);
  const mono = [font.mono, { fontSize: size }];
  const paint = codeColors[useIsDark() ? 'dark' : 'light'];
  const tokens = useMemo(() => highlight(code.src, code.lang), [code.src, code.lang]);
  return (
    <View style={[styles.box, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
      <Text style={[styles.lang, { color: colors.textSecondary }]}>{code.lang}</Text>
      <Text style={[mono, { color: colors.text }]} selectable>
        {tokens.map((x, i) =>
          x.kind === 'plain' ? (
            x.text
          ) : (
            <Text key={i} style={{ color: paint[x.kind] }}>
              {x.text}
            </Text>
          ),
        )}
      </Text>
      {output !== undefined && (
        <View style={[styles.out, { borderTopColor: colors.border }]}>
          <Text style={[styles.lang, { color: colors.successText }]}>{'>'} {t('session.code.output')}</Text>
          <Text style={[mono, { color: colors.successText }]} selectable>
            {output}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, borderWidth: 1, padding: space.md, gap: space.xs },
  lang: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  out: { borderTopWidth: 1, paddingTop: space.xs, marginTop: space.xs, gap: 2 },
});
