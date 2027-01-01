import { ImageIcon, ImagePlusIcon } from "lucide-react";
import { T, useGT } from "gt-react";
import { type CSSProperties, useId, useLayoutEffect, useRef, useState } from "react";

import fogUrl from "~/assets/scenes/fog.jpg";
import forestUrl from "~/assets/scenes/forest.jpg";
import hillUrl from "~/assets/scenes/hill.jpg";
import starsUrl from "~/assets/scenes/stars.jpg";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import { cn } from "~/lib/utils";
import {
  type BuiltInSceneId,
  NO_PROJECT_SCENES,
  PROJECT_SCENES_STORAGE_KEY,
  type ProjectScene,
  projectSceneOf,
  ProjectScenes,
  SCENE_BLUR,
  SCENE_DIM,
  withProjectScene,
} from "~/projectScene.logic";
import { saveProjectSceneImage, useProjectSceneImage } from "~/projectSceneImage";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "../ui/popover";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { Switch } from "../ui/switch";

const BUILT_IN_SCENES: Record<BuiltInSceneId, string> = {
  hill: hillUrl,
  stars: starsUrl,
  forest: forestUrl,
  fog: fogUrl,
};

/** Shows the project's background behind the workbench and lets the user change it. */
export function ProjectSceneControl(props: {
  readonly projectKey: string;
  readonly projectTitle: string | null;
  /** A new session shows the image sharp; a conversation blurs it and covers it more. */
  readonly view: "start" | "conversation";
}) {
  const { projectKey, view } = props;
  const gt = useGT();
  const grainLabelId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState(false);
  const [scenes, setScenes] = useLocalStorage(
    PROJECT_SCENES_STORAGE_KEY,
    NO_PROJECT_SCENES,
    ProjectScenes,
  );
  const current = projectSceneOf(scenes, projectKey);
  const ownImageUrl = useProjectSceneImage(projectKey, current.imageRevision);
  const sceneUrl =
    current.scene === "none"
      ? null
      : current.scene === "custom"
        ? ownImageUrl
        : BUILT_IN_SCENES[current.scene];

  const change = (next: Partial<ProjectScene>) =>
    setScenes((stored) => withProjectScene(stored, projectKey, next));

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the image sits behind the sidebar and the panel, which only a root attribute reaches
  useLayoutEffect(() => {
    if (sceneUrl === null) return;
    const root = document.documentElement;
    root.dataset.scene = view;
    root.toggleAttribute("data-scene-grain", current.grain);
    root.style.setProperty("--scene-image", `url("${sceneUrl}")`);
    root.style.setProperty("--scene-dim", `${current.dim}%`);
    root.style.setProperty("--scene-blur", `${current.blur}px`);
    return () => {
      delete root.dataset.scene;
      root.removeAttribute("data-scene-grain");
      for (const name of ["--scene-image", "--scene-dim", "--scene-blur"]) {
        root.style.removeProperty(name);
      }
    };
  }, [sceneUrl, view, current.dim, current.blur, current.grain]);

  const chooseImage = async (file: File | undefined) => {
    if (file === undefined) return;
    setImageError(false);
    try {
      const imageRevision = await saveProjectSceneImage(projectKey, file);
      change({ scene: "custom", imageRevision });
    } catch (error) {
      console.error("[SCENE] Could not save the project background.", error);
      setImageError(true);
    }
  };

  const tiles: ReadonlyArray<{
    readonly id: ProjectScene["scene"];
    readonly label: string;
    readonly url: string | null;
  }> = [
    { id: "none", label: gt({ context: "no background image" })`None`, url: null },
    { id: "hill", label: gt({ context: "background image" })`Hill`, url: hillUrl },
    { id: "stars", label: gt({ context: "background image" })`Stars`, url: starsUrl },
    { id: "forest", label: gt({ context: "background image" })`Forest`, url: forestUrl },
    { id: "fog", label: gt({ context: "background image" })`Fog`, url: fogUrl },
    ...(ownImageUrl === null
      ? []
      : [{ id: "custom" as const, label: gt`Your image`, url: ownImageUrl }]),
  ];

  return (
    <Popover>
      <SharedTooltipTrigger
        side="bottom"
        label={gt`Background`}
        render={
          <PopoverTrigger
            render={
              <Button
                size="icon-xs"
                variant="ghost-muted"
                aria-label={gt`Background`}
                data-project-scene-control
                className="me-1 shrink-0 [-webkit-app-region:no-drag]"
              />
            }
          />
        }
      >
        <ImageIcon className="size-3.5" />
      </SharedTooltipTrigger>
      <PopoverPopup side="bottom" align="end" width="md">
        <PopoverTitle>
          <T>Background</T>
        </PopoverTitle>
        <p className="mt-1.5 truncate text-muted-foreground text-xs">
          {props.projectTitle === null
            ? gt`Only for this project`
            : gt`Only for ${{ project: props.projectTitle }}`}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label={gt`Background`}>
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              aria-pressed={current.scene === tile.id}
              onClick={() => change({ scene: tile.id })}
              className="group/tile grid cursor-pointer gap-1 rounded-md text-left text-muted-foreground text-xs outline-none aria-pressed:text-foreground"
            >
              <span
                className={cn(
                  "h-14 rounded-md border-2 border-transparent bg-muted bg-center bg-cover bg-clip-padding group-hover/tile:border-border group-focus-visible/tile:border-ring group-aria-pressed/tile:border-foreground",
                )}
                style={tile.url === null ? undefined : { backgroundImage: `url("${tile.url}")` }}
              />
              {tile.label}
            </button>
          ))}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={(event) => {
            const input = event.currentTarget;
            void chooseImage(input.files?.[0]);
            // Picking the same file again must fire another change.
            input.value = "";
          }}
        />
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlusIcon />
          {current.imageRevision === undefined ? gt`Use your own image` : gt`Change your image`}
        </Button>
        {imageError ? (
          <p role="alert" className="mt-2 text-destructive text-xs">
            <T>
              That image could not be used. Try a JPEG, PNG, WebP or GIF under 32 MB and 32
              megapixels.
            </T>
          </p>
        ) : null}
        {current.scene === "none" ? null : (
          <div className="mt-3 grid gap-1 text-sm">
            <SceneSlider
              label={gt({ context: "darken the background image" })`Dim`}
              value={current.dim}
              display={`${current.dim}%`}
              range={SCENE_DIM}
              onChange={(dim) => change({ dim })}
            />
            <SceneSlider
              label={gt`Blur`}
              value={current.blur}
              display={`${current.blur}px`}
              range={SCENE_BLUR}
              onChange={(blur) => change({ blur })}
            />
            <div className="flex h-8 items-center justify-between">
              <span id={grainLabelId}>
                <T context="film grain texture over an image">Grain</T>
              </span>
              <Switch
                size="sm"
                aria-labelledby={grainLabelId}
                checked={current.grain}
                onCheckedChange={(grain) => change({ grain })}
              />
            </div>
          </div>
        )}
      </PopoverPopup>
    </Popover>
  );
}

function SceneSlider(props: {
  readonly label: string;
  readonly value: number;
  readonly display: string;
  readonly range: { readonly min: number; readonly max: number; readonly step: number };
  readonly onChange: (value: number) => void;
}) {
  const id = useId();
  const { min, max, step } = props.range;
  const ratio = (props.value - min) / (max - min);
  return (
    <div className="flex h-8 items-center gap-3">
      <label htmlFor={id} className="w-10 shrink-0">
        {props.label}
      </label>
      <input
        id={id}
        type="range"
        className="settings-slider min-w-0 flex-1"
        min={min}
        max={max}
        step={step}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.currentTarget.value))}
        style={
          {
            "--settings-slider-progress": `${ratio * 100}%`,
            "--settings-slider-fill-offset": `${0.5 - ratio}rem`,
          } as CSSProperties
        }
      />
      <output htmlFor={id} className="w-10 shrink-0 text-right text-muted-foreground tabular-nums">
        {props.display}
      </output>
    </div>
  );
}
