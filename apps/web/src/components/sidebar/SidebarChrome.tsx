import { ArrowLeftIcon, ArrowRightIcon, ChartNoAxesColumnIcon, SettingsIcon } from "lucide-react";
import type { ReactNode } from "react";
import { T, useGT } from "gt-react";
import { memo } from "react";
import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";

import { useAtomValue } from "@effect/atom-react";
import { useHiddenNavigationEntries } from "../../hooks/useHiddenNavigationEntries";
import { isHomeDraftOpen } from "../../homeDraft";
import { shortcutLabelForCommand } from "../../keybindings";
import {
  navigateHistory,
  useCanNavigateHistory,
  type HistoryDirection,
} from "../../navigationHistory";
import { hasMcpFailuresAtom } from "../../state/presentation";
import { primaryServerKeybindingsAtom } from "../../state/server";
import { cn } from "../../lib/utils";
import { useIssuesSupported, usePullRequestsSupported } from "../../state/environments";
import { NexusBrand } from "../NexusBrand";
import {
  resolveEnvironmentIdentificationPillLabel,
  useEnvironmentStageLabel,
} from "../SidebarStageBackdrop";
import { Button } from "../ui/button";
import {
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebarMobile,
} from "../ui/sidebar";
import { readPullRequestListPreferences } from "../pullRequest/pullRequestListPreferences";
import { readIssueListPreferences } from "../issue/issueListPreferences";
import { IssueGlyph } from "../issue/issuePresentation";
import { isSidebarUtilityPage, useNavigateToMainApp } from "./mainAppLocation";
import { SidebarThreadUndoNotice } from "./SidebarThreadUndoNotice";
import { SidebarHostPressureWarning } from "./SidebarHostPressureWarning";
import { SidebarProviderUpdatePill } from "./SidebarProviderUpdatePill";
import { SidebarUpdateArchitectureWarning, SidebarUpdatePill } from "./SidebarUpdatePill";
import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { observeResize } from "~/lib/observeResize";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

export const SidebarChromeHeader = memo(function SidebarChromeHeader({
  isElectron,
}: {
  isElectron: boolean;
}) {
  const stageLabel = useEnvironmentStageLabel();
  const gt = useGT();
  const pillLabel = resolveEnvironmentIdentificationPillLabel(stageLabel);

  return (
    <div
      data-sidebar-chrome-header
      className={cn(
        "relative flex h-[var(--workspace-topbar-height)] shrink-0 flex-row items-center gap-2 border-b border-sidebar-border pr-3",
        isElectron && "drag-region",
      )}
    >
      <div className="relative top-[calc(var(--workspace-controls-top)-env(safe-area-inset-top))] z-10 ml-[calc(var(--workspace-controls-left)-env(safe-area-inset-left))] flex shrink-0 items-center md:hidden">
        <SidebarTrigger
          variant="ghost"
          className="relative top-auto translate-y-0"
          aria-label={gt`Toggle main sidebar`}
        />
      </div>
      <div className="relative z-10 flex h-8 min-w-0 flex-1 flex-wrap content-start items-center justify-between gap-x-2 overflow-hidden py-0.5">
        <div className="flex shrink-0 items-center gap-2">
          <SidebarBrand onBackdrop={false} />
          {pillLabel ? (
            <span
              data-environment-identification="pill"
              className="font-mono text-2xs text-muted-foreground"
            >
              {pillLabel}
            </span>
          ) : null}
        </div>
        {isElectron ? (
          <div className="hidden items-center md:flex">
            <HistoryNavigationButton direction="back" onBackdrop={false} />
            <HistoryNavigationButton direction="forward" onBackdrop={false} />
          </div>
        ) : null}
      </div>
    </div>
  );
});

export function SidebarBrandWidthProbe({
  isElectron,
  onWidthChange,
}: {
  isElectron: boolean;
  onWidthChange: (width: number) => void;
}) {
  const observeWidth = (probe: HTMLDivElement) => {
    return observeResize(probe, ([entry]) => {
      if (entry) onWidthChange(entry.borderBoxSize[0]?.inlineSize ?? probe.offsetWidth);
    });
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none invisible fixed top-0 left-0 flex w-max border-r border-transparent pr-3"
      ref={observeWidth}
    >
      <div className="ml-[var(--workspace-titlebar-content-left)] flex gap-1">
        <NexusBrand />
        {isElectron ? <div className="w-[calc(2*var(--workspace-titlebar-control-size))]" /> : null}
      </div>
    </div>
  );
}

function HistoryNavigationButton({
  direction,
  onBackdrop,
}: {
  direction: HistoryDirection;
  onBackdrop: boolean;
}) {
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const enabled = useCanNavigateHistory(direction);
  const gt = useGT();
  const label = direction === "back" ? gt`Go back` : gt`Go forward`;
  const shortcutLabel = shortcutLabelForCommand(
    keybindings,
    direction === "back" ? "navigation.back" : "navigation.forward",
  );
  const Icon = direction === "back" ? ArrowLeftIcon : ArrowRightIcon;
  return (
    <SharedTooltipTrigger
      render={
        <Button
          aria-label={label}
          className={cn(
            "[-webkit-app-region:no-drag]",
            onBackdrop && "relative top-auto translate-y-0",
          )}
          disabled={!enabled}
          onClick={() => navigateHistory(direction)}
          size="icon-sm"
          variant={onBackdrop ? "media-navigation" : "ghost"}
        />
      }
      label={
        <>
          {label}
          {shortcutLabel ? ` (${shortcutLabel})` : ""}
        </>
      }
      side="bottom"
    >
      <Icon className="size-3.5" />
    </SharedTooltipTrigger>
  );
}

function SidebarBrand({ onBackdrop }: { onBackdrop: boolean }) {
  const router = useRouter();
  return (
    <Link
      aria-label="NexusCode"
      className={cn(
        "relative z-10 ml-[var(--workspace-titlebar-content-left)] hidden h-7 w-fit min-w-0 shrink-0 items-center overflow-hidden rounded-md outline-hidden ring-ring focus-visible:ring-2 focus-visible:ring-inset md:flex",
        onBackdrop ? "text-white" : "text-foreground",
      )}
      onClick={(event) => {
        // Modified clicks open another tab or window.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        // Home would replace itself with this same draft, leaving a duplicate Back stop.
        if (isHomeDraftOpen(router)) event.preventDefault();
      }}
      to="/"
    >
      <NexusBrand />
    </Link>
  );
}

/** Quiet icon row under the thread list, so threads come first. Phones use the footer menu. */
export const SidebarPrimaryNav = memo(function SidebarPrimaryNav({
  localConnected,
}: {
  readonly localConnected?: boolean | undefined;
}) {
  const gt = useGT();
  const navigate = useNavigate();
  const navigateToMainApp = useNavigateToMainApp();
  const pathname = useLocation({ select: (location) => location.pathname });
  const hasMcpFailures = useAtomValue(hasMcpFailuresAtom);
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const [hiddenEntries] = useHiddenNavigationEntries();

  const isUtility = isSidebarUtilityPage(pathname);
  const isPullRequests = pathname.startsWith("/pull-requests");
  const isIssues = pathname.startsWith("/issues");
  const isUsage = pathname.startsWith("/usage");
  const isSettings = pathname.startsWith("/settings");

  const navItems: Array<{
    readonly id: string;
    readonly label: string;
    readonly active: boolean;
    readonly icon: ReactNode;
    readonly badge?: boolean;
    readonly onClick: () => void;
  }> = [
    ...(pullRequestsSupported && !hiddenEntries.includes("pullRequests")
      ? [
          {
            id: "pull-requests",
            label: gt`Pull requests`,
            active: isPullRequests,
            icon: <PullRequestGlyph.pullRequest />,
            onClick: () =>
              void navigate({
                to: "/pull-requests",
                search: readPullRequestListPreferences(),
              }),
          },
        ]
      : []),
    ...(issuesSupported && !hiddenEntries.includes("issues")
      ? [
          {
            id: "issues",
            label: gt({ context: "sidebar link to the list of issues" })`Issues`,
            active: isIssues,
            icon: <IssueGlyph.issue />,
            onClick: () => void navigate({ to: "/issues", search: readIssueListPreferences() }),
          },
        ]
      : []),
    ...(!hiddenEntries.includes("usage")
      ? [
          {
            id: "usage",
            label: gt`Usage`,
            active: isUsage,
            icon: <ChartNoAxesColumnIcon />,
            onClick: () => void navigate({ to: "/usage" }),
          },
        ]
      : []),
    {
      id: "settings",
      label: gt`Settings`,
      active: isSettings,
      icon: <SettingsIcon />,
      badge: hasMcpFailures,
      onClick: () => void navigate({ to: "/settings" }),
    },
  ];

  return (
    <nav
      aria-label={gt`Workspace navigation`}
      data-sidebar-primary-nav
      className="hidden shrink-0 flex-col gap-1.5 border-b border-sidebar-border px-2.5 py-2.5 md:flex"
    >
      {isUtility ? (
        <button
          type="button"
          onClick={() => void navigateToMainApp()}
          className="flex h-7 w-full cursor-pointer items-center gap-2 rounded-md border border-border/70 bg-card/70 px-2 text-xs font-medium text-sidebar-foreground transition-colors duration-150 hover:bg-sidebar-row-hover [&_svg]:size-3.5 [&_svg]:shrink-0"
        >
          <ArrowLeftIcon />
          <span className="truncate">{gt`Back to workspace`}</span>
        </button>
      ) : null}
      <div className="grid grid-cols-2 gap-1" data-sidebar-nav-items>
        {navItems.map((item) => (
          <SharedTooltipTrigger
            key={item.id}
            label={item.label}
            side="top"
            render={
              <button
                type="button"
                data-sidebar-destination={item.id}
                aria-label={item.label}
                data-active={item.active ? "true" : undefined}
                aria-current={item.active ? "page" : undefined}
                onClick={item.onClick}
                className={cn(
                  "relative flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-3.5 [&_svg]:shrink-0",
                  item.active
                    ? "border-border bg-sidebar-row-active text-sidebar-foreground"
                    : "border-transparent bg-transparent text-sidebar-muted-foreground hover:border-border/60 hover:bg-sidebar-row-hover hover:text-sidebar-foreground",
                )}
              />
            }
          >
            <span className="flex size-3.5 shrink-0 items-center justify-center opacity-80">
              {item.icon}
            </span>
            <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
            {item.badge ? (
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
            ) : null}
          </SharedTooltipTrigger>
        ))}
        {localConnected === undefined ? null : (
          <span className="flex items-center gap-1.5 ps-1 text-2xs text-sidebar-muted-foreground">
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                localConnected ? "bg-success" : "bg-muted-foreground",
              )}
            />
            {localConnected ? gt`Local` : gt`Offline`}
          </span>
        )}
      </div>
    </nav>
  );
});

function SidebarUtilityItem({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    // Shrinks only when the footer row runs out of room.
    <SidebarMenuItem className="min-w-0 *:max-w-full">
      <SharedTooltipTrigger
        render={
          <SidebarMenuButton aria-label={label} onClick={onClick} size="icon">
            {icon}
          </SidebarMenuButton>
        }
        label={label}
      />
    </SidebarMenuItem>
  );
}

const SidebarUtilityMenu = memo(function SidebarUtilityMenu() {
  const navigate = useNavigate();
  const navigateToMainApp = useNavigateToMainApp();
  const gt = useGT();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const isOnUtilityPage = useLocation({
    select: (location) => isSidebarUtilityPage(location.pathname),
  });
  const hasMcpFailures = useAtomValue(hasMcpFailuresAtom);
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const [hiddenEntries] = useHiddenNavigationEntries();
  const closeMobileSidebar = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  const handlePullRequestsClick = () => {
    closeMobileSidebar();
    void navigate({
      to: "/pull-requests",
      search: readPullRequestListPreferences(),
    });
  };
  const handleIssuesClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/issues", search: readIssueListPreferences() });
  };
  const handleSettingsClick = () => {
    closeMobileSidebar();
    void navigate({ to: "/settings" });
  };

  const handleUsageClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to: "/usage" });
  };

  const handleBackClick = () => {
    closeMobileSidebar();
    void navigateToMainApp();
  };

  return (
    // Keep room for undo and updates at the minimum sidebar width.
    <SidebarMenu className="flex-row items-center @max-[14.5rem]:has-[[data-host-pressure]]:[&_[data-size=icon]]:max-w-6">
      {isOnUtilityPage ? (
        <SidebarMenuItem className="min-w-0 flex-1">
          <SidebarMenuButton onClick={handleBackClick}>
            <ArrowLeftIcon />
            <span>
              <T>Back</T>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ) : (
        <>
          <div className="contents md:hidden">
            <SidebarUtilityItem
              icon={
                <>
                  <SettingsIcon />
                  {hasMcpFailures ? (
                    <span
                      aria-hidden
                      className="absolute right-1 top-1 size-2 rounded-full bg-warning ring-2 ring-sidebar"
                    />
                  ) : null}
                </>
              }
              label={gt`Settings`}
              onClick={handleSettingsClick}
            />
            {pullRequestsSupported && !hiddenEntries.includes("pullRequests") ? (
              <SidebarUtilityItem
                icon={<PullRequestGlyph.pullRequest />}
                label={gt`Pull requests`}
                onClick={handlePullRequestsClick}
              />
            ) : null}
            {issuesSupported && !hiddenEntries.includes("issues") ? (
              <SidebarUtilityItem
                icon={<IssueGlyph.issue />}
                label={gt({ context: "sidebar link to the list of issues" })`Issues`}
                onClick={handleIssuesClick}
              />
            ) : null}
            {!hiddenEntries.includes("usage") ? (
              <SidebarUtilityItem
                icon={<ChartNoAxesColumnIcon />}
                label={gt`Usage`}
                onClick={handleUsageClick}
              />
            ) : null}
          </div>
        </>
      )}
      <SidebarThreadUndoNotice />
      <SidebarHostPressureWarning />
      <SidebarUpdatePill />
    </SidebarMenu>
  );
});

export const SidebarChromeFooter = memo(function SidebarChromeFooter({
  isElectron,
}: {
  isElectron: boolean;
}) {
  return (
    <SidebarFooter className="@container">
      {/* Half the footer's gap: the icon buttons below already have space above their icons. */}
      <div className="-mb-1 flex flex-col gap-2 empty:hidden">
        <SidebarProviderUpdatePill />
        <SidebarUpdateArchitectureWarning />
      </div>
      <div className={cn(isElectron && "drag-region")}>
        <SidebarUtilityMenu />
      </div>
    </SidebarFooter>
  );
});
