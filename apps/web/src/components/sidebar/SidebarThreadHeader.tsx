import { useGT } from "gt-react";
import { HashIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useStore } from "zustand";

import { cn } from "~/lib/utils";
import type { ThreadTagCount } from "../nexus/nexusStorage";
import { Button } from "../ui/button";
import { SidebarInput, SidebarMenuButton } from "../ui/sidebar";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { textDirection } from "~/textDirection";
import { SidebarAgentsLink } from "./SidebarAgentsLink";
import {
  activeSearchResultIndex,
  searchResultElementId,
  type SearchHighlight,
} from "./SidebarSearchResults";

export type SidebarViewMode = "all" | "active" | "needs-you";

export interface SidebarViewFilterProps {
  readonly mode: SidebarViewMode;
  readonly onChange: (mode: SidebarViewMode) => void;
  readonly allCount: number;
  readonly activeCount: number;
  readonly workingCount: number;
  readonly needsYouCount: number;
}

export interface SidebarTagFilterProps {
  readonly tags: readonly ThreadTagCount[];
  readonly selectedTag: string | null;
  readonly onSelectTag: (tag: string | null) => void;
}

export interface SidebarThreadHeaderProps {
  hasProjects: boolean;
  projectScope: ReactNode;
  viewFilter?: SidebarViewFilterProps | null;
  tagFilter?: SidebarTagFilterProps | null;
  onNewThread: (event: ReactMouseEvent) => void;
  newThreadDisabled: boolean;
  newThreadShortcutLabel: string | null | undefined;
  newThreadInProjectShortcutLabel: string | null | undefined;
  showNewThreadInProjectHint: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSearchFocus: () => void;
  onSearchKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
  isSearching: boolean;
  searchResultKeys: ReadonlyArray<string>;
  searchHighlight: SearchHighlight;
  onClearSearch: () => void;
}

export function SidebarThreadHeader({
  hasProjects,
  projectScope,
  viewFilter,
  tagFilter,
  onNewThread,
  newThreadDisabled,
  newThreadShortcutLabel,
  newThreadInProjectShortcutLabel,
  showNewThreadInProjectHint,
  searchInputRef,
  searchQuery,
  onSearchQueryChange,
  onSearchFocus,
  onSearchKeyDown,
  isSearching,
  searchResultKeys,
  searchHighlight,
  onClearSearch,
}: SidebarThreadHeaderProps) {
  const gt = useGT();
  const newThreadLabel = newThreadShortcutLabel
    ? gt`New thread (${{ shortcut: newThreadShortcutLabel }})`
    : gt`New thread`;

  return (
    <div className="isolate flex flex-col gap-1 pt-1.5 pb-1">
      <SharedTooltipTrigger
        render={
          <button
            type="button"
            data-sidebar-new-thread
            disabled={newThreadDisabled}
            onClick={onNewThread}
            className="flex h-8 not-pointer-fine:h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-(--workbench-hairline) bg-sidebar-row-active px-2.5 text-sm font-medium text-sidebar-foreground transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          />
        }
        label={
          showNewThreadInProjectHint ? (
            <span className="flex flex-col gap-0.5">
              <span>{newThreadLabel}</span>
              <span className="text-muted-foreground">
                {newThreadInProjectShortcutLabel
                  ? gt`New thread in current project: Shift+click (${{ shortcut: newThreadInProjectShortcutLabel }})`
                  : gt`New thread in current project: Shift+click`}
              </span>
            </span>
          ) : (
            newThreadLabel
          )
        }
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          <PlusIcon className="size-3.5 shrink-0" />
          <span className="truncate">{gt`New thread`}</span>
        </span>
        {newThreadShortcutLabel ? (
          <span className="shrink-0 text-2xs text-sidebar-muted-foreground">
            {newThreadShortcutLabel}
          </span>
        ) : null}
      </SharedTooltipTrigger>

      <SidebarAgentsLink />

      <div className="flex items-center gap-1">
        <div
          data-sidebar-thread-search
          className="flex h-8 not-pointer-fine:h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-transparent bg-foreground/[0.03] px-2.5 text-sm text-sidebar-muted-foreground transition-colors duration-150 hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-within:border-(--workbench-hairline) focus-within:bg-sidebar-row-hover focus-within:text-sidebar-foreground"
        >
          <SearchIcon className="size-3.5 shrink-0 text-(--sidebar-icon-color)" />
          <SidebarSearchInput
            inputRef={searchInputRef}
            query={searchQuery}
            onQueryChange={onSearchQueryChange}
            onFocus={onSearchFocus}
            onKeyDown={onSearchKeyDown}
            isSearching={isSearching}
            resultKeys={searchResultKeys}
            highlight={searchHighlight}
          />
          {isSearching ? (
            <Button
              type="button"
              size="icon-micro"
              variant="ghost-muted"
              className="shrink-0"
              aria-label={gt`Clear thread search`}
              onClick={() => {
                onClearSearch();
                searchInputRef.current?.focus();
              }}
            >
              <XIcon className="size-3" />
            </Button>
          ) : null}
        </div>
        {hasProjects ? <div className="flex shrink-0 items-center">{projectScope}</div> : null}
      </div>

      {viewFilter && !isSearching ? (
        <div
          role="group"
          aria-label={gt`Thread view`}
          data-sidebar-view-filter
          className="mt-0.5 grid grid-cols-3 gap-0.5 rounded-lg border border-foreground/[0.06] bg-foreground/[0.025] p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewFilter.mode === "all"}
            data-sidebar-view-mode="all"
            onClick={() => viewFilter.onChange("all")}
            className={cn(
              "flex h-6.5 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              viewFilter.mode === "all"
                ? "bg-sidebar-row-active text-sidebar-foreground"
                : "text-sidebar-muted-foreground hover:text-sidebar-foreground",
            )}
          >
            <span className="truncate">{gt`All`}</span>
            <span className="text-2xs font-normal text-sidebar-muted-foreground tabular-nums">
              {viewFilter.allCount}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={viewFilter.mode === "active"}
            data-sidebar-view-mode="active"
            onClick={() => viewFilter.onChange("active")}
            className={cn(
              "flex h-6.5 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              viewFilter.mode === "active"
                ? "bg-sidebar-row-active text-sidebar-foreground"
                : "text-sidebar-muted-foreground hover:text-sidebar-foreground",
            )}
          >
            {viewFilter.workingCount > 0 ? (
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
            ) : null}
            <span className="truncate">{gt`Active`}</span>
            <span className="text-2xs font-normal text-sidebar-muted-foreground tabular-nums">
              {viewFilter.activeCount}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={viewFilter.mode === "needs-you"}
            data-sidebar-view-mode="needs-you"
            onClick={() => viewFilter.onChange("needs-you")}
            className={cn(
              "flex h-6.5 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              viewFilter.mode === "needs-you"
                ? "bg-sidebar-row-active text-sidebar-foreground"
                : "text-sidebar-muted-foreground hover:text-sidebar-foreground",
            )}
          >
            {viewFilter.needsYouCount > 0 ? (
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
            ) : null}
            <span className="truncate">{gt`Needs you`}</span>
            {viewFilter.needsYouCount > 0 ? (
              <span className="text-2xs font-normal text-sidebar-muted-foreground tabular-nums">
                {viewFilter.needsYouCount}
              </span>
            ) : null}
          </button>
        </div>
      ) : null}

      {tagFilter &&
      !isSearching &&
      (tagFilter.tags.length > 0 || tagFilter.selectedTag !== null) ? (
        <div
          role="group"
          aria-label={gt`Filter by tag`}
          data-sidebar-tag-filter
          className="mt-0.5 flex flex-wrap items-center gap-1 px-0.5"
        >
          {tagFilter.selectedTag !== null ? (
            <button
              type="button"
              onClick={() => tagFilter.onSelectTag(null)}
              className="inline-flex h-5 cursor-pointer items-center gap-1 rounded-md border border-foreground/15 bg-sidebar-row-active px-1.5 text-2xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-row-hover"
            >
              <span>{gt`All tags`}</span>
              <XIcon className="size-2.5 text-sidebar-muted-foreground" aria-hidden="true" />
            </button>
          ) : null}
          {tagFilter.tags.map(({ tag, count }) => {
            const active = tagFilter.selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                data-sidebar-tag-chip={tag}
                onClick={() => tagFilter.onSelectTag(active ? null : tag)}
                className={cn(
                  "inline-flex h-5 cursor-pointer items-center gap-0.5 rounded-md border px-1.5 font-mono text-2xs transition-colors",
                  active
                    ? "border-foreground/20 bg-sidebar-row-active text-sidebar-foreground"
                    : "border-foreground/[0.06] bg-foreground/[0.025] text-sidebar-muted-foreground hover:border-foreground/15 hover:text-sidebar-foreground",
                )}
              >
                <HashIcon className="size-2.5 opacity-60" aria-hidden="true" />
                <span>{tag}</span>
                <span className="ml-0.5 opacity-65 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** The part of the header that follows the highlighted result. */
function SidebarSearchInput({
  inputRef,
  ...props
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  onFocus: () => void;
  onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
  isSearching: boolean;
  resultKeys: ReadonlyArray<string>;
  highlight: SearchHighlight;
}) {
  const gt = useGT();
  const activeIndex = useStore(props.highlight, ({ key }) =>
    activeSearchResultIndex(props.resultKeys, key, !props.isSearching),
  );
  const resultsVisible = props.resultKeys.length > 0;
  return (
    <SidebarInput
      ref={inputRef}
      nativeInput
      type="search"
      dir={textDirection(props.query) ?? "auto"}
      value={props.query}
      onChange={(event) => props.onQueryChange(event.currentTarget.value)}
      onFocus={props.onFocus}
      onKeyDown={props.onKeyDown}
      placeholder={gt({ context: "search field placeholder" })`Search`}
      aria-label={gt`Search threads`}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={resultsVisible}
      aria-controls={resultsVisible ? "sidebar-thread-search-results" : undefined}
      aria-activedescendant={
        resultsVisible && activeIndex >= 0 ? searchResultElementId(activeIndex) : undefined
      }
      className="min-w-0 flex-1"
    />
  );
}

export function SidebarHeaderIconButton({
  label,
  tooltip = label,
  className,
  children,
  ...rest
}: {
  label: string;
  tooltip?: ReactNode;
  className?: string | undefined;
  children?: ReactNode;
} & Omit<
  ComponentProps<typeof SidebarMenuButton>,
  "children" | "className" | "tooltip" | "isActive" | "aria-label"
>) {
  return (
    <SharedTooltipTrigger
      render={
        <SidebarMenuButton
          size="icon"
          type="button"
          aria-label={label}
          {...rest}
          className={cn("relative size-7 shrink-0 not-pointer-fine:overflow-visible", className)}
        />
      }
      label={tooltip}
    >
      {children}
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 -z-10 size-[max(100%,3rem)] -translate-1/2 pointer-fine:hidden"
      />
    </SharedTooltipTrigger>
  );
}
