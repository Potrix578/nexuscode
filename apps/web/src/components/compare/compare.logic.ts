import type {
  ThreadStructure,
  ThreadStructureVisibleTurnItem,
} from "@nexuscode/client-runtime/state/models";
import type { EnvironmentThreadShell } from "@nexuscode/client-runtime/state/shell";
import type { ThreadCheckpointSummary } from "@nexuscode/client-runtime/state/thread-checkpoints";
import { turnChanges } from "@nexuscode/client-runtime/state/thread-repositories";
import * as DateTime from "effect/DateTime";

import type { Comparison, ComparisonSearch } from "../../comparisonStore";

type ComparisonMembers = Pick<Comparison, "environmentId" | "threadIds">;

export function comparisonMembers(
  comparisonId: string,
  comparison: Comparison | undefined,
  search: ComparisonSearch,
): ComparisonMembers | undefined {
  if (comparison) return comparison;
  if (search.environment && search.threads?.[0] === comparisonId) {
    return { environmentId: search.environment, threadIds: search.threads };
  }
  return undefined;
}

export interface ComparisonChanges {
  readonly files: number;
  readonly additions: number;
  readonly deletions: number;
}

/** The comparison's threads that are still listed, in the order their models were selected. */
export function selectComparisonThreads(
  comparison: ComparisonMembers | undefined,
  threads: ReadonlyArray<EnvironmentThreadShell>,
): ReadonlyArray<EnvironmentThreadShell> {
  if (comparison === undefined) return [];
  const byId = new Map(
    threads.flatMap((thread) =>
      thread.environmentId === comparison.environmentId && thread.archivedAt === null
        ? [[thread.id, thread] as const]
        : [],
    ),
  );
  return comparison.threadIds.flatMap((id) => byId.get(id) ?? []);
}

export function latestReplyItemId(
  rows: ReadonlyArray<ThreadStructureVisibleTurnItem>,
): string | null {
  return rows.findLast(({ item }) => item.type === "assistant_message")?.item.id ?? null;
}

/** A reply's sentences and list items as separate lines, without headings, tables or code. */
export function replyPreviewBlocks(markdown: string): ReadonlyArray<string> {
  return markdown
    .replace(/^[ \t]*(```|~~~)[\s\S]*?(?:^[ \t]*\1[^\n]*$|(?![\s\S]))/gm, "")
    .split(/\n\s*\n|\n(?=\s*(?:[-*+]|\d+[.)])\s)/)
    .map((block) => block.trim())
    .filter((block) => block !== "" && !/^(?:#{1,6}\s|\||(?:[-*_]\s*){3,}$)/.test(block));
}

/** Time the agent spent across its finished runs, without the pauses between them. */
export function finishedRunMs(structure: Pick<ThreadStructure, "runs"> | null): number | null {
  let total: number | null = null;
  for (const run of structure?.runs ?? []) {
    if (run.startedAt === null || run.completedAt === null) continue;
    total =
      (total ?? 0) +
      Math.max(0, DateTime.toEpochMillis(run.completedAt) - DateTime.toEpochMillis(run.startedAt));
  }
  return total;
}

/**
 * What a thread changed. One turn carries its own totals; later turns can touch the same lines
 * again, so several turns need the diff from the start up to `toTurnCount`.
 */
export function resolveComparisonChanges(
  summaries: ReadonlyArray<ThreadCheckpointSummary>,
):
  | { readonly kind: "unknown" }
  | { readonly kind: "totals"; readonly changes: ComparisonChanges }
  | { readonly kind: "diff"; readonly toTurnCount: number } {
  const recorded = summaries.filter(
    (summary) => summary.status === "ready" || (summary.repositories?.length ?? 0) > 0,
  );
  const [only] = recorded;
  if (only === undefined) return { kind: "unknown" };
  if (recorded.length > 1) {
    return {
      kind: "diff",
      toTurnCount: Math.max(...recorded.map((summary) => summary.checkpointTurnCount)),
    };
  }
  const { count, additions, deletions } = turnChanges(only).totals;
  return { kind: "totals", changes: { files: count, additions, deletions } };
}
