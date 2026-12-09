/**
 * Android et iOS : suivi des plantages avec Sentry (1.7.28).
 *
 * Seuls les plantages et erreurs sont envoyés, sans donnée personnelle :
 * pas d'adresse IP (sendDefaultPii: false), pas de nom ni d'e-mail (l'app n'en
 * a pas), pas de performances ni d'enregistrement d'écran. Chaque rapport
 * porte la version de l'APK et, s'il y en a une, la mise à jour à distance en
 * cours, pour savoir quel code a planté. Rien n'est envoyé en développement.
 *
 * DSN vide = suivi désactivé (aucun envoi).
 */
import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';
import type { ComponentType } from 'react';

export const SENTRY_DSN = '';

export function initCrashReporting(): void {
  if (!SENTRY_DSN || __DEV__) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    environment: 'production',
  });
  const scope = Sentry.getGlobalScope();
  scope.setTag('update', Updates.isEmbeddedLaunch ? 'apk' : (Updates.updateId ?? 'unknown'));
  if (Updates.createdAt) scope.setTag('update.date', Updates.createdAt.toISOString().slice(0, 10));
}

/** Le layout racine n'a pas de props : Sentry.wrap ajoute la capture des erreurs de rendu. */
export function withCrashReporting(Root: ComponentType): ComponentType {
  return SENTRY_DSN ? Sentry.wrap(Root) : Root;
}
