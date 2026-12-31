import { memo, useState } from "react";
import { Minimize2Icon, ZapIcon } from "lucide-react";
import type { ContextWindowSnapshot } from "@nexuscode/client-runtime/state/context-window";

import { useFormattingLocale } from "~/i18n/I18nProvider";
import { formatContextWindowTokens } from "~/lib/contextWindow";
import { cn } from "~/lib/utils";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";

const WORKSPACE_MCP_PREFIX = "t3_workspace_";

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
  const [open, setOpen] = useState(false);
  const locale = useFormattingLocale();
  const used = props.contextWindow?.usedTokens ?? null;
  const max = props.contextWindow?.maxTokens ?? null;
  const cached = props.contextWindow?.cachedInputTokens ?? null;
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

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Contexto e ferramentas"
            className={cn(
              "inline-flex h-5 cursor-pointer items-center gap-1.5 rounded px-1.5 font-mono text-[11px] tabular-nums transition-colors duration-150",
              open
                ? "bg-card text-foreground"
                : "text-muted-foreground/85 hover:bg-card/80 hover:text-foreground",
            )}
          />
        }
      >
        <ZapIcon className="size-3 shrink-0 text-[#4cc38a]" />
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
          /* oxlint-disable-next-line t3code/no-untranslated-copy -- feature name */
          <span>Contexto e ferramentas</span>
        )}
        {props.workspaceMcpCalls > 0 ? (
          <span className="text-muted-foreground/70">· {props.workspaceMcpCalls} MCP</span>
        ) : null}
      </PopoverTrigger>
      <PopoverPopup
        side="top"
        align="end"
        sideOffset={8}
        className="w-80 max-w-[calc(100vw-2rem)] p-0"
      >
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-border/75 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <ZapIcon className="size-3.5 text-[#4cc38a]" />
              {/* oxlint-disable-next-line t3code/no-untranslated-copy -- feature heading */}
              <span className="text-xs font-semibold text-foreground">Contexto e ferramentas</span>
            </div>
            <span className="rounded border border-[#4cc38a]/30 bg-[#4cc38a]/10 px-1.5 py-px font-mono text-[10px] text-[#4cc38a]">
              {/* oxlint-disable-next-line t3code/no-untranslated-copy -- status pill */}
              {props.workspaceMcpEnabled === true
                ? "MCP disponível"
                : props.workspaceMcpEnabled === false
                  ? "MCP desativado"
                  : "MCP desconhecido"}
            </span>
          </div>

          <div className="flex flex-col gap-3 p-3">
            {/* Context window telemetry */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                {/* oxlint-disable-next-line t3code/no-untranslated-copy -- metric label */}
                <span className="text-muted-foreground">Context window</span>
                <span className="tabular-nums text-foreground">
                  {used !== null && max !== null
                    ? `${formatContextWindowTokens(used, locale)} / ${formatContextWindowTokens(max, locale)}${pct !== null ? ` (${pct}%)` : ""}`
                    : "No active usage yet"}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/80">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-200", meterColor)}
                  style={{ width: `${pct ?? 0}%` }}
                />
              </div>
              {cached !== null && cached > 0 ? (
                <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                  {/* oxlint-disable-next-line t3code/no-untranslated-copy -- metric label */}
                  <span>Cached input tokens</span>
                  <span className="tabular-nums text-foreground/85">
                    {formatContextWindowTokens(cached, locale)}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Workspace MCP engine telemetry */}
            <div className="flex flex-col gap-1.5 rounded-md border border-border/70 bg-background/60 p-2.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                {/* oxlint-disable-next-line t3code/no-untranslated-copy -- metric label */}
                <span className="text-muted-foreground">Workspace MCP reads</span>
                <span className="tabular-nums font-medium text-foreground">
                  {props.workspaceMcpCalls}
                </span>
              </div>
              <p className="text-[11px] leading-snug text-muted-foreground">
                {/* oxlint-disable-next-line t3code/no-untranslated-copy -- explanation */}
                Batched line-sliced reads, symbol outlines, and grouped search keep large files out
                of context.
              </p>
            </div>

            {/* 1-click Compact action */}
            <button
              type="button"
              disabled={props.compactDisabled}
              onClick={() => {
                props.onCompactContext();
                setOpen(false);
              }}
              className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-card text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-45"
            >
              <Minimize2Icon className="size-3.5 text-muted-foreground" />
              {/* oxlint-disable-next-line t3code/no-untranslated-copy -- action label */}
              <span>Compact context now</span>
            </button>
          </div>
        </div>
      </PopoverPopup>
    </Popover>
  );
});
