import { afterEach, expect, it, vi } from "vite-plus/test";

import { saveProjectSceneImage } from "./projectSceneImage";

function pngHeader(width: number, height: number) {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  const header = new DataView(bytes.buffer);
  header.setUint32(16, width);
  header.setUint32(20, height);
  return new Blob([bytes], { type: "image/png" });
}

afterEach(() => vi.unstubAllGlobals());

it.each([
  [8000, 8000],
  [20_000, 32],
])("rejects %s × %s backgrounds before decoding", async (width, height) => {
  const decode = vi.fn();
  vi.stubGlobal("createImageBitmap", decode);
  await expect(saveProjectSceneImage("project", pngHeader(width, height))).rejects.toThrow(
    "dimensions are too large",
  );
  expect(decode).not.toHaveBeenCalled();
});

it("requires a readable header and lets an ordinary image proceed to decoding", async () => {
  const decode = vi.fn().mockRejectedValue(new Error("Decoder called"));
  vi.stubGlobal("createImageBitmap", decode);
  await expect(saveProjectSceneImage("project", new Blob(["unknown"]))).rejects.toThrow(
    "Could not read",
  );
  expect(decode).not.toHaveBeenCalled();
  const image = pngHeader(1600, 900);
  await expect(saveProjectSceneImage("project", image)).rejects.toThrow("Decoder called");
  expect(decode).toHaveBeenCalledWith(image, { imageOrientation: "from-image" });
});
