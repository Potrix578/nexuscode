import { EnvironmentId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createTabMergedStorage } from "./lib/storage";

/** The threads one send started, each with its own model and worktree. */
export interface Comparison {
  readonly environmentId: EnvironmentId;
  readonly title: string;
  /** In the order the models were selected. */
  readonly threadIds: ReadonlyArray<ThreadId>;
  readonly createdAt: string;
}

export interface ComparisonSearch {
  readonly environment?: EnvironmentId;
  readonly threads?: readonly ThreadId[];
}

export function readComparisonSearch(raw: Record<string, unknown>): ComparisonSearch {
  const { environment, threads } = raw;
  if (
    typeof environment !== "string" ||
    environment.trim().length === 0 ||
    environment.trim() !== environment ||
    environment.length > 200 ||
    !Array.isArray(threads) ||
    threads.length < 2 ||
    !threads.every(
      (id) =>
        typeof id === "string" && id.trim().length > 0 && id.trim() === id && id.length <= 200,
    ) ||
    new Set(threads).size !== threads.length
  ) {
    return {};
  }
  return {
    environment: EnvironmentId.make(environment),
    threads: threads.map((id) => ThreadId.make(id)),
  };
}

export function comparisonSearch(comparison: Comparison): ComparisonSearch {
  return { environment: comparison.environmentId, threads: comparison.threadIds };
}

interface ComparisonStore {
  /** Keyed by the first thread's ID. */
  readonly comparisons: Readonly<Record<string, Comparison>>;
  readonly record: (comparison: Comparison) => void;
}

const MAX_COMPARISONS = 50;

const comparisonStorage = createTabMergedStorage();

export const useComparisonStore = create<ComparisonStore>()(
  persist(
    (set) => ({
      comparisons: {},
      record: (comparison) => {
        const id = comparison.threadIds[0];
        if (id === undefined || comparison.threadIds.length < 2) return;
        set((state) => ({
          comparisons: Object.fromEntries(
            Object.entries({ ...state.comparisons, [id]: comparison })
              .sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, MAX_COMPARISONS),
          ),
        }));
      },
    }),
    {
      name: "nexuscode:comparisons:v1",
      storage: comparisonStorage,
      partialize: ({ comparisons }) => ({ comparisons }),
    },
  ),
);

export function findComparisonId(
  comparisons: Readonly<Record<string, Comparison>>,
  ref: ScopedThreadRef,
): string | null {
  for (const [id, comparison] of Object.entries(comparisons)) {
    if (
      comparison.environmentId === ref.environmentId &&
      comparison.threadIds.includes(ref.threadId)
    )
      return id;
  }
  return null;
}
