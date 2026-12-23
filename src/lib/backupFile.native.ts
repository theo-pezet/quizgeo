/**
 * Android : sélecteurs de dossier et de fichier du système, sans permission.
 * expo-file-system est embarqué par le paquet expo : il est déjà dans l'APK.
 */

import { Directory, File } from 'expo-file-system';

/** false si l'utilisateur a annulé. */
export async function saveFile(name: string, text: string): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    // Le code d'erreur dépend du nom de classe, que R8 peut changer : on lit le message.
    if (/cancel/i.test(String(error))) return false;
    throw error;
  }
  const file = folder.createFile(name, 'application/json');
  file.write(text);
  // Une sauvegarde qu'on ne peut pas relire ne vaut rien : mieux vaut le dire tout de suite.
  if ((await file.text()) !== text) throw new Error('backup not readable');
  return true;
}

/** null si l'utilisateur a annulé. */
export async function openFile(): Promise<string | null> {
  const picked = await File.pickFileAsync();
  return picked.canceled ? null : picked.result.text();
}
