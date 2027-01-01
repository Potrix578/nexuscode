import { EnvironmentId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const Comparison = Schema.Struct({
  environmentId: EnvironmentId,
  title: Schema.String,
  threadIds: Schema.Array(ThreadId),
  createdAt: Schema.String,
});

/** The threads one send started, in model selection order. */
export type Comparison = typeof Comparison.Type;
export type ComparisonMembers = Pick<Comparison, "environmentId" | "threadIds">;

export interface ComparisonSearch {
  readonly environment?: EnvironmentId;
  readonly threads?: readonly ThreadId[];
}

export function readComparisonSearch(raw: Record<string, unknown>): ComparisonSearch {
  const { environment, threads } = raw;
  const isId = (id: unknown): id is string =>
    typeof id === "string" && id.length > 0 && id.length <= 200 && id.trim() === id;
  if (
    !isId(environment) ||
    !Array.isArray(threads) ||
    threads.length < 2 ||
    !threads.every(isId) ||
    new Set(threads).size !== threads.length
  ) {
    return {};
  }
  return {
    environment: EnvironmentId.make(environment),
    threads: threads.map((id) => ThreadId.make(id)),
  };
}

export function comparisonSearch(comparison: Comparison): ComparisonSearch {
  return { environment: comparison.environmentId, threads: comparison.threadIds };
}

export function findThreadComparison(comparisons: readonly Comparison[], ref: ScopedThreadRef) {
  return comparisons.find(
    (comparison) =>
      comparison.environmentId === ref.environmentId && comparison.threadIds.includes(ref.threadId),
  );
}

export function resolveComparison(
  comparisons: readonly Comparison[],
  id: string,
  search: ComparisonSearch,
): { readonly members: ComparisonMembers; readonly saved?: Comparison } | undefined {
  const matches = comparisons.filter(
    (comparison) =>
      comparison.threadIds[0] === id &&
      (search.environment === undefined || search.environment === comparison.environmentId),
  );
  // A legacy URL without an environment is usable only when its saved match is unambiguous.
  if (matches.length === 1 && matches[0]) return { members: matches[0], saved: matches[0] };
  if (search.environment && search.threads?.[0] === id) {
    return { members: { environmentId: search.environment, threadIds: search.threads } };
  }
  return undefined;
}

export const COMPARISONS_STORAGE_KEY = "nexuscode:comparisons:v1";
const MAX_COMPARISONS = 50;
const keyOf = (comparison: Comparison) =>
  JSON.stringify([comparison.environmentId, comparison.threadIds[0]]);

const decodeDocument = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({
      state: Schema.Struct({ comparisons: Schema.Record(Schema.String, Schema.Unknown) }),
    }),
  ),
);
const decodeComparison = Schema.decodeUnknownOption(Comparison);

function normalized(comparisons: Iterable<Comparison>): readonly Comparison[] {
  const entries = new Map<string, Comparison>();
  for (const comparison of comparisons) {
    if (
      comparison.threadIds.length < 2 ||
      new Set(comparison.threadIds).size !== comparison.threadIds.length
    )
      continue;
    const key = keyOf(comparison);
    const current = entries.get(key);
    if (current === undefined || current.createdAt <= comparison.createdAt)
      entries.set(key, comparison);
  }
  return [...entries.values()]
    .sort(
      (left, right) =>
        right.createdAt.localeCompare(left.createdAt) || keyOf(left).localeCompare(keyOf(right)),
    )
    .slice(0, MAX_COMPARISONS);
}

export interface ComparisonStorage {
  readonly read: () => string | null;
  readonly write: (value: string) => void;
  readonly subscribe?: (refresh: () => void) => () => void;
  readonly withWriteLock?: (write: () => void) => Promise<void>;
}

/** Persists the newest records from both tabs, scoped by environment. */
export function makeComparisonStore(storage: ComparisonStorage) {
  const listeners = new Set<() => void>();
  let snapshot: readonly Comparison[] = [];
  let lastRead: string | null | undefined;
  let unsubscribe: (() => void) | undefined;

  const readLatest = () => {
    try {
      const raw = storage.read();
      if (raw === lastRead) return false;
      lastRead = raw;
      // Older records are read by value so their original, unscoped keys need no special case.
      const decoded = Option.getOrUndefined(decodeDocument(raw));
      snapshot = normalized(
        Object.values(decoded?.state.comparisons ?? {}).flatMap((value) => {
          const comparison = Option.getOrUndefined(decodeComparison(value));
          return comparison ? [comparison] : [];
        }),
      );
      return true;
    } catch {
      return false;
    }
  };

  const notify = () => {
    for (const listener of listeners) listener();
  };
  const refresh = () => {
    if (readLatest()) notify();
  };

  readLatest();
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      const first = listeners.size === 0;
      listeners.add(listener);
      if (first) {
        unsubscribe = storage.subscribe?.(refresh);
        refresh();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          unsubscribe?.();
          unsubscribe = undefined;
        }
      };
    },
    record: (comparison: Comparison) => {
      if (comparison.threadIds.length < 2) return;
      const save = () => {
        // Merge with the latest persisted entries before pruning, never with a stale tab snapshot.
        readLatest();
        snapshot = normalized([...snapshot, comparison]);
        const encoded = JSON.stringify({
          state: {
            comparisons: Object.fromEntries(snapshot.map((entry) => [keyOf(entry), entry])),
          },
          version: 0,
        });
        try {
          storage.write(encoded);
          lastRead = encoded;
        } catch {
          // Keep this send's comparison in memory on a storage failure.
        }
        notify();
      };
      return storage.withWriteLock ? storage.withWriteLock(save) : save();
    },
  };
}
