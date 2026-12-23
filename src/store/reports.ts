/**
 * Les questions bannies ou signalées (voir lib/reports.ts). Séparées de
 * la progression : « réinitialiser » ne les efface pas.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ReportItem } from '@/lib/reports';

interface ReportsStore {
  items: Record<string, ReportItem>;
  add: (item: Omit<ReportItem, 'at'>) => void;
  remove: (keys: readonly string[]) => void;
}

export const useReports = create<ReportsStore>()(
  persist(
    (set) => ({
      items: {},
      add: (item) => set((state) => ({ items: { ...state.items, [item.key]: { ...item, at: new Date().toISOString() } } })),
      remove: (keys) =>
        set((state) => {
          const items = { ...state.items };
          for (const key of keys) delete items[key];
          return { items };
        }),
    }),
    { name: 'reports.v1', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);
