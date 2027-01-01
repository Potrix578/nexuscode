import type { EnvironmentId } from "@nexuscode/contracts/baseSchemas";
import { T, useMessages } from "gt-react";
import { LayoutGridIcon } from "lucide-react";
import { useId } from "react";

import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { HomeWidgetCard } from "./HomeWidgetCard";

/** Agent-authored live widgets shown under the new-session composer when any exist. */
export function DraftHeroHomeWidgets({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const headingId = useId();
  const messages = useMessages();
  const widgetsQuery = useEnvironmentQuery(
    serverEnvironment.homeWidgetsLive({ environmentId, input: {} }),
    messages,
  );
  const widgets = widgetsQuery.data?.widgets ?? [];
  if (widgets.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="mb-6 w-full" data-draft-home-widgets>
      <div className="flex items-center justify-between px-4 pb-2.5">
        <h2
          id={headingId}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <LayoutGridIcon className="size-3.5" aria-hidden="true" />
          <T>Widgets</T>
        </h2>
        <span className="font-mono text-2xs text-muted-foreground tabular-nums">
          {widgets.length}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {widgets.map((widget) => (
          <HomeWidgetCard key={widget.id} environmentId={environmentId} widget={widget} compact />
        ))}
      </div>
    </section>
  );
}
