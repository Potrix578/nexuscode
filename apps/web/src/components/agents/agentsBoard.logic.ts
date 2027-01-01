import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { resolveThreadActivityTimestamp } from "@nexuscode/client-runtime/state/thread-sort";
import {
  hasUnseenCompletion,
  resolveThreadListRowStatus,
  type ThreadListStatus,
} from "@nexuscode/client-runtime/state/thread-status";
import { isListedThreadLineage } from "@nexuscode/contracts/orchestrationV2";

export type AgentsLane = "needsYou" | "working" | "review";

export type AgentsBoardLanes = Readonly<Record<AgentsLane, ReadonlyArray<EnvironmentThreadShell>>>;

const LANE_BY_STATUS: Readonly<Record<ThreadListStatus, AgentsLane | null>> = {
  approval: "needsYou",
  input: "needsYou",
  action: "needsYou",
  request: "needsYou",
  failed: "needsYou",
  limited: "needsYou",
  preparing: "working",
  working: "working",
  waiting: "working",
  // Only threads at work follow their connection, so these are still running somewhere.
  connecting: "working",
  reconnecting: "working",
  offline: "working",
  ready: null,
};

/** The lane a thread belongs in, or null when it is read and idle. */
export function resolveAgentsLane(
  thread: EnvironmentThreadShell,
  lastVisitedAt: string | undefined,
): AgentsLane | null {
  const seen = { ...thread, lastVisitedAt };
  const lane = LANE_BY_STATUS[resolveThreadListRowStatus(seen)];
  if (lane !== null) return lane;
  return thread.settledOverride !== "settled" && hasUnseenCompletion(seen) ? "review" : null;
}

/** Top-level threads grouped by what they ask of the user, the most recent first in each lane. */
export function selectAgentsBoard(
  threads: ReadonlyArray<EnvironmentThreadShell>,
  input: {
    readonly lastVisitedAt: (thread: EnvironmentThreadShell) => string | undefined;
    readonly isSnoozed: (thread: EnvironmentThreadShell) => boolean;
  },
): AgentsBoardLanes {
  const lanes: Record<AgentsLane, EnvironmentThreadShell[]> = {
    needsYou: [],
    working: [],
    review: [],
  };
  for (const thread of threads) {
    // Subagents and side chats are reached from their parent, which shows their requests.
    if (thread.archivedAt !== null || !isListedThreadLineage(thread.lineage)) continue;
    if (input.isSnoozed(thread)) continue;
    const lane = resolveAgentsLane(thread, input.lastVisitedAt(thread));
    if (lane !== null) lanes[lane].push(thread);
  }
  const activity = (thread: EnvironmentThreadShell) =>
    Date.parse(resolveThreadActivityTimestamp(thread) ?? "") || 0;
  for (const lane of Object.values(lanes)) lane.sort((a, b) => activity(b) - activity(a));
  return lanes;
}
