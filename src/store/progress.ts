/**
 * Le store de progression : persiste l'état du moteur, rien d'autre.
 *
 * Toute règle de jeu vit dans src/game/. Ici on ne fait que : lire l'état,
 * appeler une fonction pure, écrire le résultat. Chaque écriture est
 * persistée aussitôt (une fermeture forcée ne coûte jamais plus d'une réponse).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { applyTick, emptyProgress, migratePersistedProgress, migrateProgress, setStudyGoal, type Progress } from '@/game';
import type { AssistantId } from '@/lib/assistants';
import { allowWrites, bigStorage } from '@/lib/bigStorage';

interface ProgressStore {
  progress: Progress;
  hydrated: boolean;
  /** La progression enregistrée n'a pas pu être relue : rien n'est écrit tant que l'utilisateur n'a pas choisi (voir UnreadableProgress). */
  unreadable: boolean;
  setProgress: (progress: Progress) => void;
  /** Remet l'état au présent (quêtes du jour, temps d'étude). */
  tick: () => void;
  /**
   * « Réinitialiser ma progression » : repart de zéro en gardant l'objectif
   * quotidien choisi (un réglage), et efface les résultats des tests de niveau.
   */
  reset: () => void;
  /** Après une lecture impossible : repartir de zéro, en remplaçant l'ancienne progression. */
  startOver: () => void;
  markHydrated: () => void;
}

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      progress: emptyProgress(),
      hydrated: false,
      unreadable: false,
      setProgress: (progress) => set({ progress }),
      tick: () => set((state) => ({ progress: applyTick(state.progress, new Date()) })),
      reset: () => {
        set((state) => ({
          progress: applyTick(setStudyGoal(emptyProgress(), state.progress.study.goalMinutes), new Date()),
        }));
        useSettings.getState().clearPlacements();
      },
      startOver: () => {
        allowWrites(true);
        set({ unreadable: false });
        get().reset();
      },
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'progress.v1',
      // v3 (1.1) : les exercices « lis le code » ajoutés aux unités existantes
      // héritent du niveau de leur unité (voir grandfatherNewExercises).
      // v4 (1.5) : de même pour les exercices ajoutés en 1.4.3 et 1.5.
      // v5 (1.7) : objectif par défaut ramené à 1 h (voir migratePersistedProgress).
      // v6 (1.8) : « Local SEO and ASO » découpé en quatre chapitres.
      // v7 à v9 : chapitres SEO, GEO puis le reste du marketing réécrits.
      // v14 : couronnes 4 et 5 au rappel espacé (voir keepCrownsV14).
      // v15 : sujets marketing ajoutés, cartes en double fusionnées.
      // v16 : cartes AEO, LLMO et AIO, CRO et SXO.
      // v17 : cartes d'actualité de janvier 2027.
      version: 17,
      storage: createJSONStorage(() => bigStorage),
      partialize: (state) => ({ progress: state.progress }),
      // Appelé par zustand seulement quand la version stockée diffère : les
      // transformations datées, une seule fois.
      migrate: (persisted, version) => {
        const raw = (persisted as { progress?: unknown } | undefined)?.progress;
        return { progress: migratePersistedProgress(raw, version) } as unknown as ProgressStore;
      },
      // Appelé à CHAQUE hydratation : on complète toujours les champs
      // manquants (un champ ajouté sans changer de version ne doit jamais
      // faire planter l'app). Rien de stocké : l'état initial reste.
      merge: (persisted, current) => {
        const raw = (persisted as { progress?: unknown } | undefined)?.progress;
        if (raw === undefined) return current;
        return { ...current, progress: migrateProgress(raw) };
      },
      // Quoi qu'il arrive (lecture impossible, état illisible), l'app doit
      // démarrer : `hydrated` passe toujours à true. Mais une progression
      // illisible n'est jamais écrasée : les écritures restent fermées.
      onRehydrateStorage: () => (_state, error) => {
        allowWrites(error === undefined);
        useProgress.setState({ unreadable: error !== undefined });
        try {
          if (error === undefined) useProgress.getState().tick();
        } catch {
          // Un état qu'on ne sait pas remettre au présent reste tel quel.
        } finally {
          useProgress.setState({ hydrated: true });
        }
      },
    },
  ),
);

export interface PlacementRecord {
  score: number;
  total: number;
  self: number;
  skip: number;
  at: string;
}

interface SettingsStore {
  onboardingDone: boolean;
  haptics: boolean;
  /** Rappels (série en danger). Demande la permission à l'activation. */
  reminders: boolean;
  reminderHour: number;
  sound: boolean;
  /** L'IA du bouton « Ask … » (à relire avec assistantId). */
  assistant: AssistantId;
  /** Matière ouverte par défaut sur le parcours. */
  favoriteSubject: string | null;
  /** Matières que l'utilisateur veut voir ; null = toutes. */
  subjects: string[] | null;
  /** Le mini-tuto du parcours a été vu. */
  tutorialDone: boolean;
  /** Résultats des tests de niveau, par matière. */
  placements: Record<string, PlacementRecord>;
  /** Les réglages ont été relus depuis le disque. */
  hydrated: boolean;
  setOnboardingDone: (done: boolean) => void;
  setHaptics: (on: boolean) => void;
  setReminders: (on: boolean) => void;
  setReminderHour: (hour: number) => void;
  setSound: (on: boolean) => void;
  setAssistant: (id: AssistantId) => void;
  setFavoriteSubject: (id: string | null) => void;
  setSubjects: (ids: string[] | null) => void;
  setTutorialDone: (done: boolean) => void;
  setPlacement: (subjectId: string, record: PlacementRecord) => void;
  clearPlacements: () => void;
  markHydrated: () => void;
}

/** Réglages, séparés de la progression : « réinitialiser » ne les touche pas. */
export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      onboardingDone: false,
      haptics: true,
      reminders: false,
      reminderHour: 19,
      sound: true,
      assistant: 'claude',
      favoriteSubject: null,
      subjects: null,
      tutorialDone: false,
      placements: {},
      hydrated: false,
      setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
      setHaptics: (haptics) => set({ haptics }),
      setReminders: (reminders) => set({ reminders }),
      setReminderHour: (reminderHour) => set({ reminderHour }),
      setSound: (sound) => set({ sound }),
      setAssistant: (assistant) => set({ assistant }),
      setFavoriteSubject: (favoriteSubject) => set({ favoriteSubject }),
      setSubjects: (subjects) => set({ subjects }),
      setTutorialDone: (tutorialDone) => set({ tutorialDone }),
      setPlacement: (subjectId, record) => set((state) => ({ placements: { ...state.placements, [subjectId]: record } })),
      clearPlacements: () => set({ placements: {} }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'settings.v1',
      version: 4,
      // v2 : la matière « web » est devenue html / css / js.
      // v3 : l'application est en anglais uniquement, le réglage de langue disparaît.
      // v4 : la matière « secu » arrive ; qui suivait déjà toutes les matières la reçoit aussi.
      migrate: (persisted) => {
        const { lang: _lang, ...raw } = (persisted ?? {}) as Record<string, unknown>;
        const favorite = raw.favoriteSubject === 'web' ? 'html' : raw.favoriteSubject;
        let subjects = Array.isArray(raw.subjects) ? raw.subjects.flatMap((s) => (s === 'web' ? ['html', 'css', 'js'] : [s])) : null;
        const before = ['marketing', 'ia', 'python', 'html', 'css', 'js'];
        if (subjects && before.every((id) => subjects?.includes(id)) && !subjects.includes('secu')) subjects = [...subjects, 'secu'];
        return { ...raw, favoriteSubject: favorite ?? null, subjects } as unknown as SettingsStore;
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        onboardingDone: state.onboardingDone,
        haptics: state.haptics,
        reminders: state.reminders,
        reminderHour: state.reminderHour,
        sound: state.sound,
        assistant: state.assistant,
        favoriteSubject: state.favoriteSubject,
        subjects: state.subjects,
        tutorialDone: state.tutorialDone,
        placements: state.placements,
      }),
      // Même en cas d'erreur de lecture : sinon l'onboarding ne s'ouvre jamais.
      onRehydrateStorage: () => () => {
        useSettings.setState({ hydrated: true });
      },
    },
  ),
);
