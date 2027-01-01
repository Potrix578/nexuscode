import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { EnvironmentId, ProjectId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import { expect, it } from "vite-plus/test";

import { selectAgentsBoard } from "./agentsBoard.logic";

const VISITED = "2026-04-10T00:30:00.000Z";

function shell(
  id: string,
  minute: number,
  overrides: Partial<Record<keyof EnvironmentThreadShell, unknown>> = {},
): EnvironmentThreadShell {
  const at = `2026-04-10T00:${String(minute).padStart(2, "0")}:00.000Z`;
  return {
    id: ThreadId.make(id),
    environmentId: EnvironmentId.make("env-a"),
    projectId: ProjectId.make("project-a"),
    title: id,
    updatedAt: at,
    latestUserMessageAt: at,
    latestRun: null,
    runtime: null,
    archivedAt: null,
    settledOverride: null,
    hasPendingApprovals: false,
    hasPendingUserInput: false,
    lineage: { parentThreadId: null, relationshipToParent: null, rootThreadId: ThreadId.make(id) },
    ...overrides,
  } as unknown as EnvironmentThreadShell;
}

const finishedAt = (completedAt: string) => ({ latestRun: { status: "completed", completedAt } });
const running = { runtime: { status: "running" } };

function board(threads: ReadonlyArray<EnvironmentThreadShell>, snoozed: string[] = []) {
  const lanes = selectAgentsBoard(threads, {
    lastVisitedAt: () => VISITED,
    isSnoozed: ({ id }) => snoozed.includes(id),
  });
  return {
    needsYou: lanes.needsYou.map(({ id }) => id),
    working: lanes.working.map(({ id }) => id),
    review: lanes.review.map(({ id }) => id),
  };
}

it("sorts threads into lanes, the most recent first", () => {
  expect(
    board([
      shell("approval", 1, { ...running, hasPendingApprovals: true }),
      shell("question", 2, { ...running, hasPendingUserInput: true }),
      shell("subagent-approval", 3, { ...running, pendingSubagentRequest: "approval" }),
      shell("running", 4, running),
      shell("unread", 5, finishedAt("2026-04-10T00:40:00.000Z")),
    ]),
  ).toEqual({
    needsYou: ["subagent-approval", "question", "approval"],
    working: ["running"],
    review: ["unread"],
  });
});

it("leaves out threads that ask nothing of the user", () => {
  const parentThreadId = ThreadId.make("parent");
  const unread = finishedAt("2026-04-10T00:40:00.000Z");
  expect(
    board(
      [
        shell("read", 1, finishedAt("2026-04-10T00:20:00.000Z")),
        shell("settled", 2, { ...unread, settledOverride: "settled" }),
        shell("archived", 3, { ...unread, archivedAt: VISITED }),
        shell("snoozed", 4, unread),
        shell("subagent", 5, {
          ...running,
          lineage: {
            parentThreadId,
            relationshipToParent: "subagent",
            rootThreadId: parentThreadId,
          },
        }),
      ],
      ["snoozed"],
    ),
  ).toEqual({ needsYou: [], working: [], review: [] });
});
