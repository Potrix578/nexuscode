import { useAtomValue } from "@effect/atom-react";
import { scopedThreadKey, scopeThreadRef } from "@nexuscode/client-runtime/environment";
import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { threadWokeAt } from "@nexuscode/client-runtime/state/thread-settled";
import { resolveThreadActivityTimestamp } from "@nexuscode/client-runtime/state/thread-sort";
import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import { Link, useNavigate } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import { useId, type ReactNode } from "react";

import { isElectron } from "~/env";
import { environmentThreadDetails } from "~/state/threads";
import { textDirection } from "~/textDirection";
import { buildThreadRouteParams } from "~/threadRoutes";
import { useUiStateStore } from "~/uiStateStore";
import { ChildThreadApprovals, ThreadApprovalRequest } from "../chat/ChildThreadApprovals";
import { useProjectLookups } from "../CommandPaletteLookups";
import { CompareLink } from "../compare/CompareLink";
import { sidebarProviderEntriesAtom } from "../Sidebar";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";
import {
  RelativeTimeLabel,
  resolveSidebarThreadStatus,
  ThreadStatusMark,
  ThreadTopStatusLabel,
} from "../sidebar/SidebarThreadRow";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../ui/empty";
import { SidebarInset } from "../ui/sidebar";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import { useAgentsBoard } from "./useAgentsBoard";

/** Every thread at work, grouped by what it asks of the user. */
export function AgentsPage() {
  const gt = useGT();
  const { lanes, now } = useAgentsBoard();
  const { projectByKey } = useProjectLookups();
  const providerEntries = useAtomValue(sidebarProviderEntriesAtom);
  const columns = [
    {
      id: "needsYou",
      title: gt({ context: "agents board column: threads waiting on the user" })`Needs you`,
      threads: lanes.needsYou,
    },
    {
      id: "working",
      title: gt({ context: "agents board column: threads that are running" })`Working`,
      threads: lanes.working,
    },
    {
      id: "review",
      title: gt({
        context: "agents board column: finished threads not opened yet",
      })`Ready to review`,
      threads: lanes.review,
    },
  ];
  const isEmpty = columns.every(({ threads }) => threads.length === 0);

  return (
    <SidebarInset className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
      <div data-agents-board className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <WorkspacePageHeader electron={isElectron}>
          <h1 className="truncate font-medium text-sm">
            <T>Agents</T>
          </h1>
        </WorkspacePageHeader>
        {isEmpty ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                <T>All quiet</T>
              </EmptyTitle>
              <EmptyDescription>
                <T>Agents that are working, need you, or have something to review show up here.</T>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="@container min-h-0 flex-1 overflow-y-auto">
            <div className="grid gap-x-4 gap-y-8 p-4 sm:p-6 @3xl:grid-cols-3">
              {columns.map((column) => (
                <AgentsColumn key={column.id} title={column.title} count={column.threads.length}>
                  {column.threads.map((thread) => (
                    <AgentCard
                      key={scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))}
                      thread={thread}
                      projectTitle={
                        projectByKey.get(`${thread.environmentId}:${thread.projectId}`)?.title ??
                        null
                      }
                      agentName={
                        providerEntries
                          .get(thread.environmentId)
                          ?.get(
                            thread.runtime?.providerInstanceId ?? thread.modelSelection.instanceId,
                          )?.displayName ?? null
                      }
                      now={now}
                    />
                  ))}
                </AgentsColumn>
              ))}
            </div>
          </div>
        )}
      </div>
    </SidebarInset>
  );
}

function AgentsColumn(props: {
  readonly title: string;
  readonly count: number;
  readonly children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <h2 id={headingId} className="flex items-baseline gap-2 px-1 pb-3 font-medium text-sm">
        {props.title}
        <span className="text-muted-foreground text-xs tabular-nums">{props.count}</span>
      </h2>
      {props.count === 0 ? (
        <p className="rounded-2xl border border-border/60 border-dashed px-4 py-6 text-center text-muted-foreground text-xs">
          <T>Nothing here</T>
        </p>
      ) : (
        <ul className="space-y-2">{props.children}</ul>
      )}
    </section>
  );
}

function AgentCard(props: {
  readonly thread: EnvironmentThreadShell;
  readonly projectTitle: string | null;
  readonly agentName: string | null;
  readonly now: string;
}) {
  const { thread } = props;
  const gt = useGT();
  const threadRef = scopeThreadRef(thread.environmentId, thread.id);
  const localLastVisitedAt = useUiStateStore(
    (state) => state.threadLastVisitedAtById[scopedThreadKey(threadRef)],
  );
  const { status, topStatus } = resolveSidebarThreadStatus(
    thread,
    resolveThreadLastVisitedAt(thread.lastVisitedAt, localLastVisitedAt),
    threadWokeAt(thread, { now: props.now }),
    gt,
  );
  const subtitle = [props.agentName, thread.branch].filter(Boolean).join(" · ");

  return (
    <li
      data-agent-card
      className="relative rounded-2xl border border-border/70 bg-card p-4 transition-colors duration-150 hover:border-border hover:bg-foreground/6"
    >
      <div className="flex items-center gap-2 text-muted-foreground text-xs">
        {status === "ready" ? null : <ThreadStatusMark status={status} />}
        <span className="min-w-0 flex-1 truncate" dir="auto">
          {props.projectTitle}
        </span>
        <span className="shrink-0 tabular-nums">
          {topStatus ? (
            <ThreadTopStatusLabel topStatus={topStatus} status={status} thread={thread} />
          ) : (
            <RelativeTimeLabel timestamp={resolveThreadActivityTimestamp(thread)} />
          )}
        </span>
      </div>
      <h3 className="mt-2 line-clamp-2 font-medium text-sm" dir={textDirection(thread.title)}>
        <Link
          to="/$environmentId/$threadId"
          params={buildThreadRouteParams(threadRef)}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
        >
          {thread.title}
        </Link>
      </h3>
      {subtitle ? (
        <p className="mt-1 truncate text-muted-foreground text-xs" dir="auto">
          {subtitle}
        </p>
      ) : null}
      {/* Above the title link, which covers the whole card. */}
      <CompareLink threadRef={threadRef} className="relative z-10 mt-3" />
      {status === "approval" ? <AgentApprovals thread={thread} threadRef={threadRef} /> : null}
    </li>
  );
}

/** The thread's own requests, or those of the subagents it is waiting on. */
export function AgentApprovals(props: {
  readonly thread: EnvironmentThreadShell;
  readonly threadRef: ScopedThreadRef;
}) {
  const navigate = useNavigate();
  return (
    // Above the title link, which covers the whole card.
    <div className="relative z-10 mt-3 space-y-3 text-xs">
      {props.thread.hasPendingApprovals ? <OwnApprovals threadRef={props.threadRef} /> : null}
      <ChildThreadApprovals
        threadRef={props.threadRef}
        onOpenThread={(threadId, environmentId = props.threadRef.environmentId) =>
          void navigate({
            to: "/$environmentId/$threadId",
            params: buildThreadRouteParams(scopeThreadRef(environmentId, threadId)),
          })
        }
      />
    </div>
  );
}

function OwnApprovals({ threadRef }: { readonly threadRef: ScopedThreadRef }) {
  const requests = useAtomValue(environmentThreadDetails.pendingRequestsAtom(threadRef));
  return requests?.approvals.map((approval) => (
    <div key={approval.requestId}>
      <ThreadApprovalRequest thread={threadRef} approval={approval} />
    </div>
  ));
}
