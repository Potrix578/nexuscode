import { MaximizeIcon, MinimizeIcon } from "lucide-react";
import { useGT } from "gt-react";

import { toggleFocusMode, useFocusModeStore } from "~/focusMode";
import { cn } from "~/lib/utils";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

/** Turns focus mode on, and is the one header control left while it is on. */
export function FocusModeButton({ shortcutLabel }: { readonly shortcutLabel: string | null }) {
  const gt = useGT();
  const active = useFocusModeStore((state) => state.active);
  const label = active ? gt`Leave focus mode` : gt`Focus mode`;
  return (
    <SharedTooltipTrigger
      side="bottom"
      label={shortcutLabel ? `${label} (${shortcutLabel})` : label}
      render={
        <Button
          size="icon-xs"
          variant="ghost-muted"
          aria-label={label}
          data-focus-mode-button
          // Phones have no docked sidebar or panels to hide.
          className={cn("me-1 shrink-0 [-webkit-app-region:no-drag]", !active && "max-md:hidden")}
          onClick={toggleFocusMode}
        />
      }
    >
      {active ? <MinimizeIcon className="size-3.5" /> : <MaximizeIcon className="size-3.5" />}
    </SharedTooltipTrigger>
  );
}
