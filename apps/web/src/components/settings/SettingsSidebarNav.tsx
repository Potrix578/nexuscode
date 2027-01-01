import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  CircleAlertIcon,
  ArchiveIcon,
  FlaskConicalIcon,
  BotIcon,
  PlugIcon,
  createLucideIcon,
  CalendarClockIcon,
  FileDiffIcon,
  FolderTreeIcon,
  GitBranchIcon,
  GlobeIcon,
  InfoIcon,
  MessageSquareTextIcon,
  MessagesSquareIcon,
  PanelsTopLeftIcon,
  KeyboardIcon,
  KeyRoundIcon,
  MicIcon,
  PaletteIcon,
  SearchIcon,
  ServerIcon,
  Settings2Icon,
  ShieldCheckIcon,
  SmartphoneIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { isHiddenSettingsPhrase } from "@nexuscode/client-runtime/hidden-settings";
import { resolveEventKeys } from "@nexuscode/shared/keybindings";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useAtomValue } from "@effect/atom-react";
import { T, useGT, useMessages } from "gt-react";

import { mcpFailuresByEnvironmentAtom } from "../../state/presentation";
import { updateClientSettings } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Kbd } from "../ui/kbd";
import { PickerRowContent } from "../ui/picker-row-content";
import { SidebarInput } from "../ui/sidebar";
import { scrollToSettingsTarget } from "./settingsLayout";
import { useSettingsSectionPrefetch } from "./useSettingsSectionPrefetch";
import {
  searchSettings,
  revealSettingsSearchTarget,
  settingsNavGroups,
  SETTINGS_NAV_LABELS,
  SETTINGS_SECTION_LABELS,
  type SettingsPath,
  type SettingsSearchItem,
} from "./settingsSearch";
import {
  useAvailableSettingsSearchItems,
  useHasSecretProvidersEnvironment,
} from "./useAvailableSettingsSearchItems";
import { handleSettingsSectionKeyDown } from "./settingsSectionNavigation";
import { workspaceAreaProps } from "../../lib/workspaceFocus";

const SnapShotIcon = createLucideIcon("snap-shot", [
  [
    "path",
    {
      d: "M8 3H6a3 3 0 0 0-3 3v2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2",
      key: "capture-frame",
    },
  ],
  ["rect", { width: "10", height: "8", x: "7", y: "8", rx: "2", key: "window" }],
  ["circle", { cx: "12", cy: "12", r: "1.5", key: "lens" }],
]);

const NexusConnectSidebarSignIn = lazy(() =>
  import("../clerk/NexusConnectSidebarSignIn").then((module) => ({
    default: module.NexusConnectSidebarSignIn,
  })),
);
const T3ConnectSidebarAvatar = lazy(() =>
  import("../clerk/NexusConnectSidebarSignIn").then((module) => ({
    default: module.T3ConnectSidebarAvatar,
  })),
);

const SETTINGS_SECTION_ICONS: Readonly<
  Record<SettingsPath, ComponentType<{ className?: string }>>
> = {
  "/settings/general": Settings2Icon,
  "/settings/diagnostics": WrenchIcon,
  "/settings/voice": MicIcon,
  "/settings/appearance": PaletteIcon,
  "/settings/chat": MessageSquareTextIcon,
  "/settings/diffs": FileDiffIcon,
  "/settings/projects": PanelsTopLeftIcon,
  "/settings/keybindings": KeyboardIcon,
  "/settings/snap-shot": SnapShotIcon,
  "/settings/providers": BotIcon,
  "/settings/tools": PlugIcon,
  "/settings/threads": MessagesSquareIcon,
  "/settings/browser": GlobeIcon,
  "/settings/devices": SmartphoneIcon,
  "/settings/scheduled-tasks": CalendarClockIcon,
  "/settings/source-control": GitBranchIcon,
  "/settings/worktrees": FolderTreeIcon,
  "/settings/connections": ServerIcon,
  "/settings/access": ShieldCheckIcon,
  "/settings/secrets": KeyRoundIcon,
  "/settings/maintenance": WrenchIcon,
  "/settings/labs": FlaskConicalIcon,
  "/settings/about": InfoIcon,
  "/settings/archived": ArchiveIcon,
};

// Detail pages without a nav entry highlight the page that links to them.
const SETTINGS_DETAIL_PAGE_PARENTS: Readonly<Record<string, SettingsPath>> = {
  "/settings/diagnostics": "/settings/maintenance",
  "/settings/open-source-licenses": "/settings/about",
};

function scrollResultIntoView(row: HTMLElement | null) {
  row?.scrollIntoView({ block: "nearest" });
}

function SettingsSectionIcon({ to }: { to: SettingsPath }) {
  const Icon = SETTINGS_SECTION_ICONS[to];
  return <Icon className="size-4 shrink-0 text-(--sidebar-icon-color)" />;
}

export function SettingsSidebarNav({
  pathname,
  headerLeading,
  headerActions,
}: {
  pathname: string;
  headerLeading?: ReactNode;
  headerActions?: ReactNode;
}) {
  const gt = useGT();
  const m = useMessages();
  const navArea = workspaceAreaProps("settings-nav", 0, gt`Settings sections`);
  const navigate = useNavigate();
  const preloadSection = useSettingsSectionPrefetch();
  const currentHash = useLocation({ select: (location) => location.hash });
  const activePath = SETTINGS_DETAIL_PAGE_PARENTS[pathname] ?? pathname;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [scrollActiveResult, setScrollActiveResult] = useState(true);
  const mcpIssues = useAtomValue(mcpFailuresByEnvironmentAtom);
  const searchableItems = useAvailableSettingsSearchItems();
  const navGroups = settingsNavGroups(useHasSecretProvidersEnvironment());
  const results = searchSettings(query, searchableItems, m);
  const isSearching = query.trim().length > 0;
  const hasResults = results.length > 0;
  const maxResultIndex = Math.max(results.length - 1, 0);
  // Persist the clamp so a shrink-then-recover of results keeps the clamped highlight.
  if (activeResultIndex > maxResultIndex) {
    setScrollActiveResult(true);
    setActiveResultIndex(maxResultIndex);
  }

  const activeGroup =
    navGroups.find((group) =>
      group.paths.some((to) => activePath === to || activePath.startsWith(`${to}/`)),
    ) ?? navGroups[0];

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- window keydown listener for the find and slash search shortcuts
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const eventKeys = resolveEventKeys(event);
      const isFindShortcut =
        eventKeys.has("f") && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey;
      // Shift is allowed only when the layout types "/" with it (German Shift+7); Shift on
      // the physical Slash key types "?" or "," instead.
      const isSlashShortcut =
        eventKeys.has("/") &&
        (event.key === "/" || !event.shiftKey) &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey;
      if (!isFindShortcut && !isSlashShortcut) return;

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        ((isSlashShortcut &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)) ||
          target.closest(
            '[role="dialog"]:not([data-app-modal]), [aria-modal="true"]:not([data-app-modal]), [data-slot$="popup"]:not([data-app-modal]), [data-context-menu="true"], [data-keybinding-capture]',
          ) !== null)
      ) {
        return;
      }

      event.preventDefault();
      setSearchFocused(true);
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSectionClick = (to: SettingsPath) => {
    setSearchFocused(false);
    void navigate({
      to,
      hash: "",
      replace: true,
      hashScrollIntoView: false,
    });
  };

  const clearSearch = () => {
    setQuery("");
    setScrollActiveResult(true);
    setActiveResultIndex(0);
  };

  const openSettingsTarget = (to: SettingsPath, targetId: string) => {
    setSearchFocused(false);
    clearSearch();
    if (pathname === to && currentHash.replace(/^#/, "") === targetId) {
      scrollToSettingsTarget(targetId);
      return;
    }
    void navigate({
      to,
      hash: targetId,
      replace: true,
      hashScrollIntoView: false,
      state: { settingsTargetHighlight: true },
    });
  };

  const handleSearchResultClick = (item: SettingsSearchItem) => {
    const targetId = item.targetId ?? item.id;
    revealSettingsSearchTarget(targetId);
    openSettingsTarget(item.to, targetId);
  };

  const handleQueryChange = (value: string) => {
    if (isHiddenSettingsPhrase(value)) {
      void updateClientSettings({ hiddenSettingsUnlocked: true });
      clearSearch();
      openSettingsTarget("/settings/labs", "hidden-settings");
      return;
    }
    setQuery(value);
    setSearchFocused(true);
    setScrollActiveResult(true);
    setActiveResultIndex(0);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape" && (query || event.repeat)) {
      event.preventDefault();
      event.stopPropagation();
      clearSearch();
      return;
    }
    if (results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = (activeResultIndex + 1) % results.length;
      setScrollActiveResult(true);
      setActiveResultIndex(next);
      const result = results[next];
      if (result) preloadSection(result.to);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = (activeResultIndex - 1 + results.length) % results.length;
      setScrollActiveResult(true);
      setActiveResultIndex(next);
      const result = results[next];
      if (result) preloadSection(result.to);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const result = results[activeResultIndex];
      if (result) handleSearchResultClick(result);
    }
  };

  const handleNavKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (isSearching && event.target instanceof Node && event.currentTarget.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
      clearSearch();
      searchInputRef.current?.focus();
    }
  };

  const showSearchDropdown = isSearching && searchFocused;

  return (
    <nav
      {...navArea}
      role="navigation"
      onKeyDown={handleNavKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setSearchFocused(false);
        }
      }}
      className="relative z-20 flex shrink-0 flex-col bg-sidebar text-sidebar-foreground"
    >
      {/* Tier 1: Clean Pure Graphite topbar with title, category switcher, search, and actions */}
      <div
        data-settings-topbar
        className="flex h-12 shrink-0 items-center gap-3 border-b border-border/70 px-4"
      >
        {headerLeading ? <div className="shrink-0">{headerLeading}</div> : null}

        <div
          role="tablist"
          aria-label={gt`Settings categories`}
          data-settings-categories
          className="hidden min-w-0 items-center gap-0.5 overflow-x-auto rounded-lg border border-foreground/[0.06] bg-foreground/[0.025] p-0.5 md:flex"
        >
          {navGroups.map((group) => {
            const isGroupActive = group === activeGroup;
            const firstPath = group.paths[0];
            if (!firstPath) return null;
            return (
              <button
                key={String(group.heading)}
                type="button"
                role="tab"
                aria-selected={isGroupActive}
                onPointerEnter={() => preloadSection(firstPath)}
                onClick={() => {
                  if (!isGroupActive) handleSectionClick(firstPath);
                }}
                className={cn(
                  "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-md px-2.5 text-xs transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  isGroupActive
                    ? "bg-foreground/[0.09] font-medium text-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                )}
              >
                {m(group.heading)}
              </button>
            );
          })}
        </div>

        <div className="relative ms-auto flex min-w-0 shrink-0 items-center gap-2">
          {mcpIssues.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                const firstIssue = mcpIssues[0];
                if (!firstIssue) return;
                void navigate({
                  to: "/settings/tools",
                  search: { machine: firstIssue.environmentId },
                  replace: true,
                });
              }}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-warning/30 bg-warning/10 px-2 text-xs font-medium text-warning transition-colors hover:bg-warning/15"
            >
              <CircleAlertIcon className="size-3.5 shrink-0" />
              <span className="max-sm:hidden">MCP</span>
            </button>
          ) : null}

          <div className="relative w-40 sm:w-48 lg:w-56">
            <div className="flex h-7 items-center gap-1.5 rounded-lg border border-foreground/[0.07] bg-foreground/[0.03] px-2.5 text-xs text-muted-foreground transition-colors duration-150 hover:border-foreground/[0.12] hover:text-foreground focus-within:border-foreground/25 focus-within:bg-foreground/[0.045] focus-within:text-foreground">
              <SearchIcon className="size-3.5 shrink-0 opacity-75" />
              <SidebarInput
                ref={searchInputRef}
                nativeInput
                type="text"
                value={query}
                onChange={(event) => handleQueryChange(event.currentTarget.value)}
                onKeyDown={handleSearchKeyDown}
                onFocus={() => setSearchFocused(true)}
                placeholder={gt`Search`}
                aria-label={gt`Search settings`}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showSearchDropdown && hasResults}
                aria-controls={
                  showSearchDropdown && hasResults ? "settings-search-results" : undefined
                }
                aria-activedescendant={
                  showSearchDropdown && results[activeResultIndex]
                    ? `settings-search-result-${results[activeResultIndex].id}`
                    : undefined
                }
                className="min-w-0 flex-1"
              />
              {isSearching ? (
                <Button
                  type="button"
                  size="icon-micro"
                  variant="ghost-muted"
                  className="shrink-0"
                  aria-label={gt`Clear settings search`}
                  onClick={() => {
                    clearSearch();
                    searchInputRef.current?.focus();
                  }}
                >
                  <XIcon className="size-3" />
                </Button>
              ) : (
                <Kbd>/</Kbd>
              )}
            </div>

            {showSearchDropdown ? (
              <div
                className="absolute end-0 top-full z-40 mt-1.5 max-h-80 w-76 overflow-y-auto rounded-lg border border-border bg-popover p-1.5 shadow-2xl"
                onMouseDown={(event) => event.preventDefault()}
              >
                {results.length === 0 ? (
                  <p role="status" className="px-2 py-5 text-center text-xs text-muted-foreground">
                    <T>No settings found</T>
                  </p>
                ) : (
                  <ul
                    id="settings-search-results"
                    role="listbox"
                    aria-label={gt`Settings search results`}
                    className="flex flex-col gap-0.5"
                  >
                    {results.map((item, index) => (
                      <li
                        key={item.id}
                        role="presentation"
                        ref={
                          scrollActiveResult && index === activeResultIndex
                            ? scrollResultIntoView
                            : undefined
                        }
                      >
                        <button
                          id={`settings-search-result-${item.id}`}
                          type="button"
                          role="option"
                          aria-selected={index === activeResultIndex}
                          tabIndex={-1}
                          onMouseMove={() => {
                            setScrollActiveResult(false);
                            setActiveResultIndex(index);
                          }}
                          onPointerEnter={() => preloadSection(item.to)}
                          onClick={() => handleSearchResultClick(item)}
                          className={cn(
                            "flex w-full cursor-pointer items-center rounded-md px-2 py-1.5 text-left transition-colors",
                            index === activeResultIndex
                              ? "bg-accent text-foreground"
                              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                          )}
                        >
                          <PickerRowContent
                            icon={<SettingsSectionIcon to={item.to} />}
                            title={
                              <span className="truncate text-xs font-medium text-foreground">
                                {m(item.title)}
                              </span>
                            }
                            description={
                              <span className="truncate text-2xs text-muted-foreground">
                                {m(SETTINGS_SECTION_LABELS[item.to])}
                              </span>
                            }
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          <div className="hidden items-center lg:flex">
            <Suspense fallback={null}>
              <NexusConnectSidebarSignIn />
            </Suspense>
            <Suspense fallback={null}>
              <T3ConnectSidebarAvatar />
            </Suspense>
          </div>

          {headerActions}
        </div>
      </div>

      {/* Mobile category row */}
      <div
        data-settings-mobile-categories
        className="flex items-center gap-1 overflow-x-auto border-b border-border/60 bg-sidebar px-3 py-1.5 md:hidden"
      >
        {navGroups.map((group) => {
          const isGroupActive = group === activeGroup;
          const firstPath = group.paths[0];
          if (!firstPath) return null;
          return (
            <button
              key={String(group.heading)}
              type="button"
              onClick={() => {
                if (!isGroupActive) handleSectionClick(firstPath);
              }}
              className={cn(
                "shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                isGroupActive
                  ? "bg-foreground/[0.09] text-foreground ring-1 ring-foreground/[0.1]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m(group.heading)}
            </button>
          );
        })}
      </div>

      {/* Tier 2: Quiet Pure Graphite sub-section strip for the active category */}
      {activeGroup ? (
        <div
          data-settings-subnav
          onKeyDown={handleSettingsSectionKeyDown}
          className="flex items-center gap-1 overflow-x-auto border-b border-border/60 bg-background/95 px-4 py-2"
        >
          {activeGroup.paths.map((to) => {
            const Icon = SETTINGS_SECTION_ICONS[to];
            const isActive = activePath === to || activePath.startsWith(`${to}/`);
            return (
              <button
                key={to}
                type="button"
                data-settings-section={to}
                aria-current={isActive ? "page" : undefined}
                onPointerEnter={() => preloadSection(to)}
                onFocus={() => preloadSection(to)}
                onClick={() => handleSectionClick(to)}
                className={cn(
                  "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-3.5 [&_svg]:shrink-0",
                  isActive
                    ? "border-foreground/[0.12] bg-foreground/[0.08] font-medium text-foreground [&_svg]:text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground [&_svg]:opacity-75",
                )}
              >
                <Icon />
                <span className="whitespace-nowrap">{m(SETTINGS_NAV_LABELS[to])}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </nav>
  );
}
