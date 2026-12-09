/**
 * Web et tests : pas de suivi des plantages (Sentry ne vise ici qu'Android
 * et iOS). La version native est dans crashReporting.native.ts.
 */
import type { ComponentType } from 'react';

export function initCrashReporting(): void {}

export function withCrashReporting(Root: ComponentType): ComponentType {
  return Root;
}
