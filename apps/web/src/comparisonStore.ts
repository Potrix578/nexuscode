import {
  COMPARISONS_STORAGE_KEY,
  makeComparisonStore,
} from "@nexuscode/client-runtime/comparisons";
import { useSyncExternalStore } from "react";

export const comparisonStore = makeComparisonStore({
  read: () =>
    typeof window === "undefined" ? null : window.localStorage.getItem(COMPARISONS_STORAGE_KEY),
  write: (value) => window.localStorage.setItem(COMPARISONS_STORAGE_KEY, value),
  withWriteLock: async (write) => {
    const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
    if (!locks) return write();
    let started = false;
    try {
      await locks.request(COMPARISONS_STORAGE_KEY, () => {
        started = true;
        write();
      });
    } catch (error) {
      if (started) throw error;
      write();
    }
  },
  subscribe: (refresh) => {
    const changed = (event: StorageEvent) => {
      if (event.key === COMPARISONS_STORAGE_KEY || event.key === null) refresh();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  },
});

export function useComparisons() {
  return useSyncExternalStore(
    comparisonStore.subscribe,
    comparisonStore.getSnapshot,
    comparisonStore.getSnapshot,
  );
}
