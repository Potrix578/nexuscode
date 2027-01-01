import { Link } from "@tanstack/react-router";
import { Plural, T, useGT, Var } from "gt-react";
import { ShieldAlertIcon, ShieldCheckIcon, SquareKanbanIcon } from "lucide-react";

import { useAgentsBoard } from "../agents/useAgentsBoard";
import {
  openGlobalApprovalsInbox,
  splitNeedsYouThreads,
} from "../nexus/GlobalApprovalsInboxDialog";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { useSidebarMobile } from "../ui/sidebar";

/** Opens the agents board, and pairs it with a 1-click Global Approvals Inbox trigger. */
export function SidebarAgentsLink() {
  const gt = useGT();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const { lanes } = useAgentsBoard();
  const { approvalThreads } = splitNeedsYouThreads(lanes.needsYou);
  const approvalCount = approvalThreads.length;
  const needsYou = lanes.needsYou.length;
  const working = lanes.working.length;
  const review = lanes.review.length;
  const inboxLabel =
    approvalCount > 0
      ? gt`Approvals inbox (${{ count: approvalCount }} pending)`
      : gt`Approvals inbox`;

  return (
    <div className="flex items-center gap-1">
      <Link
        to="/agents"
        data-sidebar-agents
        onClick={() => {
          if (isMobile) setOpenMobile(false);
        }}
        className="flex h-8 not-pointer-fine:h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 text-sidebar-muted-foreground text-sm outline-none transition-colors duration-150 hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-[current=page]:bg-sidebar-row-active aria-[current=page]:text-sidebar-foreground"
      >
        <SquareKanbanIcon className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          <T>Agents</T>
        </span>
        {needsYou > 0 ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-2xs text-sidebar-foreground tabular-nums">
            <span aria-hidden className="size-1.5 rounded-full bg-warning" />
            <T>
              <Var>{needsYou}</Var>{" "}
              <Plural n={needsYou} one="needs you">
                need you
              </Plural>
            </T>
          </span>
        ) : working > 0 ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-2xs text-sidebar-foreground tabular-nums">
            <span aria-hidden className="size-1.5 rounded-full bg-success" />
            <T>
              <Var>{working}</Var> working
            </T>
          </span>
        ) : review > 0 ? (
          <span className="shrink-0 font-normal text-2xs text-sidebar-muted-foreground tabular-nums">
            <T>
              <Var>{review}</Var> ready
            </T>
          </span>
        ) : null}
      </Link>
      <SharedTooltipTrigger
        label={inboxLabel}
        render={
          <button
            type="button"
            data-sidebar-approvals-inbox
            aria-label={inboxLabel}
            onClick={() => {
              if (isMobile) setOpenMobile(false);
              openGlobalApprovalsInbox();
            }}
            className={
              approvalCount > 0
                ? "inline-flex h-8 not-pointer-fine:h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-warning/30 bg-warning/10 px-2 font-mono text-2xs font-medium text-warning outline-none transition-colors duration-150 hover:bg-warning/15 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                : "inline-flex size-8 not-pointer-fine:size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sidebar-muted-foreground outline-none transition-colors duration-150 hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            }
          />
        }
      >
        {approvalCount > 0 ? (
          <>
            <ShieldAlertIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{approvalCount}</span>
          </>
        ) : (
          <ShieldCheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
        )}
      </SharedTooltipTrigger>
    </div>
  );
}
