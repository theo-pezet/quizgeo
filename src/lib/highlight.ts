/**
 * Coloration du code des questions. Un découpage simple, fait pour lire plus
 * vite, pas pour compiler : dans le doute, un morceau reste sans couleur.
 * Le texte n'est jamais changé : les morceaux mis bout à bout redonnent le code.
 */

export type TokenKind = 'plain' | 'comment' | 'string' | 'number' | 'keyword' | 'name';
export interface Token {
  kind: TokenKind;
  text: string;
}

type Rule = [TokenKind, RegExp];

const words = (list: string, flags = 'y') => new RegExp(`(?:${list.split(' ').join('|')})(?![\\w$-])`, flags);
const STRING = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y;
const NUMBER = /\d(?:[\w.]*\w)?%?/y;
const CALL = /[A-Za-z_$][\w$]*(?=\()/y;
const WORD = /[A-Za-z_$][\w$]*/y;

const JS: Rule[] = [
  ['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
  ['string', /`(?:\\.|[^`\\])*`/y],
  ['string', STRING],
  ['keyword', words('as async await break case catch class const continue default delete do else enum export extends false finally for from function if implements import in instanceof interface let new null of return static super switch this throw true try type typeof undefined var void while yield')],
  ['name', CALL],
  ['plain', WORD],
  ['number', NUMBER],
];
const PYTHON: Rule[] = [
  ['comment', /#[^\n]*/y],
  ['string', /[rbfRBF]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?''')/y],
  ['string', /[rbfRBF]{0,2}(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/y],
  ['keyword', words('and as assert async await break case class continue def del elif else except False finally for from global if import in is lambda match None nonlocal not or pass raise return True try while with yield')],
  ['name', /@[\w.]+/y],
  ['name', CALL],
  ['plain', WORD],
  ['number', NUMBER],
];
const CSS: Rule[] = [
  ['comment', /\/\*[\s\S]*?\*\//y],
  ['string', STRING],
  ['keyword', /@[\w-]+|!important/y],
  ['number', /#[0-9a-fA-F]{3,8}(?![\w-])/y],
  // Une propriété : « nom: valeur » sans accolade ouvrante après (sinon « a:hover { »).
  ['name', /[\w-]+(?=\s*:(?!:)[^{}\n]*(?:[;}\n]|$))/y],
  ['keyword', /[.#][A-Za-z_][\w-]*/y],
  ['number', /-?(?:\d+\.?\d*|\.\d+)(?:%|[a-z]+)?/y],
  ['plain', /[\w-]+/y],
];
const SQL: Rule[] = [
  ['comment', /--[^\n]*/y],
  ['string', STRING],
  ['keyword', words('select from where and or not in is null insert into values update set delete join left inner on group by order having limit as create table primary key references grant revoke union distinct like', 'iy')],
  ['name', CALL],
  ['plain', WORD],
  ['number', NUMBER],
];
const YAML: Rule[] = [
  ['comment', /#[^\n]*/y],
  ['string', STRING],
  ['name', /[\w.-]+(?=:(?:\s|$))/y],
  ['plain', /[\w./@-]+/y],
];
const TAG: Rule[] = [
  ['string', /"[^"]*"|'[^']*'/y],
  ['keyword', /<\/?[A-Za-z][\w-]*|\/?>/y],
  ['name', /[\w:@-]+/y],
];
const RULES: Record<string, Rule[]> = { js: JS, javascript: JS, typescript: JS, python: PYTHON, css: CSS, sql: SQL, yaml: YAML };

function add(out: Token[], kind: TokenKind, text: string): void {
  if (text === '') return;
  const last = out[out.length - 1];
  if (last?.kind === kind) last.text += text;
  else out.push({ kind, text });
}

function scan(src: string, rules: Rule[], out: Token[]): void {
  for (let i = 0; i < src.length; ) {
    let kind: TokenKind = 'plain';
    let text = src[i];
    for (const [k, rule] of rules) {
      rule.lastIndex = i;
      const m = rule.exec(src);
      if (m) {
        kind = k;
        text = m[0];
        break;
      }
    }
    add(out, kind, text);
    i += text.length;
  }
}

/** Un commentaire, ou une balise avec ses attributs. */
const MARKUP = /<!--[\s\S]*?-->|<(\/?[A-Za-z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/g;

function scanHtml(src: string, out: Token[]): void {
  let from = 0;
  MARKUP.lastIndex = 0;
  for (let m = MARKUP.exec(src); m; m = MARKUP.exec(src)) {
    add(out, 'plain', src.slice(from, m.index));
    if (m[1] === undefined) add(out, 'comment', m[0]);
    else scan(m[0], TAG, out);
    from = m.index + m[0].length;
    const inner = m[1] === 'script' ? JS : m[1] === 'style' ? CSS : null;
    if (inner) {
      const end = src.indexOf(`</${m[1]}`, from);
      const to = end === -1 ? src.length : end;
      scan(src.slice(from, to), inner, out);
      from = to;
      MARKUP.lastIndex = to;
    }
  }
  add(out, 'plain', src.slice(from));
}

export function highlight(src: string, lang: string): Token[] {
  const out: Token[] = [];
  const rules = RULES[lang];
  if (lang === 'html') scanHtml(src, out);
  else if (lang === 'css') {
    // Les extraits CSS montrent souvent la page juste après les styles.
    const html = src.search(/^\s*</m);
    scan(html === -1 ? src : src.slice(0, html), CSS, out);
    if (html !== -1) scanHtml(src.slice(html), out);
  } else if (rules) scan(src, rules, out);
  else add(out, 'plain', src);
  return out;
}
