import { measureRestingComposerControls } from "./restingComposerControlsMeasurement";
import { observeResize } from "~/lib/observeResize";
import { resolveRestingComposerControlsLayout } from "../composerFooterLayout";
import { useLayoutEffect, useRef, useState } from "react";

function elementInnerWidth(element: HTMLElement): number {
  const rectWidth = element.getBoundingClientRect().width;
  const style = getComputedStyle(element);
  const padding =
    (Number.parseFloat(style.paddingInlineStart) || 0) +
    (Number.parseFloat(style.paddingInlineEnd) || 0);
  const border =
    (Number.parseFloat(style.borderInlineStartWidth) || 0) +
    (Number.parseFloat(style.borderInlineEndWidth) || 0);
  return Math.max(0, rectWidth - padding - border);
}

function elementOuterWidth(element: HTMLElement): number {
  const rectWidth = element.getBoundingClientRect().width;
  if (rectWidth === 0) return 0;
  const style = getComputedStyle(element);
  return (
    rectWidth +
    (Number.parseFloat(style.marginInlineStart) || 0) +
    (Number.parseFloat(style.marginInlineEnd) || 0)
  );
}

function resolveAvailableControlsHostWidth(
  controls: HTMLElement,
  host: HTMLDivElement | null,
  useControlsAsHost: boolean,
): number | null {
  if (!useControlsAsHost) {
    return host === null ? null : elementInnerWidth(host);
  }
  // Expanded footer controls sit inside a flex-1 row alongside siblings (attach button, Smart
  // Router). Measuring controls' own shrink-to-fit clientWidth creates a resize feedback loop
  // where hiding/showing the overflow menu changes hostWidth and causes controls to jitter.
  const parent = controls.parentElement;
  if (!parent) {
    return elementInnerWidth(controls);
  }
  const parentStyle = getComputedStyle(parent);
  const parentGap = Number.parseFloat(parentStyle.columnGap) || 0;
  let siblingsWidth = 0;
  let visibleSiblingCount = 0;
  for (const child of Array.from(parent.children)) {
    if (!(child instanceof HTMLElement) || child === controls) continue;
    const childStyle = getComputedStyle(child);
    if (childStyle.display === "none" || childStyle.position === "absolute") continue;
    const width = elementOuterWidth(child);
    if (width === 0) continue;
    siblingsWidth += width;
    visibleSiblingCount += 1;
  }
  const controlsStyle = getComputedStyle(controls);
  const controlsChrome =
    (Number.parseFloat(controlsStyle.marginInlineStart) || 0) +
    (Number.parseFloat(controlsStyle.marginInlineEnd) || 0) +
    (Number.parseFloat(controlsStyle.paddingInlineStart) || 0) +
    (Number.parseFloat(controlsStyle.paddingInlineEnd) || 0) +
    (Number.parseFloat(controlsStyle.borderInlineStartWidth) || 0) +
    (Number.parseFloat(controlsStyle.borderInlineEndWidth) || 0);
  return Math.max(
    0,
    elementInnerWidth(parent) - siblingsWidth - parentGap * visibleSiblingCount - controlsChrome,
  );
}

export function useRestingComposerControlsLayout(
  host: HTMLDivElement | null,
  useControlsAsHost = false,
) {
  const [controls, setControls] = useState<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const attachControls = (element: HTMLDivElement | null) => {
    controlsRef.current = element;
    setControls(element);
  };
  const [layout, setLayout] = useState<{
    hiddenCount: number;
    iconOnlyCount?: number;
    visible: boolean;
  }>({ hiddenCount: 0, visible: true });

  const measure = () => {
    if (!controls) return;
    const hostWidth = resolveAvailableControlsHostWidth(controls, host, useControlsAsHost);
    if (hostWidth === null) return;

    const measurement = measureRestingComposerControls(controls);
    if (!measurement) return;

    setLayout((current) => {
      const next = resolveRestingComposerControlsLayout({
        ...measurement,
        hostWidth,
        previous: current,
      });
      return next.hiddenCount === current.hiddenCount &&
        next.iconOnlyCount === current.iconOnlyCount &&
        next.visible === current.visible
        ? current
        : next;
    });
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- observes control resize, DOM mutations and font loading to measure which controls fit
  useLayoutEffect(() => {
    const currentHost = useControlsAsHost ? (controls?.parentElement ?? controls) : host;
    if (!currentHost || !controls) return;
    let stopObserving = () => {};
    const observeControls = () => {
      stopObserving();
      const parentSiblings =
        useControlsAsHost && controls.parentElement
          ? Array.from(controls.parentElement.children).filter(
              (child): child is HTMLElement => child instanceof HTMLElement && child !== controls,
            )
          : [];
      stopObserving = observeResize(
        [
          currentHost,
          ...(useControlsAsHost ? parentSiblings : [controls]),
          ...controls.querySelectorAll<HTMLElement>(
            "[data-resting-block], [data-composer-control-label], [data-chat-provider-model-picker-label]",
          ),
        ],
        measure,
      );
      measure();
    };
    observeControls();
    const mutations = new MutationObserver(observeControls);
    mutations.observe(controls, { childList: true, subtree: true, characterData: true });
    const parentMutations =
      useControlsAsHost && controls.parentElement ? new MutationObserver(observeControls) : null;
    if (parentMutations && controls.parentElement) {
      parentMutations.observe(controls.parentElement, { childList: true });
    }
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      stopObserving();
      mutations.disconnect();
      parentMutations?.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [host, controls, useControlsAsHost, measure]);

  return {
    controlsRef,
    attachControls,
    hiddenBlockCount: layout.hiddenCount,
    iconOnlyBlockCount: layout.iconOnlyCount ?? 0,
    controlsVisible: layout.visible,
  };
}
