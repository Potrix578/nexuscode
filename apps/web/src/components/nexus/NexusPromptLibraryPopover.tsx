import { memo, useState } from "react";
import {
  BookmarkIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { cn } from "~/lib/utils";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import {
  deleteNexusPrompt,
  resetDefaultNexusPrompts,
  saveNexusPrompt,
  useNexusPrompts,
  type NexusPromptTemplate,
} from "./nexusStorage";

export const NexusPromptLibraryPopover = memo(function NexusPromptLibraryPopover(props: {
  readonly projectId: string | null;
  readonly projectTitle: string | null;
  readonly onInsertPrompt: (body: string) => void;
}) {
  const prompts = useNexusPrompts();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<"all" | "project">("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{
    readonly id?: string;
    readonly title: string;
    readonly body: string;
    readonly projectScoped: boolean;
  } | null>(null);

  const effectiveScope = props.projectId ? scope : "all";
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = prompts.filter((item) => {
    if (effectiveScope === "project" && item.projectId !== props.projectId) return false;
    if (item.projectId !== null && item.projectId !== props.projectId) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLocaleLowerCase().includes(normalizedQuery) ||
      item.body.toLocaleLowerCase().includes(normalizedQuery)
    );
  });

  const handleSave = () => {
    if (!editing) return;
    const title = editing.title.trim();
    const body = editing.body.trim();
    if (!title || !body) return;
    saveNexusPrompt({
      ...(editing.id ? { id: editing.id } : {}),
      title,
      body,
      projectId: editing.projectScoped && props.projectId ? props.projectId : null,
    });
    setEditing(null);
  };

  const handleSelect = (item: NexusPromptTemplate) => {
    props.onInsertPrompt(item.body);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setEditing(null);
          setQuery("");
        }
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Prompt library"
            className={cn(
              "inline-flex h-5 cursor-pointer items-center gap-1 rounded px-1.5 font-mono text-[11px] transition-colors duration-150",
              open
                ? "bg-card text-foreground"
                : "text-muted-foreground/85 hover:bg-card/80 hover:text-foreground",
            )}
          />
        }
      >
        <BookmarkIcon className="size-3 shrink-0" />
        {/* oxlint-disable-next-line t3code/no-untranslated-copy -- feature label */}
        <span>Prompts</span>
      </PopoverTrigger>
      <PopoverPopup side="top" align="end" sideOffset={8} className="w-96 max-w-[calc(100vw-2rem)] p-0">
        <div className="flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border/75 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <BookmarkIcon className="size-3.5 shrink-0 text-muted-foreground" />
              {/* oxlint-disable-next-line t3code/no-untranslated-copy -- feature title */}
              <span className="truncate text-xs font-semibold text-foreground">Prompt Library</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {props.projectId ? (
                <div className="inline-flex rounded-md border border-border/75 bg-background/60 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setScope("all")}
                    className={cn(
                      "cursor-pointer rounded-[4px] px-1.5 py-0.5 transition-colors",
                      effectiveScope === "all"
                        ? "bg-card font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {/* oxlint-disable-next-line t3code/no-untranslated-copy -- scope tab */}
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope("project")}
                    className={cn(
                      "cursor-pointer rounded-[4px] px-1.5 py-0.5 transition-colors",
                      effectiveScope === "project"
                        ? "bg-card font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {/* oxlint-disable-next-line t3code/no-untranslated-copy -- scope tab */}
                    Project
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    title: "",
                    body: "",
                    projectScoped: effectiveScope === "project" && props.projectId !== null,
                  })
                }
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                <PlusIcon className="size-3" />
                {/* oxlint-disable-next-line t3code/no-untranslated-copy -- action label */}
                <span>New</span>
              </button>
            </div>
          </div>

          {editing ? (
            <div className="flex flex-col gap-2.5 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  {/* oxlint-disable-next-line t3code/no-untranslated-copy -- form heading */}
                  {editing.id ? "Edit prompt" : "New prompt"}
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
                  aria-label="Cancel"
                >
                  <XIcon className="size-3.5" />
                </button>
              </div>
              <input
                type="text"
                autoFocus
                value={editing.title}
                onChange={(event) =>
                  setEditing((current) =>
                    current ? { ...current, title: event.currentTarget.value } : null,
                  )
                }
                placeholder="Prompt title (e.g. Strict PR Review)"
                className="h-8 w-full rounded-md border border-border bg-background/80 px-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-foreground/35"
              />
              <textarea
                rows={4}
                value={editing.body}
                onChange={(event) =>
                  setEditing((current) =>
                    current ? { ...current, body: event.currentTarget.value } : null,
                  )
                }
                placeholder="Reusable prompt instructions..."
                className="w-full resize-none rounded-md border border-border bg-background/80 p-2.5 text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-foreground/35"
              />
              <div className="flex items-center justify-between gap-2">
                {props.projectId ? (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={editing.projectScoped}
                      onChange={(event) =>
                        setEditing((current) =>
                          current
                            ? { ...current, projectScoped: event.currentTarget.checked }
                            : null,
                        )
                      }
                      className="size-3.5 accent-foreground"
                    />
                    <span className="truncate max-w-44">
                      {/* oxlint-disable-next-line t3code/no-untranslated-copy -- project scope checkbox */}
                      Only in {props.projectTitle ?? "project"}
                    </span>
                  </label>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={!editing.title.trim() || !editing.body.trim()}
                  onClick={handleSave}
                  className="inline-flex h-7 cursor-pointer items-center rounded-md bg-foreground px-3 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
                >
                  {/* oxlint-disable-next-line t3code/no-untranslated-copy -- save button */}
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-border/50 px-3 py-2">
                <div className="flex h-7 items-center gap-1.5 rounded-md border border-border/75 bg-background/70 px-2 text-xs text-muted-foreground focus-within:border-foreground/30 focus-within:text-foreground">
                  <SearchIcon className="size-3.5 shrink-0 opacity-70" />
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    placeholder="Filter prompts..."
                    className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      <XIcon className="size-3" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
                    <span className="text-xs text-muted-foreground">
                      {/* oxlint-disable-next-line t3code/no-untranslated-copy -- empty state */}
                      No prompts match this filter.
                    </span>
                    {prompts.length === 0 ? (
                      <button
                        type="button"
                        onClick={resetDefaultNexusPrompts}
                        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-border px-2 text-[11px] text-foreground hover:bg-card"
                      >
                        <RotateCcwIcon className="size-3" />
                        {/* oxlint-disable-next-line t3code/no-untranslated-copy -- restore button */}
                        Restore presets
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <ul className="flex flex-col gap-0.5">
                    {filtered.map((item) => (
                      <li
                        key={item.id}
                        className="group/prompt flex items-start gap-1 rounded-md transition-colors hover:bg-card"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelect(item)}
                          className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 px-2.5 py-2 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-medium text-foreground">
                              {item.title}
                            </span>
                            {item.projectId ? (
                              <span className="shrink-0 rounded border border-border/70 bg-background/70 px-1 py-px font-mono text-[9px] uppercase text-muted-foreground">
                                {/* oxlint-disable-next-line t3code/no-untranslated-copy -- badge */}
                                Project
                              </span>
                            ) : null}
                          </div>
                          <span className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                            {item.body}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5 pe-1.5 pt-1.5 opacity-0 transition-opacity group-hover/prompt:opacity-100 focus-within:opacity-100">
                          <button
                            type="button"
                            aria-label="Edit prompt"
                            onClick={() =>
                              setEditing({
                                id: item.id,
                                title: item.title,
                                body: item.body,
                                projectScoped: item.projectId !== null,
                              })
                            }
                            className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <PencilIcon className="size-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete prompt"
                            onClick={() => deleteNexusPrompt(item.id)}
                            className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                          >
                            <Trash2Icon className="size-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </PopoverPopup>
    </Popover>
  );
});
