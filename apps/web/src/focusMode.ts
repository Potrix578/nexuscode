import { scopedThreadKey } from "@nexuscode/client-runtime/environment";
import type { ScopedThreadRef } from "@nexuscode/contracts/environment";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect } from "react";
import { create } from "zustand";

import { ESCAPE_LAYER_SELECTOR } from "./components/chat/composerFocusRedirect";
import { isEditableFocused } from "./lib/editableFocus";
import {
  isRightPanelOpen,
  selectThreadPanelOpen,
  selectThreadRightPanelState,
  useRightPanelStore,
} from "./rightPanelStore";
import { type CommandHandler, registerCommands } from "./shortcuts/dispatcher";
import { selectThreadTerminalUiState, useTerminalUiStateStore } from "./terminalUiStateStore";
import { resolveThreadRouteTarget } from "./threadRoutes";

/** Not saved: the app always opens with its sidebar and panels. */
export const useFocusModeStore = create<{ readonly active: boolean }>(() => ({ active: false }));

export function toggleFocusMode(): void {
  useFocusModeStore.setState((state) => ({ active: !state.active }));
}

/** Returns whether focus mode was on, so a key that left it does nothing else. */
export function leaveFocusMode(): boolean {
  const { active } = useFocusModeStore.getState();
  if (active) useFocusModeStore.setState({ active: false });
  return active;
}

function isTerminalOpen(ref: ScopedThreadRef): boolean {
  return selectThreadTerminalUiState(
    useTerminalUiStateStore.getState().terminalUiStateByThreadKey,
    ref,
  ).terminalOpen;
}

/**
 * Closes the thread's side panel and terminal until the returned function runs. Opening either
 * one, such as by clicking a file in a message, leaves focus mode so the panel can show.
 */
export function holdPanelsClosed(ref: ScopedThreadRef): () => void {
  const threadKey = scopedThreadKey(ref);
  let restorePanel = isRightPanelOpen(ref);
  const restoreTerminal = isTerminalOpen(ref);
  if (restorePanel) useRightPanelStore.getState().close(ref);
  if (restoreTerminal) useTerminalUiStateStore.getState().setTerminalOpen(ref, false);

  const unsubscribePanel = useRightPanelStore.subscribe((state, previous) => {
    if (!selectThreadRightPanelState(state.byThreadKey, ref).isOpen) return;
    if (selectThreadRightPanelState(previous.byThreadKey, ref).isOpen) return;
    const openedByUser =
      state.userActionRevisionByThreadKey[threadKey] !==
      previous.userActionRevisionByThreadKey[threadKey];
    if (openedByUser) {
      leaveFocusMode();
      return;
    }
    // An agent opened it, so it waits until focus mode ends.
    restorePanel = true;
    state.close(ref);
  });
  const unsubscribeTerminal = useTerminalUiStateStore.subscribe(() => {
    if (isTerminalOpen(ref)) leaveFocusMode();
  });
  return () => {
    unsubscribePanel();
    unsubscribeTerminal();
    if (restorePanel) useRightPanelStore.getState().show(ref);
    if (restoreTerminal) useTerminalUiStateStore.getState().setTerminalOpen(ref, true);
  };
}

const claim = (event: KeyboardEvent) => {
  event.preventDefault();
  event.stopPropagation();
};

const isSidebarOpen = () =>
  document.querySelector('[data-slot="sidebar-wrapper"]')?.getAttribute("data-sidebar-state") ===
  "expanded";

/** A shortcut for something focus mode hides shows it, rather than closing it unseen. */
const revealCommand =
  (isOpen: () => boolean): CommandHandler =>
  (event) => {
    leaveFocusMode();
    if (!isOpen()) return false;
    claim(event);
  };

/** Runs focus mode for the main window's open chat. */
export function useFocusMode(input: {
  readonly enabled: boolean;
  readonly threadRef: ScopedThreadRef | null;
}): void {
  const { enabled, threadRef } = input;
  const router = useRouter();
  const active = useFocusModeStore((state) => state.active) && enabled;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the sidebar sits outside the chat, so only a root attribute reaches it
  useLayoutEffect(() => {
    if (!active) return;
    document.documentElement.toggleAttribute("data-focus-mode", true);
    return () => document.documentElement.removeAttribute("data-focus-mode");
  }, [active]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- holds the open thread's panels closed in their stores while focus mode is on
  useLayoutEffect(() => {
    if (!active || threadRef === null) return;
    const release = holdPanelsClosed(threadRef);
    // A reload skips the cleanup, and the panel stores are saved.
    window.addEventListener("pagehide", release, { once: true });
    return () => {
      window.removeEventListener("pagehide", release);
      release();
    };
  }, [active, threadRef]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- registers the window's focus mode shortcuts
  useEffect(() => {
    if (!enabled) return;
    const disposers = [
      registerCommands(
        {
          "focusMode.toggle": (event) => {
            claim(event);
            if (!event.repeat) toggleFocusMode();
          },
        },
        { capture: true, when: () => document.querySelector(ESCAPE_LAYER_SELECTOR) === null },
      ),
      // Leaving the chat for another page ends focus mode; opening another thread keeps it.
      () => {
        if (!resolveThreadRouteTarget(router.state.matches.at(-1)?.params ?? {})) leaveFocusMode();
      },
    ];
    return () => {
      for (const dispose of disposers) dispose();
    };
  }, [enabled, router]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- registers shortcuts that exist only while focus mode is on
  useEffect(() => {
    if (!active) return;
    const disposers = [
      registerCommands(
        {
          "sidebar.toggle": revealCommand(isSidebarOpen),
          "threadPanel.toggle": revealCommand(() =>
            selectThreadPanelOpen(
              useRightPanelStore.getState().threadPanelVisibilityByThreadKey,
              threadRef,
              "inline",
            ),
          ),
        },
        { capture: true },
      ),
      registerCommands(
        {},
        {
          observe: (event, consumed) => {
            if (consumed || event.key !== "Escape" || event.repeat || event.isComposing) return;
            if (document.querySelector(`${ESCAPE_LAYER_SELECTOR},[data-thread-find-bar]`)) return;
            const inComposer =
              event.target instanceof Element &&
              event.target.closest("[data-chat-composer-surface]") !== null;
            if (isEditableFocused(event.target) && !inComposer) return;
            event.preventDefault();
            leaveFocusMode();
          },
        },
      ),
    ];
    return () => {
      for (const dispose of disposers) dispose();
    };
  }, [active, threadRef]);
}
