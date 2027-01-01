import { useGT } from "gt-react";
import { PlusIcon, SearchIcon, XIcon } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useStore } from "zustand";

import { cn } from "~/lib/utils";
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

export interface SidebarThreadHeaderProps {
  hasProjects: boolean;
  projectScope: ReactNode;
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
    <div className="isolate flex flex-col gap-0.5 pt-1.5 pb-1">
      <SharedTooltipTrigger
        render={
          <button
            type="button"
            data-sidebar-new-thread
            disabled={newThreadDisabled}
            onClick={onNewThread}
            className="flex h-8 not-pointer-fine:h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md bg-sidebar-row-active px-2.5 text-sm font-medium text-sidebar-foreground transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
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
          className="flex h-8 not-pointer-fine:h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 text-sm text-sidebar-muted-foreground transition-colors duration-150 hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-within:bg-sidebar-row-hover focus-within:text-sidebar-foreground"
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
