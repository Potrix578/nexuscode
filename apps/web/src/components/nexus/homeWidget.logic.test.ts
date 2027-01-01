import { HomeWidgetId, IsoDateTime } from "@nexuscode/contracts/baseSchemas";
import type { HomeWidget } from "@nexuscode/contracts/homeWidget";
import { describe, expect, it } from "vite-plus/test";

import {
  buildCounterStepEdit,
  buildListToggleEdit,
  clampGaugePercent,
  isSafeHttpsWidgetUrl,
} from "./homeWidget.logic";

const SAMPLE_WIDGET: HomeWidget = {
  id: HomeWidgetId.make("widget-release-checks"),
  title: "Release Checklist",
  elements: [
    { type: "text", text: "v0.1.22", style: "metric", tone: "primary" },
    { type: "gauge", label: "Test coverage", value: 0.874, tone: "success" },
    {
      type: "list",
      toggleable: true,
      items: [
        { text: "Typecheck web", done: true },
        { text: "Verify Windows installer", done: false, detail: "x64" },
      ],
    },
    { type: "counter", label: "Open blockers", value: 2, step: 1, tone: "warning" },
  ],
  createdAt: IsoDateTime.make("2027-01-01T10:00:00.000Z"),
  updatedAt: IsoDateTime.make("2027-01-01T10:05:00.000Z"),
};

describe("homeWidget.logic", () => {
  it("clamps gauge values to integer percentages", () => {
    expect(clampGaugePercent(0.874)).toBe(87);
    expect(clampGaugePercent(-0.4)).toBe(0);
    expect(clampGaugePercent(1.9)).toBe(100);
    expect(clampGaugePercent(Number.NaN)).toBe(0);
  });

  it("allows only https URLs for widget buttons", () => {
    expect(isSafeHttpsWidgetUrl("https://github.com/Potrix578/nexuscode")).toBe(true);
    expect(isSafeHttpsWidgetUrl("http://example.com")).toBe(false);
    expect(isSafeHttpsWidgetUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpsWidgetUrl("not a url")).toBe(false);
  });

  it("builds list toggle edits against the matching element and item", () => {
    expect(buildListToggleEdit(SAMPLE_WIDGET, 2, 1)).toEqual({
      id: SAMPLE_WIDGET.id,
      items: [
        {
          element: 2,
          item: 1,
          text: "Verify Windows installer",
          done: true,
        },
      ],
      counters: [],
    });
    expect(buildListToggleEdit(SAMPLE_WIDGET, 2, 0)?.items[0]?.done).toBe(false);
    expect(buildListToggleEdit(SAMPLE_WIDGET, 0, 0)).toBeNull();
  });

  it("builds counter increment and decrement edits using element step", () => {
    expect(buildCounterStepEdit(SAMPLE_WIDGET, 3, 1)).toEqual({
      id: SAMPLE_WIDGET.id,
      items: [],
      counters: [{ element: 3, label: "Open blockers", value: 3 }],
    });
    expect(buildCounterStepEdit(SAMPLE_WIDGET, 3, -1)).toEqual({
      id: SAMPLE_WIDGET.id,
      items: [],
      counters: [{ element: 3, label: "Open blockers", value: 1 }],
    });
    expect(buildCounterStepEdit(SAMPLE_WIDGET, 1, 1)).toBeNull();
  });
});
