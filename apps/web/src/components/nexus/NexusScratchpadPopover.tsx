import { memo, useState } from "react";
import { T, useGT } from "gt-react";
import { CornerDownLeftIcon, NotebookPenIcon, Trash2Icon } from "lucide-react";

import { cn } from "~/lib/utils";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import {
  formatScratchpadPromptInjection,
  useNexusScratchpad,
  writeNexusScratchpad,
} from "./nexusStorage";

export const NexusScratchpadPopover = memo(function NexusScratchpadPopover(props: {
  readonly projectId: string | null;
  readonly projectTitle: string | null;
  readonly onInsertNotes: (text: string) => void;
}) {
  const gt = useGT();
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
            aria-label={gt`Project notes`}
            className={cn(
              "inline-flex h-5 cursor-pointer items-center gap-1 rounded px-1.5 font-mono text-2xs transition-colors duration-150",
              open
                ? "bg-card text-foreground"
                : "text-muted-foreground/85 hover:bg-card/80 hover:text-foreground",
            )}
          />
        }
      >
        <NotebookPenIcon className="size-3 shrink-0" />
        <span>
          <T>Notes</T>
        </span>
        {hasNotes ? <span aria-hidden className="size-1.5 rounded-full bg-success" /> : null}
      </PopoverTrigger>
      <PopoverPopup side="top" align="end" sideOffset={8} className="w-96 max-w-[calc(100vw-2rem)]">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-border/75 pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <NotebookPenIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate text-xs font-semibold text-foreground">
                <T>Scratchpad</T>
              </span>
              <span className="truncate rounded border border-border/70 bg-background/70 px-1.5 py-px font-mono text-3xs text-muted-foreground">
                {props.projectTitle ?? gt`Global`}
              </span>
            </div>
            <span className="shrink-0 font-mono text-3xs tabular-nums text-muted-foreground/75">
              {lineCount > 0 ? `${lineCount}L · ${entry.text.length}c` : gt`Empty`}
            </span>
          </div>

          <textarea
            rows={8}
            value={entry.text}
            onChange={(event) => writeNexusScratchpad(props.projectId, event.currentTarget.value)}
            placeholder={gt`Markdown notes, specs, checklists, or constraints for this workspace...`}
            aria-label={gt`Workspace scratchpad`}
            className="w-full resize-y rounded-md border border-border/80 bg-background/75 p-2.5 font-mono text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/55 focus:border-foreground/30"
          />

          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
            <Button
              type="button"
              size="xs"
              variant="ghost-muted"
              disabled={!hasNotes}
              onClick={() => writeNexusScratchpad(props.projectId, "")}
            >
              <Trash2Icon className="size-3" />
              <span>
                <T>Clear</T>
              </span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant="default"
              disabled={!hasNotes}
              onClick={() => {
                props.onInsertNotes(
                  formatScratchpadPromptInjection(props.projectTitle, entry.text),
                );
                setOpen(false);
              }}
            >
              <CornerDownLeftIcon className="size-3" />
              <span>
                <T>Insert into prompt</T>
              </span>
            </Button>
          </div>
        </div>
      </PopoverPopup>
    </Popover>
  );
});
