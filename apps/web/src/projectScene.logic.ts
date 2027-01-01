import * as Schema from "effect/Schema";

export const PROJECT_SCENES_STORAGE_KEY = "nexuscode:project-scenes:v1";

export const SCENE_DIM = { min: 40, max: 85, step: 5, initial: 50 } as const;
export const SCENE_BLUR = { min: 0, max: 48, step: 4, initial: 24 } as const;

export const BuiltInSceneId = Schema.Literals(["hill", "stars", "forest", "fog"]);
export type BuiltInSceneId = typeof BuiltInSceneId.Type;

export const ProjectScene = Schema.Struct({
  scene: Schema.Union([BuiltInSceneId, Schema.Literals(["none", "custom"])]),
  /** Percent of the image covered by the theme's own surface color. */
  dim: Schema.Number,
  /** Blur behind a conversation, in pixels. A new session shows the image sharp. */
  blur: Schema.Number,
  grain: Schema.Boolean,
  /** Changes with each saved image, so every window reloads it. */
  imageRevision: Schema.optionalKey(Schema.String),
});
export type ProjectScene = typeof ProjectScene.Type;

export const ProjectScenes = Schema.Record(Schema.String, ProjectScene);
export type ProjectScenes = typeof ProjectScenes.Type;

export const NO_PROJECT_SCENES: ProjectScenes = {};

export const DEFAULT_PROJECT_SCENE: ProjectScene = {
  scene: "none",
  dim: SCENE_DIM.initial,
  blur: SCENE_BLUR.initial,
  grain: false,
};

const clamp = (value: number, range: { readonly min: number; readonly max: number }) =>
  Math.min(range.max, Math.max(range.min, value));

export function projectSceneOf(scenes: ProjectScenes, projectKey: string | null): ProjectScene {
  const stored = projectKey === null ? undefined : scenes[projectKey];
  if (stored === undefined) return DEFAULT_PROJECT_SCENE;
  return { ...stored, dim: clamp(stored.dim, SCENE_DIM), blur: clamp(stored.blur, SCENE_BLUR) };
}

export function withProjectScene(
  scenes: ProjectScenes,
  projectKey: string,
  change: Partial<ProjectScene>,
): ProjectScenes {
  return { ...scenes, [projectKey]: { ...projectSceneOf(scenes, projectKey), ...change } };
}
