import { scopedThreadKey, scopeThreadRef } from "@nexuscode/client-runtime/environment";
import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { effectiveSnoozed, threadWokeAt } from "@nexuscode/client-runtime/state/thread-settled";
import { resolveThreadActivityTimestamp } from "@nexuscode/client-runtime/state/thread-sort";
import { Link } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import { useId, useState } from "react";

import { useVisibleThreadShells } from "~/state/entities";
import { textDirection } from "~/textDirection";
import { buildThreadRouteParams } from "~/threadRoutes";
import { useUiStateStore } from "~/uiStateStore";
import { useProjectLookups } from "../CommandPaletteLookups";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";
import {
  RelativeTimeLabel,
  resolveSidebarThreadStatus,
  ThreadStatusMark,
  ThreadTopStatusLabel,
} from "../sidebar/SidebarThreadRow";
import { selectResumeThreads } from "./draftHeroResumeList.logic";

/** Threads worth going back to, under the composer of a new session. */
export function DraftHeroResumeList() {
  const headingId = useId();
  // Read once: a snooze that ends while the page is open shows up on the next visit.
  const [now] = useState(() => new Date().toISOString());
  const threads = selectResumeThreads(useVisibleThreadShells(), (thread) =>
    effectiveSnoozed(thread, { now }),
  );
  const { projectByKey } = useProjectLookups();
  if (threads.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="w-full" data-draft-resume>
      <h2 id={headingId} className="px-4 pb-2.5 text-muted-foreground text-xs">
        <T>While you were away</T>
      </h2>
      <ul className="space-y-1">
        {threads.map((thread) => (
          <ResumeRow
            key={scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))}
            thread={thread}
            projectTitle={
              projectByKey.get(`${thread.environmentId}:${thread.projectId}`)?.title ?? null
            }
            now={now}
          />
        ))}
      </ul>
    </section>
  );
}

function ResumeRow(props: {
  readonly thread: EnvironmentThreadShell;
  readonly projectTitle: string | null;
  readonly now: string;
}) {
  const { thread, projectTitle } = props;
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

  return (
    <li>
      <Link
        to="/$environmentId/$threadId"
        params={buildThreadRouteParams(threadRef)}
        className="flex h-11 items-center gap-2.5 rounded-xl bg-foreground/4 px-4 text-sm outline-none transition-colors duration-150 hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="min-w-0 truncate font-medium" dir={textDirection(thread.title)}>
          {thread.title}
        </span>
        {projectTitle ? (
          <span
            className="min-w-0 max-w-[30%] shrink-0 truncate text-muted-foreground text-xs"
            dir={textDirection(projectTitle)}
          >
            {projectTitle}
          </span>
        ) : null}
        <span className="ms-auto flex shrink-0 items-center gap-2 text-muted-foreground text-xs tabular-nums">
          <ThreadStatusMark status={status} />
          {topStatus ? (
            <ThreadTopStatusLabel topStatus={topStatus} status={status} thread={thread} />
          ) : (
            <RelativeTimeLabel timestamp={resolveThreadActivityTimestamp(thread)} />
          )}
        </span>
      </Link>
    </li>
  );
}
