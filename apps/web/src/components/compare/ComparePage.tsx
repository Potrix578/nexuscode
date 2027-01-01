import { useAtomValue } from "@effect/atom-react";
import { resolveComparison, type ComparisonSearch } from "@nexuscode/client-runtime/comparisons";
import { scopedThreadKey, scopeThreadRef } from "@nexuscode/client-runtime/environment";
import { thrownErrorMessage } from "@nexuscode/client-runtime/errors";
import { threadRuntimeCanArchive } from "@nexuscode/client-runtime/state/models";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@nexuscode/client-runtime/state/runtime";
import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { turnDiffSections } from "@nexuscode/client-runtime/state/thread-repositories";
import { AuthOrchestrationOperateScope } from "@nexuscode/contracts/auth";
import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import { formatModelSlugName } from "@nexuscode/shared/model";
import { formatDuration } from "@nexuscode/shared/orchestrationTimingCopy";
import { Link, useNavigate } from "@tanstack/react-router";
import { T, useGT, useMessages } from "gt-react";
import { useRef, useState, type ReactNode } from "react";

import { useComparisons } from "~/comparisonStore";
import { useDiffPanelStore } from "~/diffPanelStore";
import { isElectron } from "~/env";
import { useThreadActions } from "~/hooks/useThreadActions";
import { getDiffLineStat, getRenderablePatch } from "~/lib/diffRendering";
import { useRightPanelStore } from "~/rightPanelStore";
import { useThreadCheckpointSummaries, useVisibleThreadShells } from "~/state/entities";
import { useCheckpointDiff } from "~/state/queries";
import { useEnvironmentScope } from "~/state/session";
import { environmentThreadDetails } from "~/state/threads";
import { buildThreadRouteParams } from "~/threadRoutes";
import { AgentApprovals } from "../agents/AgentsPage";
import { DiffStatLabel } from "../chat/DiffStatLabel";
import { getTriggerDisplayModelName } from "../chat/providerIconUtils";
import { markdownPlainText } from "../chat/timelineMinimapItems";
import { useProjectLookups } from "../CommandPaletteLookups";
import { sidebarProviderEntriesAtom } from "../Sidebar";
import {
  resolveSidebarThreadStatus,
  ThreadStatusMark,
  ThreadTopStatusLabel,
} from "../sidebar/SidebarThreadRow";
import { Button } from "../ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../ui/empty";
import { SidebarInset } from "../ui/sidebar";
import { stackedThreadToast, toastManager } from "../ui/toast";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import {
  finishedRunMs,
  latestReplyItemId,
  replyPreviewBlocks,
  resolveComparisonChanges,
  selectComparisonThreads,
  type ComparisonChanges,
} from "./compare.logic";

// Enough for the lines a card shows.
const REPLY_PREVIEW_LENGTH = 1_200;

const threadRefOf = (thread: EnvironmentThreadShell) =>
  scopeThreadRef(thread.environmentId, thread.id);

/** The results of one prompt sent to several models, side by side. */
export function ComparePage({
  comparisonId,
  membership,
}: {
  readonly comparisonId: string;
  readonly membership: ComparisonSearch;
}) {
  const resolved = resolveComparison(useComparisons(), comparisonId, membership);
  const comparison = resolved?.saved;
  const canAct = comparison !== undefined;
  const threads = selectComparisonThreads(resolved?.members, useVisibleThreadShells());
  const { projectByKey } = useProjectLookups();
  const [first] = threads;
  const projectTitle =
    first && projectByKey.get(`${first.environmentId}:${first.projectId}`)?.title;
  const { keep, keeping } = useKeepThread(canAct ? threads : []);

  return (
    <SidebarInset className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
      <div data-agents-board className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <WorkspacePageHeader electron={isElectron}>
          <div className="flex min-w-0 items-baseline gap-1.5 text-sm">
            {projectTitle ? (
              <>
                <span className="truncate text-muted-foreground" dir="auto">
                  {projectTitle}
                </span>
                <span aria-hidden className="text-muted-foreground">
                  /
                </span>
              </>
            ) : null}
            <span className="shrink-0 font-medium">
              <T>Compare</T>
            </span>
          </div>
        </WorkspacePageHeader>
        {threads.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                <T>Nothing to compare</T>
              </EmptyTitle>
              <EmptyDescription>
                <T>
                  Connect to the environment where these threads ran. Archived threads are in
                  Settings.
                </T>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="@container scrollbar-gutter-both min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
              <h1 className="text-balance font-medium text-lg" dir="auto">
                {comparison?.title ?? first?.title}
              </h1>
              {!canAct ? (
                <p className="mt-1 text-muted-foreground text-sm">
                  <T>Shared comparison. Open a thread to act on it.</T>
                </p>
              ) : threads.length > 1 ? (
                <p className="mt-1 text-muted-foreground text-sm">
                  <T>
                    Keeping one archives the others. Its changes stay on its own branch, and nothing
                    is deleted.
                  </T>
                </p>
              ) : null}
              <ul className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,13.5rem),1fr))] gap-3">
                {threads.map((thread) => (
                  <CompareCard
                    key={scopedThreadKey(threadRefOf(thread))}
                    thread={thread}
                    canKeep={
                      !keeping &&
                      threads.length > 1 &&
                      threads.every(
                        (other) => other === thread || threadRuntimeCanArchive(other.runtime),
                      )
                    }
                    showKeep={canAct && threads.length > 1}
                    showApprovals={canAct}
                    onKeep={() => void keep(thread)}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </SidebarInset>
  );
}

/** Archives every other thread, then opens the kept one. */
function useKeepThread(threads: ReadonlyArray<EnvironmentThreadShell>) {
  const gt = useGT();
  const m = useMessages();
  const navigate = useNavigate();
  const { archiveThread } = useThreadActions();
  const [keeping, setKeeping] = useState(false);
  const inFlight = useRef(false);

  const keep = async (kept: EnvironmentThreadShell) => {
    if (inFlight.current || !threads.includes(kept)) return;
    inFlight.current = true;
    setKeeping(true);
    try {
      let failed = false;
      for (const thread of threads) {
        if (thread.id === kept.id) continue;
        const result = await archiveThread(threadRefOf(thread));
        if (result._tag !== "Failure") continue;
        failed = true;
        if (isAtomCommandInterrupted(result)) continue;
        toastManager.add(
          stackedThreadToast({
            type: "error",
            title: gt`Failed to archive thread`,
            description:
              thrownErrorMessage(squashAtomCommandFailure(result), m) ?? gt`An error occurred.`,
          }),
        );
      }
      if (!failed) {
        await navigate({
          to: "/$environmentId/$threadId",
          params: buildThreadRouteParams(threadRefOf(kept)),
        });
      }
    } finally {
      inFlight.current = false;
      setKeeping(false);
    }
  };
  return { keep, keeping };
}

function CompareCard(props: {
  readonly thread: EnvironmentThreadShell;
  readonly canKeep: boolean;
  readonly showKeep: boolean;
  readonly showApprovals: boolean;
  readonly onKeep: () => void;
}) {
  const { thread } = props;
  const gt = useGT();
  const m = useMessages();
  const navigate = useNavigate();
  const threadRef = threadRefOf(thread);
  const canOperate = useEnvironmentScope(thread.environmentId, AuthOrchestrationOperateScope);
  const provider = useAtomValue(sidebarProviderEntriesAtom)
    .get(thread.environmentId)
    ?.get(thread.runtime?.providerInstanceId ?? thread.modelSelection.instanceId);
  const model = provider?.models.find(({ slug }) => slug === thread.modelSelection.model);
  const modelName = model
    ? getTriggerDisplayModelName(model, provider?.driverKind)
    : formatModelSlugName(thread.modelSelection.model);
  const { status, topStatus } = resolveSidebarThreadStatus(thread, undefined, null, gt);
  const isRunning = !threadRuntimeCanArchive(thread.runtime);
  const runMs = useAtomValue(environmentThreadDetails.structureValueAtom(threadRef, finishedRunMs));
  const changes = useComparisonChanges(threadRef);

  const viewDiff = () => {
    const diffPanel = useDiffPanelStore.getState();
    diffPanel.selectGitRepository(threadRef, null);
    diffPanel.selectGitScope(threadRef, "branch");
    useRightPanelStore.getState().open(threadRef, "diff");
    void navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(threadRef),
    });
  };

  return (
    <li
      data-agent-card
      className="flex min-w-0 flex-col rounded-2xl border border-border/70 bg-card p-4"
    >
      <div className="flex items-center gap-2">
        {status === "ready" ? null : <ThreadStatusMark status={status} />}
        <h2 className="min-w-0 flex-1 truncate font-medium text-sm" dir="auto">
          <Link
            to="/$environmentId/$threadId"
            params={buildThreadRouteParams(threadRef)}
            className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {modelName}
          </Link>
        </h2>
        {topStatus && status !== "ready" ? (
          <span className="shrink-0 text-xs tabular-nums">
            <ThreadTopStatusLabel topStatus={topStatus} status={status} thread={thread} />
          </span>
        ) : null}
      </div>
      {provider ? (
        <p className="mt-0.5 truncate text-muted-foreground text-xs" dir="auto">
          {provider.displayName}
        </p>
      ) : null}
      <div className="mt-3 min-h-20 flex-1 text-sm">
        {status === "approval" && props.showApprovals ? (
          <AgentApprovals thread={thread} threadRef={threadRef} />
        ) : isRunning ? (
          <p className="text-muted-foreground">
            <T>The answer shows up here when it finishes.</T>
          </p>
        ) : (
          <ReplyPreview threadRef={threadRef} />
        )}
      </div>
      <dl className="mt-4 space-y-2 border-border/60 border-t pt-4 text-sm">
        <CompareRow label={gt`Files`}>{changes?.files ?? <MissingValue />}</CompareRow>
        <CompareRow label={gt`Changes`}>
          {changes ? (
            <DiffStatLabel
              additions={changes.additions}
              deletions={changes.deletions}
              layout="inline"
            />
          ) : (
            <MissingValue />
          )}
        </CompareRow>
        <CompareRow label={gt({ context: "how long the agent worked" })`Time`}>
          {runMs === null ? <MissingValue /> : formatDuration(runMs, m)}
        </CompareRow>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        {props.showKeep && canOperate ? (
          <Button size="sm" disabled={!props.canKeep} onClick={props.onKeep}>
            <T>Keep this one</T>
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="secondary"
          disabled={changes === null || changes.files === 0}
          onClick={viewDiff}
        >
          <T>View diff</T>
        </Button>
      </div>
    </li>
  );
}

function CompareRow(props: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{props.label}</dt>
      <dd className="tabular-nums">{props.children}</dd>
    </div>
  );
}

function MissingValue() {
  return (
    <span className="text-muted-foreground">
      <span aria-hidden>–</span>
      <span className="sr-only">
        <T>Not known yet</T>
      </span>
    </span>
  );
}

function ReplyPreview({ threadRef }: { readonly threadRef: ScopedThreadRef }) {
  const itemId = useAtomValue(
    environmentThreadDetails.quietVisibleTurnItemsValueAtom(threadRef, latestReplyItemId),
  );
  return itemId === null ? null : <ReplyText threadRef={threadRef} itemId={itemId} />;
}

function ReplyText(props: { readonly threadRef: ScopedThreadRef; readonly itemId: string }) {
  const text = useAtomValue(
    environmentThreadDetails.assistantMessageTextAtom(props.threadRef, props.itemId),
  );
  if (text === null) return null;
  return (
    <p className="line-clamp-6 whitespace-pre-line text-pretty text-muted-foreground" dir="auto">
      {replyPreviewBlocks(text.slice(0, REPLY_PREVIEW_LENGTH))
        .map((block) => markdownPlainText(block))
        .join("\n")}
    </p>
  );
}

function useComparisonChanges(threadRef: ScopedThreadRef): ComparisonChanges | null {
  const resolved = resolveComparisonChanges(useThreadCheckpointSummaries(threadRef));
  const diff = useCheckpointDiff(
    {
      environmentId: threadRef.environmentId,
      threadId: threadRef.threadId,
      fromTurnCount: 0,
      toTurnCount: resolved.kind === "diff" ? resolved.toTurnCount : null,
      ignoreWhitespace: false,
    },
    { enabled: resolved.kind === "diff" },
  );
  if (resolved.kind === "totals") return resolved.changes;
  if (resolved.kind === "unknown" || !diff.data) return null;
  const files = turnDiffSections(diff.data, "").flatMap((section) => {
    const patch = getRenderablePatch(section.diff, `compare:${section.key}`);
    return patch?.kind === "files" ? patch.files : [];
  });
  return { files: files.length, ...getDiffLineStat(files) };
}
