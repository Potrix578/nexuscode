import {
  classifyRoutingTask,
  rankRoutingModels,
  type RoutingCandidate,
  type RoutingScore,
  type RoutingTask,
  type RoutingWeights,
  type SmartRouterMode,
} from "@nexuscode/client-runtime/smart-router";
import type { ModelSelection } from "@nexuscode/contracts/modelSelection";
import type { ProviderInstanceId } from "@nexuscode/contracts/providerInstance";
import type { ServerProvider } from "@nexuscode/contracts/server";
import {
  exhaustedUsageWindow,
  planUsageWindows,
  windowLimitsModel,
} from "@nexuscode/shared/usageLimits";

import type { AppModelOption } from "../../modelSelection";
import { isProviderInstancePickerReady, type ProviderInstanceEntry } from "../../providerInstances";

const supportedDrivers = new Set(["codex", "claudeAgent", "opencode"]);

export interface LiveRoutingCandidate extends RoutingCandidate {
  readonly entry: ProviderInstanceEntry;
  readonly instanceId: ProviderInstanceId;
}

function usagePressure(provider: ServerProvider, model: string, now: number): number | null {
  const windows = planUsageWindows(provider.driver, provider.usageLimits?.windows ?? []);
  let highest: number | null = null;
  for (const window of windows) {
    if (
      !windowLimitsModel(window, model) ||
      (window.modelIds && !window.modelIds.includes(model)) ||
      (window.providerIds && !window.providerIds.includes(model.split("/")[0] ?? "")) ||
      (window.resetsAt && Date.parse(window.resetsAt) <= now)
    )
      continue;
    highest = Math.max(highest ?? 0, window.usedPercent);
  }
  return highest;
}

export function collectRoutingCandidates(input: {
  readonly entries: readonly ProviderInstanceEntry[];
  readonly options: ReadonlyMap<
    ProviderInstanceId,
    readonly Pick<AppModelOption, "slug" | "isUnavailable">[]
  >;
  readonly liveProviders?: readonly ServerProvider[];
  readonly canSelectModel: (instanceId: ProviderInstanceId, model: string) => boolean;
  readonly lockedInstanceId: ProviderInstanceId | null;
  readonly now: number;
}): LiveRoutingCandidate[] {
  const liveById =
    input.liveProviders && new Map(input.liveProviders.map((item) => [item.instanceId, item]));
  return input.entries.flatMap((entry) => {
    if (!supportedDrivers.has(entry.driverKind)) return [];
    const live = liveById ? liveById.get(entry.instanceId) : entry.snapshot;
    const ready =
      live &&
      entry.enabled &&
      isProviderInstancePickerReady({
        ...entry,
        enabled: live.enabled,
        installed: live.installed,
        status: live.status,
        snapshot: live,
        isAvailable: live.availability !== "unavailable",
        models: live.models,
      }) &&
      live.installed &&
      live.auth.status !== "unauthenticated";
    const models = entry.models;
    const liveModels = new Map(live?.models.map((model) => [model.slug, model]));
    const unavailableBackends = new Set(
      live?.subProviders
        ?.filter((subProvider) => subProvider.unavailableReason !== undefined)
        .map((subProvider) => subProvider.name),
    );
    const visible = new Set(
      input.options
        .get(entry.instanceId)
        ?.filter((model) => !model.isUnavailable)
        .map((model) => model.slug),
    );
    return models
      .filter((model) => visible.has(model.slug))
      .map((model) => {
        const liveModel = liveModels.get(model.slug);
        const unavailable =
          !ready ||
          !liveModel ||
          (liveModel.subProvider !== undefined && unavailableBackends.has(liveModel.subProvider));
        const quota =
          !unavailable && exhaustedUsageWindow(live, input.now, model.slug) !== undefined;
        const restricted =
          (input.lockedInstanceId !== null && input.lockedInstanceId !== entry.instanceId) ||
          !input.canSelectModel(entry.instanceId, model.slug);
        return {
          entry,
          instanceId: entry.instanceId,
          driver: entry.driverKind,
          slug: model.slug,
          modelName: model.name,
          providerName: entry.displayName,
          legacy: model.isLegacy === true,
          defaultModel: model.isDefault === true,
          quotaUsed: live ? usagePressure(live, model.slug, input.now) : null,
          ...(unavailable
            ? { excluded: "unavailable" as const }
            : quota
              ? { excluded: "quota" as const }
              : restricted
                ? { excluded: "restricted" as const }
                : {}),
        };
      });
  });
}

export interface SmartRoutingPlan {
  readonly mode: SmartRouterMode;
  readonly task: RoutingTask;
  readonly selected: RoutingScore | undefined;
  readonly ranked: readonly RoutingScore[];
  readonly skippedProviders: readonly {
    readonly name: string;
    readonly reason: "unavailable" | "quota";
  }[];
}

export function makeSmartRoutingPlan(input: {
  readonly candidates: readonly RoutingCandidate[];
  readonly manual: ModelSelection;
  readonly mode: SmartRouterMode;
  readonly weights: RoutingWeights;
  readonly prompt: string;
  readonly contextItems: number;
  readonly contextChars: number;
}): SmartRoutingPlan {
  const task = classifyRoutingTask(input);
  const ranked = rankRoutingModels({
    candidates: input.candidates,
    mode: input.mode,
    task,
    custom: input.weights,
    selected: { instanceId: input.manual.instanceId, slug: input.manual.model },
  });
  const usable = new Set(ranked.map(({ candidate }) => candidate.instanceId));
  const skipped = new Map<string, SmartRoutingPlan["skippedProviders"][number]>();
  for (const { instanceId, providerName, excluded } of input.candidates) {
    if (!usable.has(instanceId) && (excluded === "unavailable" || excluded === "quota")) {
      skipped.set(instanceId, { name: providerName, reason: excluded });
    }
  }
  return {
    mode: input.mode,
    task,
    selected: ranked[0],
    ranked,
    skippedProviders: [...skipped.values()],
  };
}
