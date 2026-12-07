/**
 * Contrôle des variantes rédigées (même règle que tools/audit_variants.py).
 *
 * Une variante sans `explain` affiche l'explication de la question d'origine
 * (src/game/variants.ts). C'est juste quand la variante garde le même cas,
 * faux quand elle change de chiffres, de code ou d'exemple : la 1.7.23 en
 * montrait des centaines (« Lequel est un nombre ? » suivi d'une explication
 * sur le texte "blue").
 *
 * Règle : un élément « fort » (chiffre, texte entre guillemets, symbole,
 * appel de code, balise, sélecteur ou nom de variable en snake_case) cité dans l'explication d'origine ET présent dans l'énoncé,
 * les choix ou le code de l'originale, mais absent de la variante, signale une
 * explication héritée qui ne lui correspond pas.
 */

export interface AuditCode {
  src: string;
}

export interface AuditVariant {
  prompt: string;
  choices?: string[];
  explain?: string;
  code?: AuditCode;
  output?: string;
}

export interface AuditExercise {
  key: string;
  prompt?: string;
  choices?: string[];
  explain?: string;
  code?: AuditCode;
  output?: string;
  variants?: AuditVariant[];
}

const TOKEN = /"[^"]{1,40}"|'[^']{1,40}'|<\/?[A-Za-z][A-Za-z0-9]*>|\.[A-Za-z_][A-Za-z0-9_]*\(?\)?|\d+(?:[.,]\d+)?|[A-Za-z_][A-Za-z0-9_.$#-]*\(?\)?|[<>=!%+*/&|]{1,3}/g;
/** Fort : chiffre, guillemet, symbole, appel, balise (<p>), sélecteur ou propriété (.promo, .length), nom en snake_case (has_ticket). */
const STRONG = /[0-9"'()<>=!%+*/&|]|^\.|[a-z0-9]_[a-z0-9]/;

/** Les éléments d'un texte, en minuscules ; « "blue" » compte aussi comme « blue ». */
export function tokens(text: string | undefined): Set<string> {
  const out = new Set<string>();
  for (const m of (text ?? '').matchAll(TOKEN)) {
    const t = m[0].trim().toLowerCase();
    out.add(t);
    if ((t[0] === '"' || t[0] === "'") && t.length > 2) out.add(t.slice(1, -1));
  }
  return out;
}

function surface(q: { prompt?: string; choices?: string[]; code?: AuditCode; output?: string }): string {
  return [q.prompt ?? '', ...(q.choices ?? []), q.code?.src ?? '', q.output ?? ''].join('\n');
}

/** Les éléments forts que l'explication héritée cite et que la variante n'a plus. */
export function staleStrongTokens(exercise: AuditExercise, variant: AuditVariant): string[] {
  if (variant.explain) return [];
  const exp = tokens(exercise.explain);
  const orig = tokens(surface(exercise));
  const vars = [...tokens(surface(variant))];
  return [...exp]
    .filter((t) => STRONG.test(t) && orig.has(t))
    .filter((t) => !vars.some((w) => w.includes(t)))
    .sort();
}

/** "<clé>#<rang>" de chaque variante qui n'a pas d'explication propre. */
export function inheritingVariants(exercises: readonly AuditExercise[]): string[] {
  const out: string[] = [];
  for (const e of exercises) (e.variants ?? []).forEach((v, i) => !v.explain && out.push(`${e.key}#${i}`));
  return out;
}
