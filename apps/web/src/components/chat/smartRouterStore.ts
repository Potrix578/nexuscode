import {
  defaultRoutingWeights,
  type RoutingTask,
  type RoutingWeights,
  type SmartRouterMode,
} from "@nexuscode/client-runtime/smart-router";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createTabMergedStorage } from "../../lib/storage";
import type { SmartRoutingPlan } from "./smartRouting";

export type ComposerRoutingMode = SmartRouterMode | "manual";

export interface RoutingHistoryEntry {
  readonly id: string;
  readonly environmentId: string;
  readonly threadId: string;
  readonly at: string;
  readonly mode: SmartRouterMode;
  readonly task: RoutingTask;
  readonly model: string;
  readonly provider: string;
  readonly score: number;
  readonly skippedProviders: SmartRoutingPlan["skippedProviders"];
  readonly status: "accepted" | "failed";
}

interface SmartRouterState {
  readonly mode: ComposerRoutingMode;
  readonly weights: RoutingWeights;
  readonly history: Readonly<Record<string, RoutingHistoryEntry>>;
  readonly manualTargets: readonly string[];
  readonly setMode: (mode: ComposerRoutingMode, target: string) => void;
  readonly overrideTarget: (target: string) => void;
  readonly setWeight: (key: keyof RoutingWeights, value: number) => void;
  readonly resetWeights: () => void;
  readonly record: (entry: RoutingHistoryEntry) => void;
}

const MAX_DECISIONS = 40;
const storage = createTabMergedStorage();

export const useSmartRouterStore = create<SmartRouterState>()(
  persist(
    (set) => ({
      mode: "manual",
      weights: defaultRoutingWeights,
      history: {},
      manualTargets: [],
      setMode: (mode, target) =>
        set((state) => ({
          mode,
          manualTargets: state.manualTargets.filter((key) => key !== target),
        })),
      overrideTarget: (target) =>
        set((state) => ({
          manualTargets: [target, ...state.manualTargets.filter((key) => key !== target)].slice(
            0,
            MAX_DECISIONS,
          ),
        })),
      setWeight: (key, value) =>
        set((state) => ({
          weights: {
            ...state.weights,
            [key]: Number.isFinite(value)
              ? Math.min(10, Math.max(1, Math.round(value)))
              : state.weights[key],
          },
        })),
      resetWeights: () => set({ weights: defaultRoutingWeights }),
      record: (entry) =>
        set((state) => ({
          history: Object.fromEntries(
            Object.entries({ ...state.history, [entry.id]: entry })
              .sort(([, left], [, right]) => right.at.localeCompare(left.at))
              .slice(0, MAX_DECISIONS),
          ),
        })),
    }),
    {
      name: "nexuscode:smart-router:v1",
      storage,
      partialize: ({ mode, weights, history }) => ({ mode, weights, history }),
    },
  ),
);
