import { scopeThreadRef } from "@nexuscode/client-runtime/environment";
import { EnvironmentId, RunId, ThreadId } from "@nexuscode/contracts/baseSchemas";
import { beforeEach, expect, it } from "vite-plus/test";

import { holdPanelsClosed, leaveFocusMode, toggleFocusMode, useFocusModeStore } from "./focusMode";
import { isRightPanelOpen, useRightPanelStore } from "./rightPanelStore";
import { selectThreadTerminalUiState, useTerminalUiStateStore } from "./terminalUiStateStore";

const ref = scopeThreadRef(EnvironmentId.make("local"), ThreadId.make("thread-focus"));

const terminalOpen = () =>
  selectThreadTerminalUiState(useTerminalUiStateStore.getState().terminalUiStateByThreadKey, ref)
    .terminalOpen;
const isActive = () => useFocusModeStore.getState().active;

beforeEach(() => {
  useFocusModeStore.setState({ active: false });
  useRightPanelStore.getState().close(ref);
  useTerminalUiStateStore.getState().setTerminalOpen(ref, false);
});

it("reports whether leaving changed anything", () => {
  expect(leaveFocusMode()).toBe(false);
  toggleFocusMode();
  expect(leaveFocusMode()).toBe(true);
  expect(isActive()).toBe(false);
});

it("closes the open panels and puts them back", () => {
  useRightPanelStore.getState().open(ref, "diff");
  useTerminalUiStateStore.getState().setTerminalOpen(ref, true);
  toggleFocusMode();

  const release = holdPanelsClosed(ref);
  expect(isRightPanelOpen(ref)).toBe(false);
  expect(terminalOpen()).toBe(false);
  expect(isActive()).toBe(true);

  release();
  expect(isRightPanelOpen(ref)).toBe(true);
  expect(terminalOpen()).toBe(true);
});

it("leaves closed panels closed", () => {
  holdPanelsClosed(ref)();
  expect(isRightPanelOpen(ref)).toBe(false);
  expect(terminalOpen()).toBe(false);
});

it("leaves focus mode when the user opens a panel", () => {
  toggleFocusMode();
  const release = holdPanelsClosed(ref);
  useRightPanelStore.getState().open(ref, "diff");
  expect(isActive()).toBe(false);
  release();
  expect(isRightPanelOpen(ref)).toBe(true);
});

it("keeps a panel an agent opened for when focus mode ends", () => {
  toggleFocusMode();
  const release = holdPanelsClosed(ref);
  const panels = useRightPanelStore.getState();
  panels.openProactive(
    ref,
    { kind: "diff", turnId: RunId.make("run-1") },
    panels.getUserActionRevision(ref),
  );
  expect(isActive()).toBe(true);
  expect(isRightPanelOpen(ref)).toBe(false);
  release();
  expect(isRightPanelOpen(ref)).toBe(true);
});
