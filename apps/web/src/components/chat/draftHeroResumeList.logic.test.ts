import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import { EnvironmentId, ProjectId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import { expect, it } from "vite-plus/test";

import { selectResumeThreads } from "./draftHeroResumeList.logic";

function shell(
  id: string,
  minute: number,
  overrides: Partial<EnvironmentThreadShell> = {},
): EnvironmentThreadShell {
  const at = `2026-04-10T00:${String(minute).padStart(2, "0")}:00.000Z`;
  const thread: Partial<EnvironmentThreadShell> = {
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
  };
  return thread as EnvironmentThreadShell;
}

const ids = (threads: ReadonlyArray<EnvironmentThreadShell>) => threads.map(({ id }) => id);

it("puts threads that need the user first, then the most recent, up to four", () => {
  const threads = [
    shell("old", 1),
    shell("needs-approval", 2, { hasPendingApprovals: true }),
    shell("newest", 9),
    shell("middle", 5),
    shell("recent", 7),
  ];

  expect(ids(selectResumeThreads(threads, () => false))).toEqual([
    "needs-approval",
    "newest",
    "recent",
    "middle",
  ]);
});

it("leaves out threads there is nothing to resume in", () => {
  const parentThreadId = ThreadId.make("open");
  const threads = [
    shell("open", 1),
    shell("archived", 2, { archivedAt: "2026-04-10T00:02:00.000Z" }),
    shell("settled", 3, { settledOverride: "settled" }),
    shell("empty", 4, { latestUserMessageAt: null }),
    shell("snoozed", 5),
    shell("subagent", 6, {
      lineage: { parentThreadId, relationshipToParent: "subagent", rootThreadId: parentThreadId },
    }),
  ];

  expect(ids(selectResumeThreads(threads, ({ id }) => id === "snoozed"))).toEqual(["open"]);
});
