import type {
  HomeWidget,
  HomeWidgetApplyEditsInput,
  HomeWidgetTone,
} from "@nexuscode/contracts/homeWidget";

export function clampGaugePercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(1, value)) * 100);
}

export function isSafeHttpsWidgetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveHomeWidgetToneTextClass(tone: HomeWidgetTone | undefined): string {
  switch (tone) {
    case "success":
      return "text-success";
    case "warning":
      return "text-warning";
    case "danger":
      return "text-destructive";
    case "secondary":
      return "text-muted-foreground";
    case "accent":
    case "primary":
    default:
      return "text-foreground";
  }
}

export function resolveHomeWidgetToneFillClass(tone: HomeWidgetTone | undefined): string {
  switch (tone) {
    case "success":
      return "bg-success";
    case "warning":
      return "bg-warning";
    case "danger":
      return "bg-destructive";
    case "secondary":
      return "bg-muted-foreground/60";
    case "accent":
    case "primary":
    default:
      return "bg-foreground/80";
  }
}

export function buildListToggleEdit(
  widget: HomeWidget,
  elementIndex: number,
  itemIndex: number,
): HomeWidgetApplyEditsInput | null {
  const element = widget.elements[elementIndex];
  if (!element || element.type !== "list") return null;
  const item = element.items[itemIndex];
  if (!item) return null;
  return {
    id: widget.id,
    items: [
      {
        element: elementIndex,
        item: itemIndex,
        text: item.text,
        done: !(item.done === true),
      },
    ],
    counters: [],
  };
}

export function buildCounterStepEdit(
  widget: HomeWidget,
  elementIndex: number,
  direction: 1 | -1,
): HomeWidgetApplyEditsInput | null {
  const element = widget.elements[elementIndex];
  if (!element || element.type !== "counter") return null;
  const step = element.step ?? 1;
  return {
    id: widget.id,
    items: [],
    counters: [
      {
        element: elementIndex,
        label: element.label,
        value: element.value + direction * step,
      },
    ],
  };
}
