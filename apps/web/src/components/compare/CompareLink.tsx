import {
  comparisonSearch,
  findThreadComparison,
  type Comparison,
} from "@nexuscode/client-runtime/comparisons";
import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import { Link } from "@tanstack/react-router";
import { T } from "gt-react";
import { Columns3Icon } from "lucide-react";

import { useComparisons } from "~/comparisonStore";
import { cn } from "~/lib/utils";
import { useVisibleThreadShells } from "~/state/entities";
import { selectComparisonThreads } from "./compare.logic";

/** Links a thread to the others its send started, while at least one of them is still listed. */
export function CompareLink(props: {
  readonly threadRef: ScopedThreadRef;
  readonly className?: string;
}) {
  const comparison = findThreadComparison(useComparisons(), props.threadRef);
  return comparison === undefined ? null : (
    <ListedCompareLink comparison={comparison} className={props.className} />
  );
}

function ListedCompareLink(props: {
  readonly comparison: Comparison;
  readonly className: string | undefined;
}) {
  const { comparison } = props;
  const comparisonId = comparison.threadIds[0];
  const threads = selectComparisonThreads(comparison, useVisibleThreadShells());
  if (comparisonId === undefined || threads.length < 2) return null;
  return (
    <Link
      to="/compare/$comparisonId"
      params={{ comparisonId }}
      search={comparisonSearch(comparison)}
      data-compare-link
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-md border border-border/70 bg-card/70 px-1.5 text-muted-foreground text-xs outline-none transition-colors hover:border-border hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        props.className,
      )}
    >
      <Columns3Icon aria-hidden className="size-3" />
      <T>Compare</T>
    </Link>
  );
}
