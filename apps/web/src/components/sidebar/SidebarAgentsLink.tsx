import { Link } from "@tanstack/react-router";
import { Plural, T, Var } from "gt-react";
import { SquareKanbanIcon } from "lucide-react";

import { useAgentsBoard } from "../agents/useAgentsBoard";
import { useSidebarMobile } from "../ui/sidebar";

/** Opens the agents board, and says how many threads wait on or work for the user. */
export function SidebarAgentsLink() {
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const { lanes } = useAgentsBoard();
  const needsYou = lanes.needsYou.length;
  const working = lanes.working.length;
  const review = lanes.review.length;
  return (
    <Link
      to="/agents"
      data-sidebar-agents
      onClick={() => {
        if (isMobile) setOpenMobile(false);
      }}
      className="flex h-8 not-pointer-fine:h-11 w-full items-center gap-2 rounded-lg px-2.5 text-sidebar-muted-foreground text-sm outline-none transition-colors duration-150 hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-[current=page]:bg-sidebar-row-active aria-[current=page]:text-sidebar-foreground"
    >
      <SquareKanbanIcon className="size-3.5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        <T>Agents</T>
      </span>
      {needsYou > 0 ? (
        <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-2xs text-sidebar-foreground tabular-nums">
          <span aria-hidden className="size-1.5 rounded-full bg-warning" />
          <T>
            <Var>{needsYou}</Var>{" "}
            <Plural n={needsYou} one="needs you">
              need you
            </Plural>
          </T>
        </span>
      ) : working > 0 ? (
        <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-2xs text-sidebar-foreground tabular-nums">
          <span aria-hidden className="size-1.5 rounded-full bg-success" />
          <T>
            <Var>{working}</Var> working
          </T>
        </span>
      ) : review > 0 ? (
        <span className="shrink-0 font-normal text-2xs text-sidebar-muted-foreground tabular-nums">
          <T>
            <Var>{review}</Var> ready
          </T>
        </span>
      ) : null}
    </Link>
  );
}
