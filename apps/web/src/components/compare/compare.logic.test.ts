import type { ThreadStructure } from "@nexuscode/client-runtime/state/models";
import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import type { ThreadCheckpointSummary } from "@nexuscode/client-runtime/state/thread-checkpoints";
import { EnvironmentId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import * as DateTime from "effect/DateTime";
import { beforeEach, expect, it } from "vite-plus/test";

import {
  comparisonSearch,
  findComparisonId,
  readComparisonSearch,
  useComparisonStore,
  type Comparison,
} from "../../comparisonStore";
import {
  comparisonMembers,
  finishedRunMs,
  replyPreviewBlocks,
  resolveComparisonChanges,
  selectComparisonThreads,
} from "./compare.logic";

const environmentId = EnvironmentId.make("env-a");

function comparison(ids: ReadonlyArray<string>, minute = 0): Comparison {
  return {
    environmentId,
    title: "Fix the icon",
    threadIds: ids.map((id) => ThreadId.make(id)),
    createdAt: new Date(Date.UTC(2026, 3, 10, 0, minute)).toISOString(),
  };
}

function shell(id: string, overrides: { archivedAt?: string; environmentId?: EnvironmentId } = {}) {
  return {
    id: ThreadId.make(id),
    environmentId,
    archivedAt: null,
    ...overrides,
  } as EnvironmentThreadShell;
}

function turn(
  checkpointTurnCount: number,
  overrides: Partial<ThreadCheckpointSummary> = {},
): ThreadCheckpointSummary {
  return {
    checkpointTurnCount,
    status: "ready",
    files: [
      { path: "a.ts", kind: "modified", additions: 3, deletions: 1 },
      { path: "b.ts", kind: "added", additions: 5, deletions: 0 },
    ],
    ...overrides,
  } as ThreadCheckpointSummary;
}

beforeEach(() => {
  useComparisonStore.setState({ comparisons: {} });
});

it("opens a shared comparison without requiring a local record", () => {
  const shared = readComparisonSearch({ ...comparisonSearch(comparison(["one", "two"])) });
  expect(
    selectComparisonThreads(comparisonMembers("one", undefined, shared), [
      shell("two"),
      shell("one"),
    ]).map(({ id }) => id),
  ).toEqual(["one", "two"]);
  expect(comparisonMembers("two", undefined, shared)).toBeUndefined();
  expect(readComparisonSearch({ environment: " ", threads: ["one", "two"] })).toEqual({});
  expect(readComparisonSearch({ environment: "env-a", threads: ["one", "one"] })).toEqual({});
});

it("finds the comparison of any thread in the send, on its own environment", () => {
  useComparisonStore.getState().record(comparison(["one", "two"]));
  const { comparisons } = useComparisonStore.getState();
  const threadId = ThreadId.make("two");
  expect(findComparisonId(comparisons, { environmentId, threadId })).toBe("one");
  expect(
    findComparisonId(comparisons, { environmentId: EnvironmentId.make("env-b"), threadId }),
  ).toBeNull();
});

it("records nothing for a single thread and keeps the newest comparisons", () => {
  const { record } = useComparisonStore.getState();
  record(comparison(["alone"]));
  expect(useComparisonStore.getState().comparisons).toEqual({});
  for (let index = 0; index < 51; index += 1) record(comparison([`a${index}`, `b${index}`], index));
  const ids = Object.keys(useComparisonStore.getState().comparisons);
  expect(ids).toHaveLength(50);
  expect(ids).not.toContain("a0");
});

it("lists the threads in the order their models were selected, without archived ones", () => {
  const threads = [
    shell("three"),
    shell("two", { archivedAt: "2026-04-10T00:00:00.000Z" }),
    shell("one"),
    shell("one", { environmentId: EnvironmentId.make("env-b") }),
  ];
  expect(
    selectComparisonThreads(comparison(["one", "two", "three"]), threads).map(
      (thread) => `${thread.environmentId}:${thread.id}`,
    ),
  ).toEqual(["env-a:one", "env-a:three"]);
});

it("reads one turn's totals and asks for the diff after several", () => {
  expect(resolveComparisonChanges([turn(1)])).toEqual({
    kind: "totals",
    changes: { files: 2, additions: 8, deletions: 1 },
  });
  expect(resolveComparisonChanges([turn(1), turn(2)])).toEqual({ kind: "diff", toTurnCount: 2 });
  expect(resolveComparisonChanges([turn(1, { status: "missing", files: [] })])).toEqual({
    kind: "unknown",
  });
});

it("previews a reply's sentences and list items only", () => {
  expect(
    replyPreviewBlocks(
      "## Done\n\nAdded a suffix.\n\n- One\n- Two\n\n```ts\nconst a = 1;\n\nconst b = 2;\n```\n\n| A | B |\n| - | - |\n\nTests pass.",
    ),
  ).toEqual(["Added a suffix.", "- One", "- Two", "Tests pass."]);
  // The preview can cut a reply inside its code.
  expect(replyPreviewBlocks("Fixed.\n\n```ts\nconst a")).toEqual(["Fixed."]);
});

it("adds up finished runs without the pauses between them", () => {
  const run = (from: number, to: number | null) => ({
    startedAt: DateTime.makeUnsafe(from),
    completedAt: to === null ? null : DateTime.makeUnsafe(to),
  });
  const runs = (...list: ReadonlyArray<ReturnType<typeof run>>) =>
    ({ runs: list }) as unknown as Pick<ThreadStructure, "runs">;
  expect(finishedRunMs(runs(run(0, 1_000), run(60_000, 62_000)))).toBe(3_000);
  expect(finishedRunMs(runs(run(0, null)))).toBeNull();
  expect(finishedRunMs(null)).toBeNull();
});
