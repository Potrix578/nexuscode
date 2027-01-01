import { memo, useState } from "react";
import { T, useGT } from "gt-react";
import { Minimize2Icon, ZapIcon } from "lucide-react";
import type { ContextWindowSnapshot } from "@nexuscode/client-runtime/state/context-window";

import { useFormattingLocale } from "~/i18n/I18nProvider";
import { formatContextWindowTokens } from "~/lib/contextWindow";
import { cn } from "~/lib/utils";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";

const WORKSPACE_MCP_PREFIX = "t3_workspace_";

function formatThreadCost(
  cost: { readonly amount: number; readonly currency: string } | null | undefined,
  locale: string | undefined,
): string | null {
  if (!cost || !Number.isFinite(cost.amount) || cost.amount <= 0) return null;
  const fractionDigits = cost.amount < 0.01 ? 4 : 2;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: cost.currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(cost.amount);
  } catch {
    return `${cost.currency} ${cost.amount.toFixed(fractionDigits)}`;
  }
}

export function isWorkspaceMcpToolName(toolName: string | null | undefined): boolean {
  if (!toolName) return false;
  return toolName.includes(WORKSPACE_MCP_PREFIX);
}

export const NexusTokenSaverStatus = memo(function NexusTokenSaverStatus(props: {
  readonly contextWindow: ContextWindowSnapshot | null;
  readonly workspaceMcpCalls: number;
  readonly workspaceMcpEnabled?: boolean | undefined;
  readonly compactDisabled: boolean;
  readonly onCompactContext: () => void;
}) {
  const gt = useGT();
  const [open, setOpen] = useState(false);
  const locale = useFormattingLocale();
  const used = props.contextWindow?.usedTokens ?? null;
  const max = props.contextWindow?.maxTokens ?? null;
  const cached = props.contextWindow?.cachedInputTokens ?? null;
  const formattedCost = formatThreadCost(props.contextWindow?.cost, locale);
  const pct =
    props.contextWindow?.usedPercentage !== null &&
    props.contextWindow?.usedPercentage !== undefined
      ? Math.max(0, Math.min(100, Math.round(props.contextWindow.usedPercentage)))
      : null;

  const meterColor =
    pct !== null && pct >= 90
      ? "bg-destructive"
      : pct !== null && pct >= 75
        ? "bg-warning"
        : "bg-foreground/75";

  const mcpStatusLabel =
    props.workspaceMcpEnabled === true
      ? gt`MCP active`
      : props.workspaceMcpEnabled === false
        ? gt`MCP disabled`
        : gt`MCP unknown`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={gt`Context and tools`}
            className={cn(
              "inline-flex h-5 cursor-pointer items-center gap-1.5 rounded px-1.5 font-mono text-2xs tabular-nums transition-colors duration-150",
              open
                ? "bg-card text-foreground"
                : "text-muted-foreground/85 hover:bg-card/80 hover:text-foreground",
            )}
          />
        }
      >
        <ZapIcon className="size-3 shrink-0 text-success" />
        {used !== null && max !== null ? (
          <>
            <span>
              {formatContextWindowTokens(used, locale)}/{formatContextWindowTokens(max, locale)}
            </span>
            {pct !== null ? (
              <span
                aria-hidden
                className="hidden h-1.5 w-8 overflow-hidden rounded-full bg-border sm:inline-flex"
              >
                <span
                  className={cn("h-full rounded-full", meterColor)}
                  style={{ width: `${pct}%` }}
                />
              </span>
            ) : null}
          </>
        ) : (
          <span>
            <T>Context and tools</T>
          </span>
        )}
        {props.workspaceMcpCalls > 0 ? (
          <span className="text-muted-foreground/70">· {props.workspaceMcpCalls} MCP</span>
        ) : null}
        {formattedCost ? <span className="text-muted-foreground/70">· {formattedCost}</span> : null}
      </PopoverTrigger>
      <PopoverPopup side="top" align="end" sideOffset={8} className="w-80 max-w-[calc(100vw-2rem)]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border/75 pb-2">
            <div className="flex items-center gap-1.5">
              <ZapIcon className="size-3.5 text-success" />
              <span className="text-xs font-semibold text-foreground">
                <T>Context and tools</T>
              </span>
            </div>
            <span className="rounded border border-success/30 bg-success/10 px-1.5 py-px font-mono text-3xs text-success">
              {mcpStatusLabel}
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {/* Context window telemetry */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between font-mono text-2xs">
                <span className="text-muted-foreground">
                  <T>Context window</T>
                </span>
                <span className="tabular-nums text-foreground">
                  {used !== null && max !== null
                    ? `${formatContextWindowTokens(used, locale)} / ${formatContextWindowTokens(max, locale)}${pct !== null ? ` (${pct}%)` : ""}`
                    : gt`No active usage yet`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/80">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-200", meterColor)}
                  style={{ width: `${pct ?? 0}%` }}
                />
              </div>
              {cached !== null && cached > 0 ? (
                <div className="flex items-center justify-between font-mono text-3xs text-muted-foreground">
                  <span>
                    <T>Cached input tokens</T>
                  </span>
                  <span className="tabular-nums text-foreground/85">
                    {formatContextWindowTokens(cached, locale)}
                  </span>
                </div>
              ) : null}
              {formattedCost ? (
                <div className="flex items-center justify-between font-mono text-3xs text-muted-foreground">
                  <span>
                    <T>Thread cost</T>
                  </span>
                  <span className="tabular-nums text-foreground/85">{formattedCost}</span>
                </div>
              ) : null}
            </div>

            {/* Workspace MCP engine telemetry */}
            <div className="flex flex-col gap-1.5 rounded-md border border-border/70 bg-background/60 p-2.5">
              <div className="flex items-center justify-between font-mono text-2xs">
                <span className="text-muted-foreground">
                  <T>Workspace MCP reads</T>
                </span>
                <span className="tabular-nums font-medium text-foreground">
                  {props.workspaceMcpCalls}
                </span>
              </div>
              <p className="text-2xs leading-snug text-muted-foreground">
                <T>
                  Batched line-sliced reads, symbol outlines, and grouped search keep large files
                  out of context.
                </T>
              </p>
            </div>

            {/* 1-click Compact action */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled={props.compactDisabled}
              onClick={() => {
                props.onCompactContext();
                setOpen(false);
              }}
            >
              <Minimize2Icon className="size-3.5 text-muted-foreground" />
              <span>
                <T>Compact context now</T>
              </span>
            </Button>
          </div>
        </div>
      </PopoverPopup>
    </Popover>
  );
});
