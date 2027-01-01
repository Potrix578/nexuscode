import { T, useGT } from "gt-react";
import { CheckIcon, HashIcon, PlusIcon, TagIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { create } from "zustand";

import { cn } from "~/lib/utils";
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
import { Input } from "../ui/input";
import {
  normalizeThreadTag,
  PRESET_THREAD_TAGS,
  setNexusThreadTags,
  toggleNexusThreadTag,
  useNexusThreadTags,
  useNexusThreadTagsForThread,
} from "./nexusStorage";

interface ThreadTagsDialogRequest {
  readonly threadKey: string;
  readonly threadTitle: string;
}

const useThreadTagsDialogStore = create<{ request: ThreadTagsDialogRequest | null }>(() => ({
  request: null,
}));

export function openThreadTagsDialog(request: ThreadTagsDialogRequest) {
  useThreadTagsDialogStore.setState({ request });
}

export function closeThreadTagsDialog() {
  useThreadTagsDialogStore.setState({ request: null });
}

export function ThreadTagsDialogHost() {
  const request = useThreadTagsDialogStore((state) => state.request);
  if (!request) return null;
  return (
    <DialogWindow key={request.threadKey} onWindowClosed={closeThreadTagsDialog}>
      <ThreadTagsDialog request={request} onClose={closeThreadTagsDialog} />
    </DialogWindow>
  );
}

function ThreadTagsDialog({
  request,
  onClose,
}: {
  readonly request: ThreadTagsDialogRequest;
  readonly onClose: () => void;
}) {
  const gt = useGT();
  const [draftTag, setDraftTag] = useState("");
  const currentTags = useNexusThreadTagsForThread(request.threadKey);
  const allTagsByThread = useNexusThreadTags();

  const existingCustomTags = new Set<string>();
  for (const list of Object.values(allTagsByThread)) {
    for (const tag of list) {
      if (!(PRESET_THREAD_TAGS as readonly string[]).includes(tag)) {
        existingCustomTags.add(tag);
      }
    }
  }
  const suggestedTags = [
    ...PRESET_THREAD_TAGS,
    ...[...existingCustomTags].toSorted((a, b) => a.localeCompare(b)),
  ];

  const normalizedDraft = normalizeThreadTag(draftTag);

  const handleAddDraftTag = () => {
    if (!normalizedDraft) return;
    if (!currentTags.includes(normalizedDraft)) {
      setNexusThreadTags(request.threadKey, [...currentTags, normalizedDraft]);
    }
    setDraftTag("");
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPopup className="sm:max-w-md" data-thread-tags-dialog>
        <DialogHeader>
          <DialogTitle>
            <span className="inline-flex items-center gap-2">
              <TagIcon className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>
                <T>Thread tags</T>
              </span>
            </span>
          </DialogTitle>
          <DialogDescription>
            <span className="block truncate">{request.threadTitle}</span>
          </DialogDescription>
        </DialogHeader>

        <DialogPanel>
          <div className="space-y-4">
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                handleAddDraftTag();
              }}
            >
              <Input
                aria-label={gt`Add a tag`}
                placeholder={gt`Add custom tag (e.g. api, release)...`}
                value={draftTag}
                onChange={(event) => setDraftTag(event.target.value)}
                size="sm"
                autoFocus
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={normalizedDraft === null || currentTags.includes(normalizedDraft)}
              >
                <PlusIcon className="size-3.5" aria-hidden="true" />
                <span>
                  <T>Add</T>
                </span>
              </Button>
            </form>

            {currentTags.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-2xs font-medium text-muted-foreground">
                  <T>Assigned</T>
                </p>
                <div className="flex flex-wrap gap-1.5" data-thread-tags-assigned>
                  {currentTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-label={gt`Remove tag ${{ tag }}`}
                      onClick={() => toggleNexusThreadTag(request.threadKey, tag)}
                      className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-border bg-secondary px-2 font-mono text-2xs text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                    >
                      <HashIcon className="size-2.5 text-muted-foreground" aria-hidden="true" />
                      <span>{tag}</span>
                      <XIcon className="ml-0.5 size-3 text-muted-foreground" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <p className="text-2xs font-medium text-muted-foreground">
                <T>Quick tags</T>
              </p>
              <div className="flex flex-wrap gap-1.5" data-thread-tags-suggestions>
                {suggestedTags.map((tag) => {
                  const active = currentTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleNexusThreadTag(request.threadKey, tag)}
                      className={cn(
                        "inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border px-2 font-mono text-2xs transition-colors",
                        active
                          ? "border-foreground/25 bg-accent text-foreground"
                          : "border-border/70 bg-card/60 text-muted-foreground hover:border-border hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      {active ? (
                        <CheckIcon className="size-2.5 text-success" aria-hidden="true" />
                      ) : (
                        <HashIcon className="size-2.5 opacity-60" aria-hidden="true" />
                      )}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </DialogPanel>

        <DialogFooter variant="bare" className="sm:justify-between">
          {currentTags.length > 0 ? (
            <Button
              type="button"
              variant="ghost-muted"
              size="sm"
              onClick={() => setNexusThreadTags(request.threadKey, [])}
            >
              <T>Clear all</T>
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            <T>Done</T>
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
