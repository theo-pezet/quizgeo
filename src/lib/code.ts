/** Un texte qui ressemble à du code s'affiche en police à chasse fixe. */
export function looksLikeCode(text: string): boolean {
  return /=>|[{}]|\w\(.*\)|<\/?[a-z]+[ >]|^\s*(def|import|from|const|let|SELECT)\b|\b[a-z_]+\.[a-z_]+\(/i.test(text);
}

/** Largeur d'un caractère à chasse fixe, en part de sa taille (0,6 sur Android, un peu plus par prudence). */
const CHAR = 0.605;
const SMALLEST = 11;

/**
 * La taille qui fait tenir la plus longue ligne : une ligne coupée casse
 * l'alignement d'un tableau. Si même la plus petite ne suffit pas, la taille
 * normale reste et la ligne se coupe.
 */
export function codeSize(text: string, width: number, normal: number): number {
  const longest = Math.max(...text.split('\n').map((line) => line.trimEnd().length));
  const fits = Math.floor((width / (longest * CHAR)) * 4) / 4;
  return fits >= normal || fits < SMALLEST ? normal : fits;
}
