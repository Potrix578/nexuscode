import { scopedThreadKey, scopeThreadRef } from "@nexuscode/client-runtime/environment";
import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { threadWokeAt } from "@nexuscode/client-runtime/state/thread-settled";
import { resolveThreadActivityTimestamp } from "@nexuscode/client-runtime/state/thread-sort";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import {
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ShieldAlertIcon,
  SquareKanbanIcon,
} from "lucide-react";
import { create } from "zustand";

import { textDirection } from "~/textDirection";
import { buildThreadRouteParams } from "~/threadRoutes";
import { useUiStateStore } from "~/uiStateStore";
import { AgentApprovals } from "../agents/AgentsPage";
import { useAgentsBoard } from "../agents/useAgentsBoard";
import { useProjectLookups } from "../CommandPaletteLookups";
import { DialogWindow } from "../DialogWindow";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";
import {
  RelativeTimeLabel,
  resolveSidebarThreadStatus,
  ThreadStatusMark,
  ThreadTopStatusLabel,
} from "../sidebar/SidebarThreadRow";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";

const useApprovalsInboxStore = create<{ open: boolean }>(() => ({ open: false }));

export function openGlobalApprovalsInbox() {
  useApprovalsInboxStore.setState({ open: true });
}

export function closeGlobalApprovalsInbox() {
  useApprovalsInboxStore.setState({ open: false });
}

export function splitNeedsYouThreads(threads: readonly EnvironmentThreadShell[]): {
  readonly approvalThreads: readonly EnvironmentThreadShell[];
  readonly attentionThreads: readonly EnvironmentThreadShell[];
} {
  const approvalThreads: EnvironmentThreadShell[] = [];
  const attentionThreads: EnvironmentThreadShell[] = [];
  for (const thread of threads) {
    if (thread.hasPendingApprovals || thread.pendingSubagentRequest === "approval") {
      approvalThreads.push(thread);
    } else {
      attentionThreads.push(thread);
    }
  }
  return { approvalThreads, attentionThreads };
}

export function GlobalApprovalsInboxDialogHost() {
  const open = useApprovalsInboxStore((state) => state.open);
  if (!open) return null;
  return (
    <DialogWindow onWindowClosed={closeGlobalApprovalsInbox}>
      <GlobalApprovalsInboxDialog onClose={closeGlobalApprovalsInbox} />
    </DialogWindow>
  );
}

function GlobalApprovalsInboxDialog({ onClose }: { readonly onClose: () => void }) {
  const gt = useGT();
  const navigate = useNavigate();
  const { lanes, now } = useAgentsBoard();
  const { projectByKey } = useProjectLookups();
  const { approvalThreads, attentionThreads } = splitNeedsYouThreads(lanes.needsYou);
  const totalCount = approvalThreads.length + attentionThreads.length;

  const openThread = (thread: EnvironmentThreadShell) => {
    const threadRef = scopeThreadRef(thread.environmentId, thread.id);
    onClose();
    void navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(threadRef),
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogPopup className="sm:max-w-xl" data-approvals-inbox-dialog>
        <DialogHeader>
          <DialogTitle>
            <span className="inline-flex items-center gap-2">
              <ShieldAlertIcon className="size-4 text-warning" aria-hidden="true" />
              <span>
                <T>Approvals inbox</T>
              </span>
              {totalCount > 0 ? (
                <span className="rounded-md bg-warning/15 px-1.5 py-0.5 font-mono text-2xs font-medium text-warning tabular-nums">
                  {totalCount}
                </span>
              ) : null}
            </span>
          </DialogTitle>
          <DialogDescription>
            <T>
              Approve or decline agent requests across all workspaces without leaving your active
              thread.
            </T>
          </DialogDescription>
        </DialogHeader>

        <DialogPanel className="max-h-120">
          {totalCount === 0 ? (
            <div
              data-approvals-inbox-empty
              className="flex flex-col items-center justify-center rounded-xl border border-border/70 bg-card/60 px-6 py-10 text-center"
            >
              <CheckCircle2Icon className="size-6 text-success" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-medium text-foreground">
                <T>All approvals cleared</T>
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                <T>
                  Pending command approvals, permission requests, and threads waiting for your input
                  will appear here.
                </T>
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {approvalThreads.length > 0 ? (
                <section aria-label={gt`Pending approvals`} className="space-y-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-2xs font-medium text-muted-foreground">
                      <T>Pending approvals</T>
                    </span>
                    <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                      {approvalThreads.length}
                    </span>
                  </div>
                  <ul className="space-y-2.5">
                    {approvalThreads.map((thread) => (
                      <ApprovalInboxCard
                        key={scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))}
                        thread={thread}
                        projectTitle={
                          projectByKey.get(`${thread.environmentId}:${thread.projectId}`)?.title ??
                          null
                        }
                        now={now}
                        showInlineApprovals
                        onOpenThread={() => openThread(thread)}
                      />
                    ))}
                  </ul>
                </section>
              ) : null}

              {attentionThreads.length > 0 ? (
                <section aria-label={gt`Waiting for input`} className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-2xs font-medium text-muted-foreground">
                      <T>Waiting for input or review</T>
                    </span>
                    <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                      {attentionThreads.length}
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {attentionThreads.map((thread) => (
                      <ApprovalInboxCard
                        key={scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))}
                        thread={thread}
                        projectTitle={
                          projectByKey.get(`${thread.environmentId}:${thread.projectId}`)?.title ??
                          null
                        }
                        now={now}
                        showInlineApprovals={false}
                        onOpenThread={() => openThread(thread)}
                      />
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          )}
        </DialogPanel>

        <DialogFooter variant="bare" className="sm:justify-between">
          <Button
            type="button"
            variant="ghost-muted"
            size="sm"
            onClick={() => {
              onClose();
              void navigate({ to: "/agents" });
            }}
          >
            <SquareKanbanIcon className="size-3.5" aria-hidden="true" />
            <span>
              <T>Open Agents board</T>
            </span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            <T>Done</T>
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

function ApprovalInboxCard(props: {
  readonly thread: EnvironmentThreadShell;
  readonly projectTitle: string | null;
  readonly now: string;
  readonly showInlineApprovals: boolean;
  readonly onOpenThread: () => void;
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
  const metaParts = [props.projectTitle, thread.branch].filter(Boolean).join(" · ");

  return (
    <li className="rounded-xl border border-border/70 bg-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-2xs text-muted-foreground">
            {status === "ready" ? null : <ThreadStatusMark status={status} />}
            {metaParts ? (
              <span className="min-w-0 truncate" dir="auto">
                {metaParts}
              </span>
            ) : null}
            <span className="shrink-0 tabular-nums">
              {topStatus ? (
                <ThreadTopStatusLabel topStatus={topStatus} status={status} thread={thread} />
              ) : (
                <RelativeTimeLabel timestamp={resolveThreadActivityTimestamp(thread)} />
              )}
            </span>
          </div>
          <p
            className="mt-1 truncate text-sm font-medium text-foreground"
            dir={textDirection(thread.title)}
          >
            {thread.title}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          className="shrink-0"
          onClick={props.onOpenThread}
        >
          <span>
            <T>Open</T>
          </span>
          <ArrowUpRightIcon className="size-3" aria-hidden="true" />
        </Button>
      </div>
      {props.showInlineApprovals ? <AgentApprovals thread={thread} threadRef={threadRef} /> : null}
    </li>
  );
}
