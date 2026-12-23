/** Les sélecteurs Android, simulés : annuler n'est pas une erreur, un fichier illisible en est une. */

import { Directory, File } from 'expo-file-system';

import { openFile, saveFile } from '../backupFile.native';

jest.mock('expo-file-system', () => ({ Directory: { pickDirectoryAsync: jest.fn() }, File: { pickFileAsync: jest.fn() } }));

const pickFolder = Directory.pickDirectoryAsync as jest.Mock;
const pickFile = File.pickFileAsync as unknown as jest.Mock;
const folder = (stored?: string) => {
  let content = '';
  return { createFile: () => ({ write: (text: string) => (content = text), text: async () => stored ?? content }) };
};

it('enregistre dans le dossier choisi', async () => {
  pickFolder.mockResolvedValueOnce(folder());
  expect(await saveFile('a.json', 'été')).toBe(true);
});

it('distingue l’annulation d’un échec', async () => {
  pickFolder.mockRejectedValueOnce(new Error('The file picker was cancelled by the user'));
  expect(await saveFile('a.json', 'x')).toBe(false);
  pickFolder.mockRejectedValueOnce(new Error('disk full'));
  await expect(saveFile('a.json', 'x')).rejects.toThrow('disk full');
  pickFolder.mockResolvedValueOnce(folder('tronqué'));
  await expect(saveFile('a.json', 'x')).rejects.toThrow('not readable');
});

it('ouvre un fichier, ou rien si annulé', async () => {
  pickFile.mockResolvedValueOnce({ canceled: true, result: null });
  expect(await openFile()).toBeNull();
  pickFile.mockResolvedValueOnce({ canceled: false, result: { text: async () => 'ok' } });
  expect(await openFile()).toBe('ok');
});
