// Configuration Metro d'Expo, enrichie par Sentry (1.7.28) : chaque bundle et
// sa source map reçoivent un identifiant commun (Debug ID), pour que les
// plantages envoyés à Sentry pointent vers le vrai code et non le code minifié.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
