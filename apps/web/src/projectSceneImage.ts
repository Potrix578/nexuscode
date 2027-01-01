import {
  IMAGE_DIMENSIONS_HEADER_BYTES,
  readImageDimensions,
} from "@nexuscode/shared/imageDimensions";
import { useSyncExternalStore } from "react";

import { createCanvas, encodeCanvasOnThisThread, readImageColorSpace } from "./lib/imageCanvas";
import { randomUUID } from "./lib/utils";

const DATABASE_NAME = "nexuscode:project-scenes";
const STORE_NAME = "images";
const MAX_EDGE = 2560;
const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
const MAX_SOURCE_EDGE = 16_384;
const MAX_SOURCE_PIXELS = 32_000_000;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.addEventListener("upgradeneeded", () => {
      request.result.createObjectStore(STORE_NAME);
    });
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
  });
}

async function withStore<A>(
  mode: IDBTransactionMode,
  use: (store: IDBObjectStore) => IDBRequest<A>,
): Promise<A> {
  const db = await openDatabase();
  try {
    return await new Promise<A>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = use(transaction.objectStore(STORE_NAME));
      transaction.addEventListener("complete", () => resolve(request.result));
      transaction.addEventListener("abort", () => reject(transaction.error));
    });
  } finally {
    db.close();
  }
}

/** Redraws the image no larger than a window needs, which also drops its metadata. */
async function prepareImage(file: Blob): Promise<Blob> {
  // The compressed size alone says little about the memory a decoded image needs.
  if (file.size > MAX_SOURCE_BYTES) throw new Error("Project background file is too large.");
  const source = readImageDimensions(
    new Uint8Array(await file.slice(0, IMAGE_DIMENSIONS_HEADER_BYTES).arrayBuffer()),
  );
  if (source === null) throw new Error("Could not read the project background dimensions.");
  if (
    Math.max(source.width, source.height) > MAX_SOURCE_EDGE ||
    source.width * source.height > MAX_SOURCE_PIXELS
  ) {
    throw new Error("Project background dimensions are too large.");
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const colorSpace = await readImageColorSpace(file);
    const target = createCanvas(width, height, colorSpace);
    if (target === null) throw new Error("Canvas is unavailable.");
    target.context.drawImage(bitmap, 0, 0, width, height);
    const image =
      (await encodeCanvasOnThisThread(target.canvas, colorSpace, 0.86, "image/webp")) ??
      (await encodeCanvasOnThisThread(target.canvas, colorSpace, 0.86, "image/jpeg"));
    if (image === null) throw new Error("The image could not be encoded.");
    return image;
  } finally {
    bitmap.close();
  }
}

/** Stores the image in this browser profile and returns its revision. Rejects unreadable files. */
export async function saveProjectSceneImage(projectKey: string, file: Blob): Promise<string> {
  const image = await prepareImage(file);
  await withStore("readwrite", (store) => store.put(image, projectKey));
  return randomUUID();
}

interface LoadedImage {
  readonly revision: string;
  url: string | null;
}

const loaded = new Map<string, LoadedImage>();
const listeners = new Set<() => void>();

function load(projectKey: string, revision: string): void {
  const previous = loaded.get(projectKey);
  if (previous?.revision === revision) return;
  const entry: LoadedImage = { revision, url: null };
  loaded.set(projectKey, entry);
  withStore<unknown>("readonly", (store) => store.get(projectKey)).then(
    (image) => {
      if (loaded.get(projectKey) !== entry || !(image instanceof Blob)) return;
      entry.url = URL.createObjectURL(image);
      if (previous?.url) URL.revokeObjectURL(previous.url);
      for (const listener of listeners) listener();
    },
    (error: unknown) => {
      console.error("[SCENE] Could not read the project background.", error);
      if (loaded.get(projectKey) === entry) loaded.delete(projectKey);
    },
  );
}

/** A URL for the project's own image, or null while it loads or when there is none. */
export function useProjectSceneImage(
  projectKey: string | null,
  revision: string | undefined,
): string | null {
  const subscribe = (onChange: () => void) => {
    listeners.add(onChange);
    if (projectKey !== null && revision !== undefined) load(projectKey, revision);
    return () => listeners.delete(onChange);
  };
  const getSnapshot = () => {
    const entry = projectKey === null ? undefined : loaded.get(projectKey);
    return entry !== undefined && entry.revision === revision ? entry.url : null;
  };
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
