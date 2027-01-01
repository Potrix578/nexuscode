import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { resolveThreadActivityTimestamp } from "@nexuscode/client-runtime/state/thread-sort";
import { resolveThreadListStatus } from "@nexuscode/client-runtime/state/thread-status";
import { isListedThreadLineage } from "@nexuscode/contracts/orchestrationV2";

const RESUME_THREAD_LIMIT = 4;

const NEEDS_YOU = new Set(["approval", "input", "action", "request"]);
const WORKING = new Set(["preparing", "working", "waiting"]);

function resumeRank(thread: EnvironmentThreadShell): number {
  const status = resolveThreadListStatus(thread);
  return NEEDS_YOU.has(status) ? 0 : WORKING.has(status) ? 1 : 2;
}

/** The threads a new session offers to resume: those that need the user first, then running, then recent. */
export function selectResumeThreads(
  threads: ReadonlyArray<EnvironmentThreadShell>,
  isSnoozed: (thread: EnvironmentThreadShell) => boolean,
): ReadonlyArray<EnvironmentThreadShell> {
  return threads
    .filter(
      (thread) =>
        thread.archivedAt === null &&
        thread.settledOverride !== "settled" &&
        // Subagents and side chats are reached from their parent.
        isListedThreadLineage(thread.lineage) &&
        thread.latestUserMessageAt !== null &&
        !isSnoozed(thread),
    )
    .map((thread) => ({
      thread,
      rank: resumeRank(thread),
      activity: Date.parse(resolveThreadActivityTimestamp(thread) ?? "") || 0,
    }))
    .sort((a, b) => a.rank - b.rank || b.activity - a.activity)
    .slice(0, RESUME_THREAD_LIMIT)
    .map(({ thread }) => thread);
}
