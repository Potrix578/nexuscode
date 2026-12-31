import { useGT } from "gt-react";
import { MoonIcon, SunIcon } from "lucide-react";
import { STANDARD_THEME_PREVIEW_COLORS as SHARED_STANDARD_THEME_PREVIEW_COLORS } from "@nexuscode/shared/themePreview";
import { cn } from "../../lib/utils";
import {
  getThemeColorsForMode,
  getThemeModes,
  type ThemeAppearance,
  type ThemeDefinition,
} from "../../themePalette";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

const THEME_PREVIEW_ROLES = [
  "sidebar",
  "canvas",
  "surface",
  "accentSurface",
  "accent",
  "messageSurface",
  "messageAction",
] as const;
type ThemePreviewRole = (typeof THEME_PREVIEW_ROLES)[number];
type ThemeCardPreview = {
  mode: ThemeAppearance;
  colors: Readonly<Record<ThemePreviewRole, string>>;
};
export type ThemeCardDefinition = {
  id: string;
  label: string;
  previews: ReadonlyArray<ThemeCardPreview>;
};
export type ThemeMode = ThemeAppearance | "system";
export type ThemeCardPreviewColors = ThemeCardPreview["colors"];

const STANDARD_THEME_PREVIEW_COLORS: Record<
  ThemeAppearance,
  Readonly<Record<ThemePreviewRole, string>>
> = {
  light: {
    sidebar: "#f4f4f5",
    surface: "#ffffff",
    accentSurface: "#e4e4e7",
    messageSurface: "#e4e4e7",
    ...SHARED_STANDARD_THEME_PREVIEW_COLORS.light,
  },
  dark: {
    sidebar: "#0f0f10",
    surface: "#19191b",
    accentSurface: "#232325",
    messageSurface: "#19191b",
    ...SHARED_STANDARD_THEME_PREVIEW_COLORS.dark,
  },
};

export const STANDARD_THEME_CARDS: ReadonlyArray<ThemeCardDefinition> = [
  {
    id: "default",
    label: "NexusCode",
    previews: (["light", "dark"] as const).map((mode) => ({
      mode,
      colors: STANDARD_THEME_PREVIEW_COLORS[mode],
    })),
  },
];

export function previewColorsOf(
  card: ThemeCardDefinition,
  mode: ThemeAppearance,
): ThemeCardPreviewColors | null {
  return card.previews.find((preview) => preview.mode === mode)?.colors ?? null;
}

export function getThemeCardDefinition(theme: ThemeDefinition): ThemeCardDefinition {
  return {
    id: theme.id,
    label: theme.label,
    previews: getThemeModes(theme).map((mode) => {
      const colors = getThemeColorsForMode(theme, mode) ?? theme.colors;
      return {
        mode,
        colors: {
          sidebar: colors.sidebar,
          canvas: colors.canvas,
          surface: colors.surface,
          accentSurface: colors.accentSurface,
          accent: colors.accent,
          messageSurface: colors.messageSurface,
          messageAction: colors.messageAction,
        },
      };
    }),
  };
}

function swatchBorder(mode: ThemeAppearance): string {
  return mode === "dark" ? "rgb(255 255 255 / 0.10)" : "rgb(0 0 0 / 0.10)";
}

function MiniWorkbenchPreview({
  colors,
  mode,
  compact = false,
}: {
  colors: ThemeCardPreviewColors;
  mode: ThemeAppearance;
  compact?: boolean;
}) {
  const lineColor = mode === "dark" ? "rgb(255 255 255 / 0.16)" : "rgb(0 0 0 / 0.14)";
  const faintLine = mode === "dark" ? "rgb(255 255 255 / 0.08)" : "rgb(0 0 0 / 0.07)";
  return (
    <span
      aria-hidden
      className="flex size-full overflow-hidden rounded-[inherit]"
      style={{ backgroundColor: colors.canvas }}
    >
      {/* Left mini sidebar */}
      <span
        className={cn(
          "flex h-full shrink-0 flex-col gap-1 border-e p-1.5",
          compact ? "w-[30%] p-1" : "w-[28%]",
        )}
        style={{ backgroundColor: colors.sidebar, borderColor: faintLine }}
      >
        <span
          className="h-1 w-3/4 rounded-full"
          style={{ backgroundColor: colors.messageAction, opacity: 0.85 }}
        />
        <span className="h-1 w-full rounded-full" style={{ backgroundColor: lineColor }} />
        <span className="h-1 w-2/3 rounded-full" style={{ backgroundColor: faintLine }} />
      </span>
      {/* Right mini canvas + bottom command dock */}
      <span className="flex min-w-0 flex-1 flex-col justify-between p-1.5">
        <span className="flex flex-col gap-1">
          <span className="h-1 w-3/5 rounded-full" style={{ backgroundColor: lineColor }} />
          <span className="h-1 w-4/5 rounded-full" style={{ backgroundColor: faintLine }} />
        </span>
        <span
          className="flex h-3 w-full items-center justify-between rounded-[3px] border px-1"
          style={{ backgroundColor: colors.surface, borderColor: faintLine }}
        >
          <span className="h-1 w-1/3 rounded-full" style={{ backgroundColor: lineColor }} />
          <span
            className="size-1.5 rounded-[2px]"
            style={{ backgroundColor: colors.messageAction }}
          />
        </span>
      </span>
    </span>
  );
}

export function ThemePreviewCircle({
  colors,
  mode,
  className,
}: {
  colors: ThemeCardPreviewColors;
  mode: ThemeAppearance;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative block size-11 shrink-0 overflow-hidden rounded-md border",
        className,
      )}
      style={{ borderColor: swatchBorder(mode) }}
    >
      <MiniWorkbenchPreview colors={colors} mode={mode} compact />
    </span>
  );
}

export function ThemePreviewCircles({
  label,
  activeModes,
  onSelectMode,
  previews,
}: {
  label: string;
  activeModes: ReadonlyArray<ThemeMode>;
  onSelectMode: (mode: ThemeMode) => void;
  previews: ThemeCardDefinition["previews"];
}) {
  const gt = useGT();
  return (
    <div className="grid grid-cols-2 gap-2 px-3 pt-3">
      {previews.map((preview) => {
        const mode = preview.mode;
        const isPicked = activeModes.includes(mode);
        return (
          <SharedTooltipTrigger
            key={mode}
            render={
              <button
                aria-label={
                  mode === "light"
                    ? gt`Use ${{ label }} light mode`
                    : gt`Use ${{ label }} dark mode`
                }
                aria-pressed={isPicked}
                className={cn(
                  "group/swatch relative flex h-14 w-full cursor-pointer overflow-hidden rounded-md border text-left outline-none transition-[border-color,transform] duration-150 ease-out hover:border-foreground/35 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-ring",
                  previews.length === 1 && "col-span-2",
                  isPicked ? "border-foreground ring-1 ring-foreground/80" : "border-border/80",
                )}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectMode(mode);
                }}
                type="button"
              >
                <MiniWorkbenchPreview colors={preview.colors} mode={mode} />
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute top-1 right-1 flex size-4 items-center justify-center rounded-[4px] border transition-colors",
                    isPicked
                      ? "border-foreground/30 bg-foreground text-background"
                      : "border-border/70 bg-background/85 text-muted-foreground",
                  )}
                >
                  {mode === "light" ? (
                    <SunIcon className="size-2.5" />
                  ) : (
                    <MoonIcon className="size-2.5" />
                  )}
                </span>
              </button>
            }
            label={mode === "light" ? gt`Use for light mode only` : gt`Use for dark mode only`}
          />
        );
      })}
    </div>
  );
}
