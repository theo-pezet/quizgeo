/**
 * Téléphone : le presse-papiers de React Native. Il est annoncé comme
 * déplacé vers un module à part, mais ce module exigerait un nouvel APK ;
 * celui-ci est déjà dans l'APK et reçoit donc la mise à jour à distance.
 */
import { Clipboard } from 'react-native';

export async function copyText(text: string): Promise<boolean> {
  try {
    Clipboard.setString(text);
    return true;
  } catch {
    return false;
  }
}
