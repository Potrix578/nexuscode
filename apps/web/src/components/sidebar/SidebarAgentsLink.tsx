import { Link } from "@tanstack/react-router";
import { Plural, T, Var } from "gt-react";
import { SquareKanbanIcon } from "lucide-react";

import { useAgentsBoard } from "../agents/useAgentsBoard";
import { useSidebarMobile } from "../ui/sidebar";

/** Opens the agents board, and says how many threads wait on the user. */
export function SidebarAgentsLink() {
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const needsYou = useAgentsBoard().lanes.needsYou.length;
  return (
    <Link
      to="/agents"
      data-sidebar-agents
      onClick={() => {
        if (isMobile) setOpenMobile(false);
      }}
      className="flex h-8 not-pointer-fine:h-11 w-full items-center gap-2 rounded-full px-2.5 text-sidebar-muted-foreground text-sm outline-none transition-colors duration-150 hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-[current=page]:bg-sidebar-row-active aria-[current=page]:text-sidebar-foreground"
    >
      <SquareKanbanIcon className="size-3.5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        <T>Agents</T>
      </span>
      {needsYou > 0 ? (
        <span className="shrink-0 font-medium text-2xs text-sidebar-foreground tabular-nums">
          <T>
            <Var>{needsYou}</Var>{" "}
            <Plural n={needsYou} one="needs you">
              need you
            </Plural>
          </T>
        </span>
      ) : null}
    </Link>
  );
}
