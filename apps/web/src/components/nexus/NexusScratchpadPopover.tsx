import { memo, useState } from "react";
import { CornerDownLeftIcon, NotebookPenIcon, Trash2Icon } from "lucide-react";

import { cn } from "~/lib/utils";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { useNexusScratchpad, writeNexusScratchpad } from "./nexusStorage";

export const NexusScratchpadPopover = memo(function NexusScratchpadPopover(props: {
  readonly projectId: string | null;
  readonly projectTitle: string | null;
  readonly onInsertNotes: (text: string) => void;
}) {
  const entry = useNexusScratchpad(props.projectId);
  const [open, setOpen] = useState(false);
  const hasNotes = entry.text.trim().length > 0;
  const lineCount = entry.text ? entry.text.split("\n").length : 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Project notes"
            className={cn(
              "inline-flex h-5 cursor-pointer items-center gap-1 rounded px-1.5 font-mono text-[11px] transition-colors duration-150",
              open
                ? "bg-card text-foreground"
                : "text-muted-foreground/85 hover:bg-card/80 hover:text-foreground",
            )}
          />
        }
      >
        <NotebookPenIcon className="size-3 shrink-0" />
        {/* oxlint-disable-next-line t3code/no-untranslated-copy -- feature label */}
        <span>Notes</span>
        {hasNotes ? (
          <span aria-hidden className="size-1.5 rounded-full bg-foreground/75" />
        ) : null}
      </PopoverTrigger>
      <PopoverPopup side="top" align="end" sideOffset={8} className="w-96 max-w-[calc(100vw-2rem)] p-0">
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border/75 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <NotebookPenIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate text-xs font-semibold text-foreground">
                {/* oxlint-disable-next-line t3code/no-untranslated-copy -- scratchpad heading */}
                Scratchpad
              </span>
              <span className="truncate rounded border border-border/70 bg-background/70 px-1.5 py-px font-mono text-[10px] text-muted-foreground">
                {props.projectTitle ?? "Global"}
              </span>
            </div>
            <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground/75">
              {lineCount > 0 ? `${lineCount}L · ${entry.text.length}c` : "Empty"}
            </span>
          </div>

          <div className="p-2.5">
            <textarea
              rows={8}
              value={entry.text}
              onChange={(event) => writeNexusScratchpad(props.projectId, event.currentTarget.value)}
              placeholder="Markdown notes, specs, checklists, or constraints for this workspace..."
              className="w-full resize-y rounded-md border border-border/80 bg-background/75 p-2.5 font-mono text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/55 focus:border-foreground/30"
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
            <button
              type="button"
              disabled={!hasNotes}
              onClick={() => writeNexusScratchpad(props.projectId, "")}
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded px-2 text-[11px] text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
            >
              <Trash2Icon className="size-3" />
              {/* oxlint-disable-next-line t3code/no-untranslated-copy -- clear notes */}
              <span>Clear</span>
            </button>
            <button
              type="button"
              disabled={!hasNotes}
              onClick={() => {
                props.onInsertNotes(
                  `Context notes (${props.projectTitle ?? "Workspace"}):\n${entry.text.trim()}`,
                );
                setOpen(false);
              }}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-foreground px-2.5 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
            >
              <CornerDownLeftIcon className="size-3" />
              {/* oxlint-disable-next-line t3code/no-untranslated-copy -- inject notes button */}
              <span>Insert into prompt</span>
            </button>
          </div>
        </div>
      </PopoverPopup>
    </Popover>
  );
});
