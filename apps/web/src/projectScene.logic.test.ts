import { describe, expect, it } from "vite-plus/test";

import {
  DEFAULT_PROJECT_SCENE,
  NO_PROJECT_SCENES,
  projectSceneOf,
  withProjectScene,
} from "./projectScene.logic";

describe("project scenes", () => {
  it("shows no background until the project picks one", () => {
    expect(projectSceneOf(NO_PROJECT_SCENES, "local:web")).toEqual(DEFAULT_PROJECT_SCENE);
    expect(projectSceneOf(NO_PROJECT_SCENES, null).scene).toBe("none");
  });

  it("changes one project and leaves the others alone", () => {
    const first = withProjectScene(NO_PROJECT_SCENES, "local:web", { scene: "fog", dim: 70 });
    const both = withProjectScene(first, "local:server", { scene: "stars" });
    expect(projectSceneOf(both, "local:web")).toMatchObject({ scene: "fog", dim: 70 });
    expect(projectSceneOf(both, "local:server")).toMatchObject({ scene: "stars", dim: 50 });
  });

  it("keeps the sliders' values when the background is turned off", () => {
    const on = withProjectScene(NO_PROJECT_SCENES, "local:web", { scene: "hill", blur: 8 });
    const off = withProjectScene(on, "local:web", { scene: "none" });
    expect(projectSceneOf(off, "local:web")).toMatchObject({ scene: "none", blur: 8 });
  });

  it("keeps text readable when stored values are out of range", () => {
    const scenes = { "local:web": { ...DEFAULT_PROJECT_SCENE, dim: 0, blur: 900 } };
    expect(projectSceneOf(scenes, "local:web")).toMatchObject({ dim: 40, blur: 48 });
  });
});
