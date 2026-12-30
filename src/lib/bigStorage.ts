/**
 * Le rangement de la progression. Android relit une valeur d'un seul bloc, et
 * échoue au-delà d'environ 2 Mo : une longue progression est donc coupée en
 * morceaux. Une progression courte garde l'ancien format, une seule valeur.
 *
 *  - `<clé>` : la valeur, ou `{"parts":n,"length":l}` ;
 *  - `<clé>#0` … `<clé>#n-1` : les morceaux.
 *
 * Tout part dans une seule écriture (une transaction sur Android) : jamais une
 * moitié d'ancienne progression avec une moitié de nouvelle. Le navigateur n'a
 * ni cette limite ni les transactions : tout y reste en une valeur.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

/** En caractères : au pire 3 octets chacun, donc toujours sous la limite d'Android. */
export const PART_LENGTH = 500_000;

const MANIFEST = /^\{"parts":(\d+),"length":(\d+)\}$/;

export function cut(text: string, size = PART_LENGTH): string[] {
  const parts: string[] = [];
  for (let from = 0; from < text.length; ) {
    let to = Math.min(from + size, text.length);
    // Jamais au milieu d'un emoji : ses deux moitiés seraient abîmées à l'écriture.
    if (to < text.length && /[\uD800-\uDBFF]/.test(text[to - 1])) to -= 1;
    parts.push(text.slice(from, to));
    from = to;
  }
  return parts;
}

/** Ce qu'il faut écrire pour ranger `text` sous `key`. */
export function entries(key: string, text: string): [string, string][] {
  if (Platform.OS === 'web' || text.length <= PART_LENGTH) return [[key, text]];
  const parts = cut(text);
  return [...parts.map((part, i): [string, string] => [`${key}#${i}`, part]), [key, `{"parts":${parts.length},"length":${text.length}}`]];
}

/**
 * Fermé tant que la progression n'a pas été relue : écrire à ce moment-là
 * remplacerait par du vide une progression qu'on n'a pas su lire.
 */
let writable = false;
/** Rend l'état d'avant, pour pouvoir y revenir. */
export function allowWrites(on: boolean): boolean {
  const before = writable;
  writable = on;
  return before;
}

/** Nombre de morceaux rangés : ceux qui ne servent plus (remise à zéro) sont effacés. */
let stored = 0;

export const bigStorage: StateStorage<Promise<void>> = {
  async getItem(key) {
    const head = await AsyncStorage.getItem(key);
    const manifest = head === null ? null : MANIFEST.exec(head);
    stored = manifest ? Number(manifest[1]) : 0;
    if (!manifest) return head;
    let text = '';
    for (let i = 0; i < Number(manifest[1]); i++) text += (await AsyncStorage.getItem(`${key}#${i}`)) ?? '';
    if (text.length !== Number(manifest[2])) throw new Error('progress is incomplete');
    return text;
  },
  async setItem(key, text) {
    if (!writable) return;
    const list = entries(key, text);
    const old = Array.from({ length: Math.max(0, stored - (list.length - 1)) }, (_, i) => `${key}#${list.length - 1 + i}`);
    stored = list.length - 1;
    // Lancées ensemble, exécutées dans cet ordre.
    await Promise.all([AsyncStorage.multiSet(list), old.length > 0 ? AsyncStorage.multiRemove(old) : undefined]);
  },
  async removeItem(key) {
    await AsyncStorage.removeItem(key);
  },
};
