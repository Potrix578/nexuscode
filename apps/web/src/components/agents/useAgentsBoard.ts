import { scopedThreadKey, scopeThreadRef } from "@nexuscode/client-runtime/environment";
import { effectiveSnoozed } from "@nexuscode/client-runtime/state/thread-settled";

import { useVisibleThreadShells } from "~/state/entities";
import { useUiStateStore } from "~/uiStateStore";
import { resolveThreadLastVisitedAt, useSnoozeWakeClock } from "../Sidebar.logic";
import { selectAgentsBoard } from "./agentsBoard.logic";

export function useAgentsBoard() {
  const threads = useVisibleThreadShells();
  const localLastVisitedAt = useUiStateStore((state) => state.threadLastVisitedAtById);
  const now = new Date(useSnoozeWakeClock(threads)).toISOString();
  const lanes = selectAgentsBoard(threads, {
    lastVisitedAt: (thread) =>
      resolveThreadLastVisitedAt(
        thread.lastVisitedAt,
        localLastVisitedAt[scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))],
      ),
    isSnoozed: (thread) => effectiveSnoozed(thread, { now }),
  });
  return { lanes, now };
}
