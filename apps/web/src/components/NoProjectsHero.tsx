import { workspaceAreaProps } from "../lib/workspaceFocus";
import { T, useGT } from "gt-react";
import { ArrowUpRightIcon, FolderPlusIcon, MessageSquareDashedIcon } from "lucide-react";

import { openCommandPalette } from "../commandPaletteBus";
import { isElectron } from "../env";
import { useScratchProject } from "../hooks/useScratchProject";
import { usePrimaryEnvironmentId } from "../state/environments";
import { NexusMark } from "./NexusBrand";
import { Button } from "./ui/button";
import { SidebarInset } from "./ui/sidebar";
import { WorkspacePageHeader } from "./WorkspacePageHeader";

export function NoProjectsHero() {
  const gt = useGT();
  const contentArea = workspaceAreaProps("home", 1, gt`Home`);
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const { scratchEnvironmentId, startScratchThread } = useScratchProject();
  const scratchTargetEnvironmentId = scratchEnvironmentId(primaryEnvironmentId);

  return (
    <SidebarInset
      {...contentArea}
      role="main"
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background">
        {/* The desktop window only moves where CSS opts in, so keep a titlebar strip. */}
        {isElectron ? <WorkspacePageHeader electron /> : null}
        <div className="@container/home min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-[74rem] items-center px-5 py-8 sm:px-10">
            <section
              className="grid w-full overflow-hidden rounded-2xl border border-border bg-card @2xl/home:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
              aria-labelledby="nexus-workspace-title"
            >
              <div className="flex flex-col items-start justify-center px-6 py-10 sm:px-10 @2xl/home:min-h-[24rem] @4xl/home:px-12">
                <NexusMark className="mb-6 size-10 rounded-lg @2xl/home:hidden" />
                <h1
                  id="nexus-workspace-title"
                  className="max-w-[14ch] text-balance text-[clamp(1.85rem,3.6vw,3.25rem)] leading-[1.08] font-medium tracking-[-0.03em]"
                >
                  <T>What should we work on?</T>
                </h1>
                <p className="mt-4 max-w-[32ch] text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {scratchTargetEnvironmentId === null
                    ? gt`Add a project to start your first thread.`
                    : gt`Add a project, or start without one.`}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-2.5">
                  <Button size="touch" onClick={() => openCommandPalette({ open: "add-project" })}>
                    <FolderPlusIcon className="size-4" />
                    <T>Add project</T>
                    <ArrowUpRightIcon aria-hidden className="size-3.5 opacity-70" />
                  </Button>
                  {scratchTargetEnvironmentId === null ? null : (
                    <Button
                      size="touch"
                      variant="outline"
                      onClick={() => void startScratchThread(scratchTargetEnvironmentId)}
                    >
                      <MessageSquareDashedIcon className="size-4" />
                      <T>Start without a project</T>
                    </Button>
                  )}
                </div>
              </div>
              <div
                className="nexus-home-mark hidden place-items-center border-l border-border @2xl/home:grid"
                aria-hidden="true"
              >
                <span className="nexus-home-mark-frame">
                  <NexusMark className="w-full max-w-24" />
                </span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </SidebarInset>
  );
}
