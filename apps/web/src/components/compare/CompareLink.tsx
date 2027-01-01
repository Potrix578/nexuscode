import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import { Link } from "@tanstack/react-router";
import { T } from "gt-react";
import { Columns3Icon } from "lucide-react";

import { comparisonSearch, findComparisonId, useComparisonStore } from "~/comparisonStore";
import { cn } from "~/lib/utils";
import { useVisibleThreadShells } from "~/state/entities";
import { selectComparisonThreads } from "./compare.logic";

/** Links a thread to the others its send started, while at least one of them is still listed. */
export function CompareLink(props: {
  readonly threadRef: ScopedThreadRef;
  readonly className?: string;
}) {
  const comparisonId = useComparisonStore((state) =>
    findComparisonId(state.comparisons, props.threadRef),
  );
  return comparisonId === null ? null : (
    <ListedCompareLink comparisonId={comparisonId} className={props.className} />
  );
}

function ListedCompareLink(props: {
  readonly comparisonId: string;
  readonly className: string | undefined;
}) {
  const comparison = useComparisonStore((state) => state.comparisons[props.comparisonId]);
  const threads = selectComparisonThreads(comparison, useVisibleThreadShells());
  if (!comparison || threads.length < 2) return null;
  return (
    <Link
      to="/compare/$comparisonId"
      params={{ comparisonId: props.comparisonId }}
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
