import {
  defaultRoutingWeights,
  smartRouterModes,
  type RoutingWeights,
} from "@nexuscode/client-runtime/smart-router";
import { T, useGT } from "gt-react";
import { RouteIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import type { SmartRoutingPlan } from "./smartRouting";
import { useSmartRouterStore, type ComposerRoutingMode } from "./smartRouterStore";

export function SmartRouterControl(props: {
  readonly mode: ComposerRoutingMode;
  readonly environmentId: string;
  readonly manualOverride: boolean;
  readonly onModeChange: (mode: ComposerRoutingMode) => void;
  readonly preview: SmartRoutingPlan | null;
  readonly canRoutePrompt: boolean;
  readonly unsupportedSessionProvider?: boolean;
}) {
  const gt = useGT();
  const [historyOpen, setHistoryOpen] = useState(false);
  const weights = useSmartRouterStore((state) => state.weights);
  const setWeight = useSmartRouterStore((state) => state.setWeight);
  const resetWeights = useSmartRouterStore((state) => state.resetWeights);
  const weightsCustomized =
    weights.quality !== defaultRoutingWeights.quality ||
    weights.speed !== defaultRoutingWeights.speed ||
    weights.efficiency !== defaultRoutingWeights.efficiency;
  const savedHistory = useSmartRouterStore((state) => state.history);
  const history = historyOpen
    ? Object.values(savedHistory)
        .filter((entry) => entry.environmentId === props.environmentId)
        .sort((left, right) => right.at.localeCompare(left.at))
        .slice(0, 12)
    : [];
  const modes = {
    manual: gt`Manual`,
    auto: gt`Auto`,
    fast: gt`Fast`,
    eco: gt`Eco`,
    quality: gt`Max Quality`,
    custom: gt`Custom`,
  };
  const weightLabels: Readonly<Record<keyof RoutingWeights, string>> = {
    quality: gt`Quality`,
    speed: gt`Speed`,
    efficiency: gt`Efficiency`,
  };
  const choice = props.preview?.selected;
  const taskLabels = {
    review: gt`Review`,
    planning: gt`Planning`,
    debugging: gt`Debugging`,
    implementation: gt`Implementation`,
    question: gt`Question`,
  };
  const complexityLabels = { simple: gt`Simple`, moderate: gt`Moderate`, complex: gt`Complex` };
  const contextLabels = {
    light: gt`Light context`,
    moderate: gt`Moderate context`,
    heavy: gt`Heavy context`,
  };
  const mode = props.manualOverride ? "manual" : props.mode;
  const proposals = props.preview?.ranked.slice(1, 4) ?? [];

  return (
    <Popover>
      <PopoverTrigger
        render={<Button type="button" size="xs" variant="ghost-muted" />}
        className="min-w-0"
        aria-label={
          choice
            ? gt`Nexus Smart Router: ${{ mode: modes[mode] }}, ${{ model: choice.candidate.modelName }}`
            : gt`Nexus Smart Router: ${{ mode: modes[mode] }}`
        }
      >
        <RouteIcon aria-hidden className="size-3.5" />
        {mode !== "manual" ? (
          <span className="hidden max-w-32 truncate sm:inline">
            {modes[mode]}
            {choice ? ` · ${choice.candidate.modelName}` : ""}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverPopup side="top" align="start" width="lg" className="max-w-[calc(100vw-1rem)]">
        <div className="grid max-h-[min(34rem,65dvh)] gap-3 overflow-y-auto pe-1 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">
              <T>Nexus Smart Router</T>
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-expanded={historyOpen}
              onClick={() => setHistoryOpen((open) => !open)}
            >
              <T>History</T>
            </Button>
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label={gt`Routing mode`}>
            {(["manual", ...smartRouterModes] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="xs"
                variant={mode === value ? "secondary" : "outline"}
                aria-pressed={mode === value}
                onClick={() => props.onModeChange(value)}
              >
                {modes[value]}
              </Button>
            ))}
          </div>
          {mode === "custom" ? (
            <div className="grid gap-1.5">
              {(Object.keys(weightLabels) as Array<keyof RoutingWeights>).map((name) => (
                <label
                  key={name}
                  className="grid grid-cols-[5.5rem_1fr_1.4rem] items-center gap-2 text-xs"
                >
                  {weightLabels[name]}
                  <input
                    type="range"
                    min={1}
                    max={10}
                    className="accent-foreground"
                    value={weights[name]}
                    onChange={(event) => setWeight(name, event.currentTarget.valueAsNumber)}
                  />
                  <span className="text-right tabular-nums">{weights[name]}</span>
                </label>
              ))}
              {weightsCustomized ? (
                <div className="flex justify-end">
                  <Button type="button" variant="ghost" size="xs" onClick={resetWeights}>
                    <T>Reset weights</T>
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
          {choice && props.preview ? (
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{choice.candidate.modelName}</p>
                  <p className="truncate text-muted-foreground text-xs">
                    {choice.candidate.providerName}
                  </p>
                </div>
                <span className="shrink-0 self-start rounded-md border border-border px-1.5 py-0.5 text-xs tabular-nums">
                  {choice.score}/100
                </span>
              </div>
              <p className="text-muted-foreground text-xs">
                {taskLabels[props.preview.task.kind]} ·{" "}
                {complexityLabels[props.preview.task.complexity]} ·{" "}
                {contextLabels[props.preview.task.context]}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-xs tabular-nums">
                <span>{gt`Quality ${{ score: choice.quality }}`}</span>
                <span>{gt`Speed ${{ score: choice.speed }}`}</span>
                <span>{gt`Efficiency ${{ score: choice.efficiency }}`}</span>
                <span>{gt`Context ${{ score: choice.context }}`}</span>
              </div>
              {proposals.length > 0 ? (
                <ul className="grid gap-1 border-border border-t pt-2 text-xs">
                  {proposals.map(({ candidate, score }) => (
                    <li
                      key={`${candidate.instanceId}:${candidate.slug}`}
                      className="flex justify-between gap-2"
                    >
                      <span className="truncate text-muted-foreground">
                        {candidate.modelName} · {candidate.providerName}
                      </span>
                      <span className="tabular-nums">{score}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">
              {props.manualOverride ? (
                <T>
                  Manual override active for this composer. Pick a routing mode above to resume.
                </T>
              ) : mode === "manual" ? (
                <T>The model picker controls this send.</T>
              ) : props.unsupportedSessionProvider ? (
                <T>
                  This session is locked to its current provider. Start a new thread to route across
                  configured providers.
                </T>
              ) : props.canRoutePrompt ? (
                <T>No compatible routed model is currently available.</T>
              ) : (
                <T>
                  Write a task to preview a route. Commands and image inputs keep the selected
                  model.
                </T>
              )}
            </p>
          )}
          {props.preview?.skippedProviders.map(({ name, reason }) => (
            <p key={`${name}:${reason}`} className="text-muted-foreground text-xs">
              {reason === "quota"
                ? gt`${{ name }} skipped because its reported quota is exhausted.`
                : gt`${{ name }} skipped because it is unavailable.`}
            </p>
          ))}
          {historyOpen ? (
            <div className="grid gap-2 border-border border-t pt-2">
              <h3 className="font-medium text-xs">
                <T>Decisions on this device</T>
              </h3>
              {history.length > 0 ? (
                <ul className="grid gap-2">
                  {history.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-baseline justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate">
                          {entry.model} · {entry.provider}
                        </div>
                        <div className="truncate text-muted-foreground">
                          {modes[entry.mode]} · {taskLabels[entry.task.kind]} ·{" "}
                          {entry.status === "accepted" ? gt`Sent` : gt`Send failed`}
                        </div>
                        {entry.skippedProviders?.length > 0 ? (
                          <div className="truncate text-muted-foreground">
                            {gt`Skipped ${{ providers: entry.skippedProviders.map(({ name }) => name).join(", ") }}`}
                          </div>
                        ) : null}
                      </div>
                      <div className="grid shrink-0 text-right text-muted-foreground tabular-nums">
                        <span>{entry.score}/100</span>
                        <time dateTime={entry.at}>
                          {new Date(entry.at).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-xs">
                  <T>No routed sends in this environment yet.</T>
                </p>
              )}
            </div>
          ) : null}
          <p className="text-muted-foreground text-xs">
            <T>
              Scores use local estimates and reported limits. Pick a model to override routing for
              this composer.
            </T>
          </p>
        </div>
      </PopoverPopup>
    </Popover>
  );
}
