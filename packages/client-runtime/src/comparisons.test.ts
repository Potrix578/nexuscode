import { EnvironmentId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import * as DateTime from "effect/DateTime";
import { expect, it } from "vite-plus/test";

import {
  comparisonSearch,
  findThreadComparison,
  makeComparisonStore,
  resolveComparison,
  type Comparison,
} from "./comparisons.ts";

const local = EnvironmentId.make("env-a");
const copy = EnvironmentId.make("env-b");

function comparison(index: number, environmentId = local): Comparison {
  return {
    title: `Comparison ${index}`,
    environmentId,
    threadIds: [ThreadId.make(`thread-${index}`), ThreadId.make(`alternative-${index}`)],
    createdAt: DateTime.formatIso(DateTime.makeUnsafe(1_775_779_200_000 + index * 60_000)),
  };
}

it("keeps copied thread IDs separate and uses the environment from a shared link", () => {
  let value: string | null = null;
  const store = makeComparisonStore({
    read: () => value,
    write: (raw) => {
      value = raw;
    },
  });
  const first = comparison(0);
  const second = { ...comparison(0, copy), title: "Copied comparison" };
  store.record(first);
  store.record(second);
  const records = store.getSnapshot();
  expect(records).toHaveLength(2);
  expect(
    findThreadComparison(records, { environmentId: local, threadId: first.threadIds[1]! }),
  ).toEqual(first);
  expect(resolveComparison(records, first.threadIds[0]!, comparisonSearch(first))?.saved).toEqual(
    first,
  );
  expect(resolveComparison(records, second.threadIds[0]!, comparisonSearch(second))?.saved).toEqual(
    second,
  );
  expect(resolveComparison(records, first.threadIds[0]!, {})).toBeUndefined();
});

it("allows shared links to open without treating their listed threads as saved", () => {
  const saved = comparison(0);
  const shared = comparison(0, copy);
  const resolved = resolveComparison([saved], shared.threadIds[0]!, comparisonSearch(shared));
  expect(resolved).toEqual({ members: { environmentId: copy, threadIds: shared.threadIds } });
  expect(resolveComparison([saved], saved.threadIds[0]!, comparisonSearch(saved))?.saved).toEqual(
    saved,
  );
  expect(
    resolveComparison([saved], saved.threadIds[0]!, {
      environment: local,
      threads: [saved.threadIds[0]!, ThreadId.make("different-thread")],
    })?.members.threadIds,
  ).toEqual(saved.threadIds);
});

it("reads legacy unscoped records and limits persisted entries when tabs take turns writing", () => {
  const legacy = comparison(0);
  let value = JSON.stringify({
    state: { comparisons: { [legacy.threadIds[0]!]: legacy } },
    version: 0,
  });
  const storage = {
    read: () => value,
    write: (raw: string) => {
      value = raw;
    },
  };
  const firstTab = makeComparisonStore(storage);
  const secondTab = makeComparisonStore(storage);
  expect(firstTab.getSnapshot()).toEqual([legacy]);

  firstTab.record({ ...legacy, threadIds: [legacy.threadIds[0]!] });
  expect(firstTab.getSnapshot()).toEqual([legacy]);
  for (let index = 1; index <= 60; index += 1) {
    (index % 2 === 0 ? firstTab : secondTab).record(comparison(index));
  }
  const persisted = Object.values(JSON.parse(value).state.comparisons);
  expect(persisted).toHaveLength(50);
  expect(makeComparisonStore(storage).getSnapshot()).toEqual(
    Array.from({ length: 50 }, (_, index) => comparison(60 - index)),
  );
});
