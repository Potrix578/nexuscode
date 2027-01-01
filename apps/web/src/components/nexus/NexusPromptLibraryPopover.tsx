import { memo, useState } from "react";
import { T, useGT, Var } from "gt-react";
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
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import {
  deleteNexusPrompt,
  filterNexusPromptsForProject,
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
  const gt = useGT();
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
  const filtered = filterNexusPromptsForProject(prompts, props.projectId, effectiveScope).filter(
    (item) => {
      if (!normalizedQuery) return true;
      return (
        item.title.toLocaleLowerCase().includes(normalizedQuery) ||
        item.body.toLocaleLowerCase().includes(normalizedQuery)
      );
    },
  );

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
            aria-label={gt`Prompt library`}
            className={cn(
              "inline-flex h-5 cursor-pointer items-center gap-1 rounded px-1.5 font-mono text-2xs transition-colors duration-150",
              open
                ? "bg-card text-foreground"
                : "text-muted-foreground/85 hover:bg-card/80 hover:text-foreground",
            )}
          />
        }
      >
        <BookmarkIcon className="size-3 shrink-0" />
        <span>
          <T>Prompts</T>
        </span>
      </PopoverTrigger>
      <PopoverPopup side="top" align="end" sideOffset={8} className="w-96 max-w-[calc(100vw-2rem)]">
        <div className="flex flex-col gap-2.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border/75 pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <BookmarkIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate text-xs font-semibold text-foreground">
                <T>Prompt Library</T>
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {props.projectId ? (
                <div className="inline-flex rounded-md border border-border/75 bg-background/60 p-0.5 text-2xs">
                  <button
                    type="button"
                    onClick={() => setScope("all")}
                    className={cn(
                      "cursor-pointer rounded-sm px-1.5 py-0.5 transition-colors",
                      effectiveScope === "all"
                        ? "bg-card font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <T>All</T>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope("project")}
                    className={cn(
                      "cursor-pointer rounded-sm px-1.5 py-0.5 transition-colors",
                      effectiveScope === "project"
                        ? "bg-card font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <T>Project</T>
                  </button>
                </div>
              ) : null}
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setEditing({
                    title: "",
                    body: "",
                    projectScoped: effectiveScope === "project" && props.projectId !== null,
                  })
                }
              >
                <PlusIcon className="size-3" />
                <span>
                  <T>New</T>
                </span>
              </Button>
            </div>
          </div>

          {editing ? (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-3xs uppercase tracking-wider text-muted-foreground">
                  {editing.id ? <T>Edit prompt</T> : <T>New prompt</T>}
                </span>
                <Button
                  type="button"
                  size="icon-micro"
                  variant="ghost-muted"
                  onClick={() => setEditing(null)}
                  aria-label={gt`Cancel`}
                >
                  <XIcon className="size-3.5" />
                </Button>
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
                placeholder={gt`Prompt title (e.g. Strict PR Review)`}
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
                placeholder={gt`Reusable prompt instructions...`}
                className="w-full resize-none rounded-md border border-border bg-background/80 p-2.5 text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-foreground/35"
              />
              <div className="flex items-center justify-between gap-2">
                {props.projectId ? (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-2xs text-muted-foreground">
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
                    <span className="max-w-44 truncate">
                      <T>
                        Only in <Var>{props.projectTitle ?? gt`project`}</Var>
                      </T>
                    </span>
                  </label>
                ) : (
                  <span />
                )}
                <Button
                  type="button"
                  size="xs"
                  variant="default"
                  disabled={!editing.title.trim() || !editing.body.trim()}
                  onClick={handleSave}
                >
                  <T>Save</T>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex h-7 items-center gap-1.5 rounded-md border border-border/75 bg-background/70 px-2 text-xs text-muted-foreground focus-within:border-foreground/30 focus-within:text-foreground">
                <SearchIcon className="size-3.5 shrink-0 opacity-70" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  placeholder={gt`Filter prompts...`}
                  aria-label={gt`Filter prompts`}
                  className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
                />
                {query ? (
                  <Button
                    type="button"
                    size="icon-micro"
                    variant="ghost-muted"
                    aria-label={gt`Clear prompt filter`}
                    onClick={() => setQuery("")}
                  >
                    <XIcon className="size-3" />
                  </Button>
                ) : null}
              </div>

              <div className="max-h-72 overflow-y-auto">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
                    <span className="text-xs text-muted-foreground">
                      <T>No prompts match this filter.</T>
                    </span>
                    {prompts.length === 0 ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={resetDefaultNexusPrompts}
                      >
                        <RotateCcwIcon className="size-3" />
                        <T>Restore presets</T>
                      </Button>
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
                          className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 px-2 py-1.5 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-medium text-foreground">
                              {item.title}
                            </span>
                            {item.projectId ? (
                              <span className="shrink-0 rounded border border-border/70 bg-background/70 px-1 py-px font-mono text-3xs uppercase text-muted-foreground">
                                <T>Project</T>
                              </span>
                            ) : null}
                          </div>
                          <span className="line-clamp-2 text-2xs leading-snug text-muted-foreground">
                            {item.body}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5 pe-1 pt-1 opacity-0 transition-opacity group-hover/prompt:opacity-100 focus-within:opacity-100">
                          <Button
                            type="button"
                            size="icon-micro"
                            variant="ghost-muted"
                            aria-label={gt`Edit prompt`}
                            onClick={() =>
                              setEditing({
                                id: item.id,
                                title: item.title,
                                body: item.body,
                                projectScoped: item.projectId !== null,
                              })
                            }
                          >
                            <PencilIcon className="size-3" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-micro"
                            variant="ghost-muted"
                            aria-label={gt`Delete prompt`}
                            onClick={() => deleteNexusPrompt(item.id)}
                          >
                            <Trash2Icon className="size-3" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p className="border-t border-border/50 pt-2 text-3xs text-muted-foreground">
                <T>Type / in the composer or open Command Palette to insert saved prompts.</T>
              </p>
            </>
          )}
        </div>
      </PopoverPopup>
    </Popover>
  );
});
