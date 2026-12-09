import type { ExpoConfig } from 'expo/config';

/**
 * Configuration Expo.
 *
 * Un fichier TypeScript plutôt qu'un app.json : le plugin AdMob (plus tard)
 * et le chemin de base du site web (GitHub Pages) s'y ajoutent sans tout
 * réécrire. `EXPO_PUBLIC_BASE_PATH` est posé par le workflow Pages.
 */
const basePath = process.env.EXPO_PUBLIC_BASE_PATH ?? '';

/**
 * Mises à jour à distance (EAS Update). Identifiant du projet sur expo.dev :
 * pas un secret, il est lu par l'app pour savoir où chercher ses mises à jour.
 * Vide = mises à jour désactivées (l'app tourne sur le code de l'APK).
 */
const EAS_PROJECT_ID = '9de1566d-364e-4b0e-be9c-1a1a01ed0cb5';
const EXPO_OWNER = 'ficohots-team';

/**
 * Suivi des plantages (Sentry, 1.7.28). Organisation et projet sur sentry.io,
 * pour l'envoi des source maps au build (avec le secret SENTRY_AUTH_TOKEN).
 * Le DSN, lui, est dans src/lib/crashReporting.native.ts. Vide = pas de plugin.
 */
const SENTRY_ORG = '';
const SENTRY_PROJECT = 'skilltrail';

const config: ExpoConfig = {
  name: 'Skilltrail',
  // Doit correspondre au projet expo.dev (ficohots-team/theo112211), sinon EAS refuse.
  slug: 'theo112211',
  version: '1.7.28',
  // Une mise à jour à distance n'atteint que les APK de la même version :
  // tout changement natif (dépendance, plugin, permission) = nouvelle version
  // et nouvel APK ; le JavaScript et le contenu seuls = mise à jour à distance.
  runtimeVersion: { policy: 'appVersion' },
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'quizgeo',
  userInterfaceStyle: 'automatic',
  android: {
    // Ne jamais changer : la fiche Play Store et l'app AdMob y seront liées.
    package: 'fr.citeparlia.quizgeo',
    // Incrémenté automatiquement par EAS en production (eas.json).
    versionCode: 54,
    adaptiveIcon: {
      backgroundColor: '#E8562B',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Aucune de ces permissions n'est utile : on les retire du manifeste
    // final (expo-audio ajoute RECORD_AUDIO, le gabarit ajoute le stockage
    // et la fenêtre superposée du menu de développement).
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.MODIFY_AUDIO_SETTINGS',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
  },
  web: {
    // Un seul index.html : le routage est côté client, et GitHub Pages sert
    // 404.html (copie d'index.html) pour les liens profonds et le rechargement.
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    ...(SENTRY_ORG ? [['@sentry/react-native/expo', { url: 'https://sentry.io/', organization: SENTRY_ORG, project: SENTRY_PROJECT }] as [string, object]] : []),
    ['expo-notifications', { color: '#E8562B', icon: './assets/images/notification-icon.png' }],
    [
      'expo-build-properties',
      {
        android: {
          // R8 : code Java/Kotlin minifié et ressources inutilisées retirées (quelques Mo).
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
        },
      },
    ],
    [
      'expo-splash-screen',
      {
        // Même fond que l'app (crème, ou nuit en mode sombre) : le passage splash → app est invisible.
        backgroundColor: '#FBF8F2',
        image: './assets/images/splash-icon.png',
        imageWidth: 112,
        dark: { backgroundColor: '#14131C', image: './assets/images/splash-icon.png' },
      },
    ],
  ],
  ...(EAS_PROJECT_ID
    ? {
        owner: EXPO_OWNER,
        extra: { eas: { projectId: EAS_PROJECT_ID } },
        updates: {
          url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
          // Vérifie au lancement ; la mise à jour téléchargée s'applique au lancement suivant.
          checkAutomatically: 'ON_LOAD' as const,
          fallbackToCacheTimeout: 0,
          requestHeaders: { 'expo-channel-name': 'production' },
        },
      }
    : { updates: { enabled: false } }),
  experiments: {
    baseUrl: basePath,
    typedRoutes: false,
    reactCompiler: false,
  },
};

export default config;
