import type { GitStatusEntry } from "@pierre/trees";
import { FileTree, useFileTree, useFileTreeSearch } from "@pierre/trees/react";
import { resolveEventKeys } from "@nexuscode/shared/keybindingMatching";
import { T, useGT } from "gt-react";
import { ChevronsDownUpIcon, ChevronsUpDownIcon, SearchIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { useStableCallback } from "~/hooks/useStableCallback";
import { useTheme } from "~/hooks/useTheme";
import { cn, isMacPlatform } from "~/lib/utils";
import {
  PIERRE_TREE_UNSAFE_CSS,
  pierreTreeStyle,
  titleClippedPierreTreeRow,
} from "~/pierre-tree-theme";

import {
  areAllDirectoriesExpanded,
  setAllDirectoriesExpanded,
  subscribeOncePerTask,
} from "../files/fileTreeExpansion";
import { Button } from "../ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../ui/input-group";
import {
  buildDiffFileTreeUpdates,
  compareDiffFileTreeEntries,
  diffFileTreeModel,
  diffFileTreePositions,
  type DiffFileTreeEntry,
} from "./diffFileTree.logic";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

export type { DiffFileTreeEntry } from "./diffFileTree.logic";

// Session-only: a remounted tree with the same expansionKey collapses the folders it left collapsed,
// including folders from later diff pages once they load again.
const collapsedDirectoriesByExpansionKey = new Map<string, ReadonlyArray<string>>();
const handledRevealsByExpansionKey = new Map<
  string,
  { path: string; revealRequestId: number | string }
>();
const MAX_HANDLED_REVEALS = 128;

function rememberHandledReveal(
  expansionKey: string,
  reveal: { path: string; revealRequestId: number | string },
) {
  handledRevealsByExpansionKey.delete(expansionKey);
  handledRevealsByExpansionKey.set(expansionKey, reveal);
  const [oldest] = handledRevealsByExpansionKey.keys();
  if (handledRevealsByExpansionKey.size > MAX_HANDLED_REVEALS && oldest !== undefined) {
    handledRevealsByExpansionKey.delete(oldest);
  }
}

interface DiffFileTreeProps {
  readonly entries: ReadonlyArray<DiffFileTreeEntry>;
  readonly expansionKey?: string | undefined;
  readonly onSelectFile: (path: string) => void;
  readonly selectedPath?: string | null;
  readonly revealRequestId?: number | string;
  readonly ariaLabel: string;
  readonly headerAccessory?: ReactNode;
  readonly footer?: ReactNode;
  readonly className?: string;
}

export function DiffFileTree({
  entries,
  expansionKey,
  onSelectFile,
  selectedPath = null,
  revealRequestId = 0,
  ariaLabel,
  headerAccessory,
  footer,
  className,
}: DiffFileTreeProps) {
  const gt = useGT();
  const { resolvedTheme } = useTheme();
  const paths = entries.map((entry) => entry.path);
  const presented = diffFileTreeModel(paths);
  const modelPaths = presented.paths;
  const icons = presented.icons;
  const directoryPaths = presented.directoryPaths;
  const positions = diffFileTreePositions(modelPaths);
  const [ordering] = useState(() => {
    let currentPositions: ReadonlyMap<string, number> = new Map();
    return {
      sort: compareDiffFileTreeEntries(() => currentPositions),
      update: (nextPositions: ReadonlyMap<string, number>) => {
        currentPositions = nextPositions;
      },
    };
  });
  const gitStatus: ReadonlyArray<GitStatusEntry> = entries.map((entry) => ({
    path: presented.modelPath(entry.path),
    status: entry.status,
  }));
  const syncingSelectionRef = useRef(false);
  const rebuildingTreeRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const handledRevealRef = useRef<{
    path: string;
    revealRequestId: number | string;
  } | null>(null);
  const mountedPresentationRef = useRef<ReturnType<typeof diffFileTreeModel> | null>(null);

  // The tree model keeps the first selection handler it was given.
  const handleSelectionChange = useStableCallback((selectedPaths: ReadonlyArray<string>) => {
    if (syncingSelectionRef.current) return;
    const modelPath = selectedPaths.at(-1);
    if (modelPath && modelPaths.includes(modelPath)) {
      onSelectFile(presented.selectionPath(modelPath));
    }
  });

  const { model } = useFileTree({
    density: "compact",
    flattenEmptyDirectories: true,
    initialExpansion: "open",
    icons,
    onSelectionChange: handleSelectionChange,
    onSearchChange: (value) => {
      if (value === null && !rebuildingTreeRef.current) setQuery("");
    },
    paths: [],
    search: false,
    sort: ordering.sort,
    unsafeCSS: PIERRE_TREE_UNSAFE_CSS,
  });
  const search = useFileTreeSearch(model);
  const hasNoSearchMatches = search.value.trim().length > 0 && search.matchingPaths.length === 0;
  const handleSearchValueChange = (value: string) => {
    if (value.trim().length === 0) search.close();
    else search.setValue(value);
    setQuery(value);
  };
  const syncedSelectionModelRef = useRef<typeof model | null>(null);
  // The folders shown under expansionKey that already have their saved state applied.
  const appliedDirectories = useRef<{ key: string; paths: ReadonlySet<string> } | null>(null);
  const rememberCollapsedDirectories = useStableCallback(() => {
    const applied = appliedDirectories.current;
    if (expansionKey === undefined || applied?.key !== expansionKey) return;
    // Folders not loaded right now keep their saved state.
    const collapsed = new Set(collapsedDirectoriesByExpansionKey.get(expansionKey));
    for (const path of applied.paths) {
      const directory = model.getItem(path);
      if (directory === null || !("isExpanded" in directory)) continue;
      if (directory.isExpanded()) collapsed.delete(path);
      else collapsed.add(path);
    }
    collapsedDirectoriesByExpansionKey.set(expansionKey, [...collapsed]);
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- records folder collapses from the imperative Pierre file tree model
  useEffect(
    () => subscribeOncePerTask(model, rememberCollapsedDirectories),
    [model, rememberCollapsedDirectories],
  );
  const allDirectoriesExpanded = useSyncExternalStore(
    (listener) => subscribeOncePerTask(model, listener),
    () => areAllDirectoriesExpanded(model, directoryPaths),
  );

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- pushes the icon set into the imperative Pierre file tree model
  useEffect(() => {
    model.setIcons(icons);
  }, [icons, model]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- applies path updates, ordering and git status to the imperative Pierre file tree model
  useEffect(() => {
    ordering.update(positions);
    const mounted = mountedPresentationRef.current;
    if (mounted?.paths === modelPaths) return;
    mountedPresentationRef.current = presented;
    if (mounted === null) {
      model.resetPaths(modelPaths);
    } else if (mounted.paths.every((path, index) => modelPaths[index] === path)) {
      const updates = buildDiffFileTreeUpdates(mounted.paths, modelPaths);
      if (updates.length > 0) model.batch(updates);
    } else {
      // A reset can turn a file path into a directory. Carry selection and focus
      // through real paths so paging keeps the same file without revealing it again.
      const focusedPath = model.getFocusedPath();
      const nextFocusedPath =
        focusedPath === null ? null : presented.modelPath(mounted.selectionPath(focusedPath));
      const selectedPaths = model
        .getSelectedPaths()
        .map((path) => presented.modelPath(mounted.selectionPath(path)))
        .filter((path) => path.endsWith("/") || modelPaths.includes(path));
      const collapsedDirectories = directoryPaths.filter((path) => {
        const directory = model.getItem(path);
        return directory !== null && "isExpanded" in directory && !directory.isExpanded();
      });
      syncingSelectionRef.current = true;
      const activeSearch = model.isSearchOpen() ? model.getSearchValue() : null;
      rebuildingTreeRef.current = true;
      if (activeSearch !== null) model.closeSearch();
      model.resetPaths(modelPaths);
      if (activeSearch !== null) model.setSearch(activeSearch);
      rebuildingTreeRef.current = false;
      for (const path of model.getSelectedPaths()) model.getItem(path)?.deselect();
      for (const path of selectedPaths) model.getItem(path)?.select();
      queueMicrotask(() => {
        syncingSelectionRef.current = false;
      });
      for (const path of collapsedDirectories) {
        const directory = model.getItem(path);
        if (directory !== null && "collapse" in directory) directory.collapse();
      }
      if (
        nextFocusedPath !== null &&
        (modelPaths.includes(nextFocusedPath) || directoryPaths.includes(nextFocusedPath))
      ) {
        model.focusPath(nextFocusedPath);
      }
    }
    if (expansionKey !== undefined) {
      const applied = appliedDirectories.current;
      const shown = applied?.key === expansionKey ? applied.paths : new Set<string>();
      const collapsed = new Set(collapsedDirectoriesByExpansionKey.get(expansionKey));
      for (const path of directoryPaths) {
        if (shown.has(path) || collapsed.has(path)) continue;
        const directory = model.getItem(path);
        if (directory !== null && "expand" in directory) directory.expand();
      }
      // Expanding a folder also expands its parents, so collapse afterwards.
      for (const path of directoryPaths) {
        if (!collapsed.has(path)) continue;
        const directory = model.getItem(path);
        if (directory !== null && "collapse" in directory) directory.collapse();
      }
      appliedDirectories.current = { key: expansionKey, paths: new Set(directoryPaths) };
    }
    model.setGitStatus(gitStatus);
  }, [directoryPaths, expansionKey, gitStatus, model, modelPaths, ordering, positions, presented]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- expands ancestors, selects and scrolls to the requested file in the Pierre tree model
  useEffect(() => {
    if (selectedPath === null) {
      syncedSelectionModelRef.current = null;
      if (expansionKey === undefined) handledRevealRef.current = null;
      else handledRevealsByExpansionKey.delete(expansionKey);
      return;
    }
    const modelPath = presented.modelPath(selectedPath);
    const item = model.getItem(modelPath);
    if (item === null || item.isDirectory()) {
      syncedSelectionModelRef.current = null;
      if (expansionKey === undefined) handledRevealRef.current = null;
      else handledRevealsByExpansionKey.delete(expansionKey);
      return;
    }
    const handled =
      expansionKey === undefined
        ? handledRevealRef.current
        : handledRevealsByExpansionKey.get(expansionKey);
    if (handled?.path === selectedPath && handled.revealRequestId === revealRequestId) {
      if (syncedSelectionModelRef.current !== model) {
        syncedSelectionModelRef.current = model;
        if (model.getSelectedPaths().length === 0) {
          syncingSelectionRef.current = true;
          item.select();
          // Does nothing while a folder above the file is collapsed.
          model.scrollToPath(modelPath, { offset: "nearest" });
          queueMicrotask(() => {
            syncingSelectionRef.current = false;
          });
        }
      }
      return;
    }
    const nextHandled = { path: selectedPath, revealRequestId };
    if (expansionKey === undefined) handledRevealRef.current = nextHandled;
    else rememberHandledReveal(expansionKey, nextHandled);
    syncedSelectionModelRef.current = model;
    syncingSelectionRef.current = true;
    for (const path of model.getSelectedPaths()) {
      if (path !== modelPath) model.getItem(path)?.deselect();
    }
    let ancestor = "";
    for (const segment of modelPath.split("/").slice(0, -1)) {
      ancestor += `${segment}/`;
      const directory = model.getItem(ancestor);
      if (directory !== null && "expand" in directory) directory.expand();
    }
    item.select();
    model.scrollToPath(modelPath, { offset: "nearest" });
    queueMicrotask(() => {
      syncingSelectionRef.current = false;
    });
  }, [expansionKey, model, presented, revealRequestId, selectedPath]);

  return (
    <div
      className={cn("flex min-h-0 flex-1 flex-col bg-background", className)}
      onKeyDown={(event) => {
        const isModPressed = isMacPlatform(navigator.platform) ? event.metaKey : event.ctrlKey;
        if (!isModPressed || event.altKey || event.shiftKey || !resolveEventKeys(event).has("f")) {
          return;
        }
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }}
    >
      <div
        className="flex h-10 min-h-10 shrink-0 items-center gap-1 border-b border-border/60 bg-background px-2 text-xs text-muted-foreground in-data-[preview-panel-mode=inline]:mb-1 in-data-[preview-panel-mode=inline]:h-7 in-data-[preview-panel-mode=inline]:min-h-7 in-data-[preview-panel-mode=inline]:border-b-transparent"
        data-surface-subheader
      >
        <span className="px-1 font-medium text-foreground">
          <T>Files</T>
        </span>
        <span className="ml-auto tabular-nums">{entries.length}</span>
        {headerAccessory}
        {directoryPaths.length > 0 ? (
          <SharedTooltipTrigger
            render={
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={
                  allDirectoriesExpanded ? gt`Collapse all folders` : gt`Expand all folders`
                }
                onClick={() =>
                  setAllDirectoriesExpanded(model, directoryPaths, !allDirectoriesExpanded)
                }
              />
            }
            label={allDirectoriesExpanded ? gt`Collapse all folders` : gt`Expand all folders`}
          >
            {allDirectoriesExpanded ? (
              <ChevronsDownUpIcon className="size-3.5" />
            ) : (
              <ChevronsUpDownIcon className="size-3.5" />
            )}
          </SharedTooltipTrigger>
        ) : null}
      </div>
      {entries.length > 0 ? (
        <div className="shrink-0 border-b border-border/50 px-2 py-1.5">
          <div className="rounded-md bg-foreground/[0.03]">
            <InputGroup variant="ghost" className="h-7 min-w-0">
              <InputGroupAddon align="inline-start">
                <SearchIcon className="size-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                ref={searchInputRef}
                dir="ltr"
                type="text"
                role="searchbox"
                name="diff-files-search"
                size="sm"
                value={query}
                aria-label={gt`Filter changed files`}
                placeholder={gt`Filter files`}
                spellCheck={false}
                onChange={(event) => handleSearchValueChange(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key !== "Escape" ||
                    event.nativeEvent.isComposing ||
                    event.keyCode === 229
                  ) {
                    return;
                  }
                  if (!query) return;
                  event.preventDefault();
                  event.stopPropagation();
                  handleSearchValueChange("");
                }}
              />
              {query ? (
                <InputGroupAddon align="inline-end">
                  <Button
                    type="button"
                    size="icon-micro"
                    variant="ghost-muted"
                    aria-label={gt`Clear file filter`}
                    onClick={() => {
                      handleSearchValueChange("");
                      searchInputRef.current?.focus();
                    }}
                  >
                    <XIcon className="size-3" />
                  </Button>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </div>
        </div>
      ) : null}
      {hasNoSearchMatches ? (
        <div role="status" className="px-3 py-4 text-xs text-muted-foreground">
          <T>No matching files.</T>
        </div>
      ) : (
        <FileTree
          model={model}
          aria-label={ariaLabel}
          onClickCapture={(event) => {
            if (
              event.defaultPrevented ||
              event.button !== 0 ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              event.altKey
            ) {
              return;
            }
            // Pierre emits no change for its sole selected row; read before the click to avoid double reveals.
            const selected = model.getSelectedPaths();
            const path = selected.length === 1 ? selected[0] : undefined;
            if (!path || !modelPaths.includes(path)) return;
            const clickedSelectedRow = event.nativeEvent
              .composedPath()
              .some(
                (node) =>
                  node instanceof HTMLElement && node.getAttribute("data-item-path") === path,
              );
            if (clickedSelectedRow) onSelectFile(presented.selectionPath(path));
          }}
          className="min-h-0 flex-1 overflow-hidden"
          style={pierreTreeStyle(resolvedTheme)}
          onPointerOver={titleClippedPierreTreeRow}
        />
      )}
      {footer}
    </div>
  );
}
