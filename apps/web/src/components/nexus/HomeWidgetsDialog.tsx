import type { EnvironmentId } from "@nexuscode/contracts/baseSchemas";
import { T, useMessages } from "gt-react";
import { LayoutGridIcon } from "lucide-react";
import { create } from "zustand";

import { usePrimaryEnvironmentId } from "~/state/environments";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { DialogWindow } from "../DialogWindow";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { HomeWidgetCard } from "./HomeWidgetCard";

const useHomeWidgetsDialogStore = create<{
  open: boolean;
  environmentId: EnvironmentId | null;
}>(() => ({ open: false, environmentId: null }));

export function openHomeWidgetsDialog(environmentId: EnvironmentId | null = null) {
  useHomeWidgetsDialogStore.setState({ open: true, environmentId });
}

export function closeHomeWidgetsDialog() {
  useHomeWidgetsDialogStore.setState({ open: false, environmentId: null });
}

export function HomeWidgetsDialogHost() {
  const open = useHomeWidgetsDialogStore((state) => state.open);
  const environmentId = useHomeWidgetsDialogStore((state) => state.environmentId);
  if (!open) return null;
  return (
    <DialogWindow onWindowClosed={closeHomeWidgetsDialog}>
      <HomeWidgetsDialog requestedEnvironmentId={environmentId} onClose={closeHomeWidgetsDialog} />
    </DialogWindow>
  );
}

function HomeWidgetsDialog({
  requestedEnvironmentId,
  onClose,
}: {
  readonly requestedEnvironmentId: EnvironmentId | null;
  readonly onClose: () => void;
}) {
  const messages = useMessages();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const environmentId = requestedEnvironmentId ?? primaryEnvironmentId;
  const widgetsQuery = useEnvironmentQuery(
    environmentId ? serverEnvironment.homeWidgetsLive({ environmentId, input: {} }) : null,
    messages,
  );
  const widgets = widgetsQuery.data?.widgets ?? [];

  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogPopup className="sm:max-w-xl" data-home-widgets-dialog>
        <DialogHeader>
          <DialogTitle>
            <span className="inline-flex items-center gap-2">
              <LayoutGridIcon className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>
                <T>Home widgets</T>
              </span>
              {widgets.length > 0 ? (
                <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-2xs font-medium text-muted-foreground tabular-nums">
                  {widgets.length}
                </span>
              ) : null}
            </span>
          </DialogTitle>
          <DialogDescription>
            <T>Live metrics, checklists, counters, and quick actions published by your agents.</T>
          </DialogDescription>
        </DialogHeader>

        <DialogPanel className="max-h-120">
          {widgets.length === 0 ? (
            <div
              data-home-widgets-empty
              className="flex flex-col items-center justify-center rounded-xl border border-border/70 bg-card/60 px-6 py-10 text-center"
            >
              <LayoutGridIcon className="size-6 text-muted-foreground" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-medium text-foreground">
                <T>No home widgets yet</T>
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                <T>
                  Ask an agent to publish a status widget, checklist, or counter. Saved widgets sync
                  live here, inline in threads, and on new sessions.
                </T>
              </p>
            </div>
          ) : environmentId ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {widgets.map((widget) => (
                <HomeWidgetCard
                  key={widget.id}
                  environmentId={environmentId}
                  widget={widget}
                  compact
                  onAfterNavigate={onClose}
                />
              ))}
            </div>
          ) : null}
        </DialogPanel>

        <DialogFooter variant="bare">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            <T>Done</T>
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
