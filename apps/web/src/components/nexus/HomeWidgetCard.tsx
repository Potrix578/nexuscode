import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@nexuscode/client-runtime/environment";
import { thrownErrorMessage } from "@nexuscode/client-runtime/errors";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@nexuscode/client-runtime/state/runtime";
import type { EnvironmentId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import type {
  HomeWidget,
  HomeWidgetButton,
  HomeWidgetCounter,
  HomeWidgetElement,
  HomeWidgetGauge,
  HomeWidgetList,
  HomeWidgetText,
} from "@nexuscode/contracts/homeWidget";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT, useMessages } from "gt-react";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ExternalLinkIcon,
  LayoutGridIcon,
  MinusIcon,
  PlayIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";

import { useComposerHandleContext } from "~/composerHandleContext";
import { cn } from "~/lib/utils";
import { serverEnvironment } from "~/state/server";
import { useAtomCommand } from "~/state/use-atom-command";
import { buildThreadRouteParams } from "~/threadRoutes";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { toastManager } from "../ui/toast";
import {
  buildCounterStepEdit,
  buildListToggleEdit,
  clampGaugePercent,
  isSafeHttpsWidgetUrl,
  resolveHomeWidgetToneFillClass,
  resolveHomeWidgetToneTextClass,
} from "./homeWidget.logic";

export interface HomeWidgetCardProps {
  readonly environmentId: EnvironmentId;
  readonly widget: HomeWidget;
  readonly currentThreadId?: ThreadId | null;
  readonly compact?: boolean;
  readonly onAfterNavigate?: () => void;
}

export function HomeWidgetCard({
  environmentId,
  widget,
  currentThreadId = null,
  compact = false,
  onAfterNavigate,
}: HomeWidgetCardProps) {
  const gt = useGT();
  const messages = useMessages();
  const navigate = useNavigate();
  const composerHandleRef = useComposerHandleContext();
  const canOperate = useAtomValue(
    serverEnvironment.applyHomeWidgetEdits.permissionAtom(environmentId),
  );
  const canRunTask = useAtomValue(
    serverEnvironment.runScheduledTaskNow.permissionAtom(environmentId),
  );
  const applyEdits = useAtomCommand(serverEnvironment.applyHomeWidgetEdits, {
    label: "home widget apply edits",
    reportFailure: false,
  });
  const deleteWidget = useAtomCommand(serverEnvironment.deleteHomeWidget, {
    label: "home widget delete",
    reportFailure: false,
  });
  const runTaskNow = useAtomCommand(serverEnvironment.runScheduledTaskNow, {
    label: "home widget run scheduled task",
    reportFailure: false,
  });

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reportError = (title: string, error: unknown) => {
    toastManager.add({
      type: "error",
      title,
      description: thrownErrorMessage(error, messages) ?? gt`Please try again.`,
    });
  };

  const handleToggleListItem = async (elementIndex: number, itemIndex: number) => {
    if (!canOperate || busyKey !== null) return;
    const input = buildListToggleEdit(widget, elementIndex, itemIndex);
    if (!input) return;
    const key = `list:${elementIndex}:${itemIndex}`;
    setBusyKey(key);
    const result = await applyEdits({ environmentId, input });
    setBusyKey(null);
    if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
      reportError(gt`Could not update checklist item`, squashAtomCommandFailure(result));
    }
  };

  const handleStepCounter = async (elementIndex: number, direction: 1 | -1) => {
    if (!canOperate || busyKey !== null) return;
    const input = buildCounterStepEdit(widget, elementIndex, direction);
    if (!input) return;
    const key = `counter:${elementIndex}`;
    setBusyKey(key);
    const result = await applyEdits({ environmentId, input });
    setBusyKey(null);
    if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
      reportError(gt`Could not update counter`, squashAtomCommandFailure(result));
    }
  };

  const handleWidgetButton = async (button: HomeWidgetButton, key: string) => {
    if (button.action.type === "url") {
      if (!isSafeHttpsWidgetUrl(button.action.url)) {
        toastManager.add({
          type: "error",
          title: gt`Blocked unsafe widget link`,
          description: gt`Only HTTPS links can be opened from widgets.`,
        });
        return;
      }
      window.open(button.action.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (button.action.type === "prompt") {
      if (widget.threadId && widget.threadId !== currentThreadId) {
        onAfterNavigate?.();
        void navigate({
          to: "/$environmentId/$threadId",
          params: buildThreadRouteParams(scopeThreadRef(environmentId, widget.threadId)),
        });
      }
      const inserted = composerHandleRef?.current?.insertTextAtEnd(button.action.text);
      if (inserted) {
        toastManager.add({
          type: "info",
          title: gt`Inserted widget prompt into composer`,
        });
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(button.action.text).catch(() => {});
        toastManager.add({
          type: "info",
          title: gt`Copied widget prompt to clipboard`,
        });
      }
      return;
    }
    if (button.action.type === "runTask") {
      if (!canRunTask || busyKey !== null) return;
      setBusyKey(key);
      const result = await runTaskNow({
        environmentId,
        input: { id: button.action.scheduledTaskId },
      });
      setBusyKey(null);
      if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
        reportError(gt`Could not run scheduled task`, squashAtomCommandFailure(result));
      } else if (result._tag === "Success") {
        toastManager.add({
          type: "success",
          title: gt`Task triggered`,
          description: button.label,
        });
      }
    }
  };

  const handleDelete = async () => {
    if (!canOperate || deleting) return;
    setDeleting(true);
    const result = await deleteWidget({
      environmentId,
      input: { id: widget.id },
    });
    setDeleting(false);
    if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
      reportError(gt`Could not delete widget`, squashAtomCommandFailure(result));
    }
  };

  const showOpenThread = widget.threadId !== undefined && widget.threadId !== currentThreadId;
  const elementSignature = (element: HomeWidgetElement): string => {
    switch (element.type) {
      case "text":
        return `text:${element.style ?? "body"}:${element.text}`;
      case "gauge":
        return `gauge:${element.label}`;
      case "counter":
        return `counter:${element.label}`;
      case "button":
        return `button:${element.label}:${element.action.type}`;
      case "list":
        return `list:${element.items.map((item) => item.text).join("|")}`;
      case "row":
        return `row:${element.items.map((child) => child.type).join(",")}`;
    }
  };
  const seenElements = new Map<string, number>();
  const keyedElements = widget.elements.map((element, elementIndex) => {
    const sig = elementSignature(element);
    const occurrence = seenElements.get(sig) ?? 0;
    seenElements.set(sig, occurrence + 1);
    return {
      key: `${widget.id}:${sig}:${occurrence}`,
      element,
      elementIndex,
    };
  });

  return (
    <article
      data-home-widget-card={widget.id}
      className={cn(
        "flex flex-col rounded-2xl border border-border/70 bg-card text-card-foreground transition-colors",
        compact ? "gap-2.5 p-3.5" : "gap-3 p-4",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <LayoutGridIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <h3 className="truncate text-xs font-semibold text-foreground">{widget.title}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {showOpenThread ? (
            <SharedTooltipTrigger
              label={gt`Open source thread`}
              render={
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost-muted"
                  aria-label={gt`Open source thread`}
                  onClick={() => {
                    if (!widget.threadId) return;
                    onAfterNavigate?.();
                    void navigate({
                      to: "/$environmentId/$threadId",
                      params: buildThreadRouteParams(
                        scopeThreadRef(environmentId, widget.threadId),
                      ),
                    });
                  }}
                />
              }
            >
              <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
            </SharedTooltipTrigger>
          ) : null}
          {canOperate ? (
            <SharedTooltipTrigger
              label={gt`Remove widget`}
              render={
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost-muted"
                  aria-label={gt`Remove widget`}
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                />
              }
            >
              <Trash2Icon className="size-3.5" aria-hidden="true" />
            </SharedTooltipTrigger>
          ) : null}
        </div>
      </header>

      <div className="flex flex-col gap-2.5">
        {keyedElements.map(({ key, element, elementIndex }) => (
          <HomeWidgetElementView
            key={key}
            element={element}
            elementIndex={elementIndex}
            canOperate={canOperate}
            canRunTask={canRunTask}
            busyKey={busyKey}
            onToggleListItem={(itemIndex) => void handleToggleListItem(elementIndex, itemIndex)}
            onStepCounter={(direction) => void handleStepCounter(elementIndex, direction)}
            onTriggerButton={(button, btnKey) => void handleWidgetButton(button, btnKey)}
          />
        ))}
      </div>
    </article>
  );
}

function HomeWidgetElementView(props: {
  readonly element: HomeWidgetElement;
  readonly elementIndex: number;
  readonly canOperate: boolean;
  readonly canRunTask: boolean;
  readonly busyKey: string | null;
  readonly onToggleListItem: (itemIndex: number) => void;
  readonly onStepCounter: (direction: 1 | -1) => void;
  readonly onTriggerButton: (button: HomeWidgetButton, key: string) => void;
}) {
  const { element } = props;
  if (element.type === "text") {
    return <WidgetTextView element={element} />;
  }
  if (element.type === "gauge") {
    return <WidgetGaugeView element={element} />;
  }
  if (element.type === "list") {
    return (
      <WidgetListView
        element={element}
        canOperate={props.canOperate}
        busy={props.busyKey?.startsWith(`list:${props.elementIndex}:`) ?? false}
        onToggle={props.onToggleListItem}
      />
    );
  }
  if (element.type === "counter") {
    return (
      <WidgetCounterView
        element={element}
        canOperate={props.canOperate}
        busy={props.busyKey === `counter:${props.elementIndex}`}
        onStep={props.onStepCounter}
      />
    );
  }
  if (element.type === "button") {
    const key = `button:${props.elementIndex}`;
    return (
      <WidgetButtonView
        element={element}
        canRunTask={props.canRunTask}
        busy={props.busyKey === key}
        onClick={() => props.onTriggerButton(element, key)}
      />
    );
  }
  if (element.type === "row") {
    const gridCols =
      element.items.length === 1
        ? "grid-cols-1"
        : element.items.length === 2
          ? "grid-cols-2"
          : element.items.length === 3
            ? "grid-cols-3"
            : "grid-cols-2 sm:grid-cols-4";
    return (
      <div className={cn("grid items-center gap-2.5", gridCols)}>
        {element.items.map((item, childIndex) => {
          const childKey = `row:${props.elementIndex}:${childIndex}`;
          if (item.type === "text") {
            return <WidgetTextView key={childKey} element={item} />;
          }
          if (item.type === "gauge") {
            return <WidgetGaugeView key={childKey} element={item} />;
          }
          return (
            <WidgetButtonView
              key={childKey}
              element={item}
              canRunTask={props.canRunTask}
              busy={props.busyKey === childKey}
              onClick={() => props.onTriggerButton(item, childKey)}
            />
          );
        })}
      </div>
    );
  }
  return null;
}

function WidgetTextView({ element }: { readonly element: HomeWidgetText }) {
  const toneClass = resolveHomeWidgetToneTextClass(element.tone);
  const styleClass =
    element.style === "metric"
      ? "text-2xl font-semibold tracking-tight tabular-nums leading-none"
      : element.style === "title"
        ? "text-sm font-semibold leading-snug"
        : element.style === "caption"
          ? "text-2xs leading-snug text-muted-foreground"
          : "text-xs leading-relaxed";
  return (
    <p className={cn("min-w-0 break-words", styleClass, element.style !== "caption" && toneClass)}>
      {element.text}
    </p>
  );
}

function WidgetGaugeView({ element }: { readonly element: HomeWidgetGauge }) {
  const percent = clampGaugePercent(element.value);
  const valueLabel = element.valueText ?? `${percent}%`;
  const fillClass = resolveHomeWidgetToneFillClass(element.tone);
  const textClass = resolveHomeWidgetToneTextClass(element.tone);

  return (
    <div className="min-w-0 space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-2xs">
        <span className="truncate text-muted-foreground">{element.label}</span>
        <span className={cn("shrink-0 font-mono font-medium tabular-nums", textClass)}>
          {valueLabel}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={element.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.08]"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-200", fillClass)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function WidgetListView(props: {
  readonly element: HomeWidgetList;
  readonly canOperate: boolean;
  readonly busy: boolean;
  readonly onToggle: (index: number) => void;
}) {
  const { element, canOperate, busy, onToggle } = props;
  const interactive = element.toggleable === true && canOperate;
  const seenItems = new Map<string, number>();
  const keyedItems = element.items.map((item, itemIndex) => {
    const sig = `${item.text}:${item.detail ?? ""}`;
    const occurrence = seenItems.get(sig) ?? 0;
    seenItems.set(sig, occurrence + 1);
    return { key: `${sig}:${occurrence}`, item, itemIndex };
  });

  return (
    <ul className="space-y-1" data-home-widget-list>
      {keyedItems.map(({ key, item, itemIndex }) => {
        const hasCheckbox = item.done !== undefined || element.toggleable === true;
        const checked = item.done === true;
        const content = (
          <>
            {hasCheckbox ? (
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-3.5 shrink-0 place-items-center rounded border transition-colors",
                  checked
                    ? "border-success/70 bg-success/20 text-success"
                    : "border-foreground/20 bg-background/60 text-transparent",
                )}
              >
                <CheckIcon className="size-2.5" strokeWidth={3} />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="size-1 shrink-0 rounded-full bg-muted-foreground/60"
              />
            )}
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-xs",
                checked ? "text-muted-foreground line-through" : "text-foreground",
              )}
            >
              {item.text}
            </span>
            {item.detail ? (
              <span className="shrink-0 font-mono text-2xs text-muted-foreground">
                {item.detail}
              </span>
            ) : null}
          </>
        );

        return (
          <li key={key}>
            {interactive ? (
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                disabled={busy}
                onClick={() => onToggle(itemIndex)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-foreground/[0.04] disabled:opacity-60"
              >
                {content}
              </button>
            ) : (
              <div className="flex items-center gap-2 px-1.5 py-1">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function WidgetCounterView(props: {
  readonly element: HomeWidgetCounter;
  readonly canOperate: boolean;
  readonly busy: boolean;
  readonly onStep: (direction: 1 | -1) => void;
}) {
  const gt = useGT();
  const { element, canOperate, busy, onStep } = props;
  const toneClass = resolveHomeWidgetToneTextClass(element.tone);

  return (
    <div
      data-home-widget-counter
      className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/60 px-3 py-2"
    >
      <div className="min-w-0">
        <p className="truncate text-2xs text-muted-foreground">{element.label}</p>
        <p className={cn("font-mono text-base font-semibold tabular-nums", toneClass)}>
          {element.value}
        </p>
      </div>
      {canOperate ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            disabled={busy}
            aria-label={gt`Decrease ${{ label: element.label }}`}
            onClick={() => onStep(-1)}
          >
            <MinusIcon className="size-3" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            disabled={busy}
            aria-label={gt`Increase ${{ label: element.label }}`}
            onClick={() => onStep(1)}
          >
            <PlusIcon className="size-3" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function WidgetButtonView(props: {
  readonly element: HomeWidgetButton;
  readonly canRunTask: boolean;
  readonly busy: boolean;
  readonly onClick: () => void;
}) {
  const { element, canRunTask, busy, onClick } = props;
  const disabled = busy || (element.action.type === "runTask" && !canRunTask);
  const Icon =
    element.action.type === "url"
      ? ExternalLinkIcon
      : element.action.type === "runTask"
        ? PlayIcon
        : SendIcon;
  const variant =
    element.tone === "danger"
      ? "destructive-outline"
      : element.tone === "primary" || element.tone === "accent"
        ? "secondary"
        : "outline";

  return (
    <Button
      type="button"
      size="xs"
      variant={variant}
      disabled={disabled}
      className="w-full justify-center"
      onClick={onClick}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span className="truncate">{element.label}</span>
    </Button>
  );
}

/** Shown in the timeline when an agent saved a widget that was later deleted. */
export function DeletedHomeWidgetNotice() {
  return (
    <div className="mx-1 flex items-center gap-3 rounded-xl border border-border/70 bg-card px-3.5 py-2.5 text-sm">
      <LayoutGridIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">
          <T>Home widget removed</T>
        </p>
        <p className="text-2xs text-muted-foreground">
          <T>This widget is no longer saved on the server.</T>
        </p>
      </div>
    </div>
  );
}
