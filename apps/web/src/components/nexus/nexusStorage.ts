import { useSyncExternalStore } from "react";

export interface NexusPromptTemplate {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly projectId: string | null;
  readonly builtIn?: boolean;
}

export interface NexusScratchpadEntry {
  readonly text: string;
  readonly updatedAt: string;
}

const PROMPT_LIBRARY_KEY = "nexuscode:prompt-library:v1";
const SCRATCHPAD_KEY = "nexuscode:scratchpad:v1";
const THREAD_TAGS_KEY = "nexuscode:thread-tags:v1";

export const PRESET_THREAD_TAGS = [
  "bug",
  "feature",
  "review",
  "refactor",
  "blocked",
  "urgent",
] as const;

const EMPTY_TAGS: readonly string[] = [];

// oxlint-disable t3code/no-untranslated-copy -- persisted user-editable prompt templates and injected LLM context text
export const DEFAULT_NEXUS_PROMPTS: readonly NexusPromptTemplate[] = [
  {
    id: "builtin-review",
    title: "Rigorous Code Review",
    body: "Review the recent changes for correctness, edge cases, performance regressions, and security issues. List concrete findings with file paths and line numbers before suggesting fixes.",
    projectId: null,
    builtIn: true,
  },
  {
    id: "builtin-refactor",
    title: "Minimal Safe Refactor",
    body: "Refactor the target code for clarity and maintainability with the smallest possible diff. Preserve all existing public behavior and verify with the relevant typecheck and tests.",
    projectId: null,
    builtIn: true,
  },
  {
    id: "builtin-audit",
    title: "Security & Trust Audit",
    body: "Audit this area for auth boundary bugs, injection risks, path traversal, privilege escalation, and unsafe input handling. Cite exact file paths and reproduction steps for each finding.",
    projectId: null,
    builtIn: true,
  },
  {
    id: "builtin-fix-test",
    title: "Root Cause Fix + Test",
    body: "Diagnose the root cause before editing. Implement the minimal fix and add a focused regression test that fails before the fix and passes after.",
    projectId: null,
    builtIn: true,
  },
];
// oxlint-enable t3code/no-untranslated-copy

type Listener = () => void;
const promptListeners = new Set<Listener>();
const scratchpadListeners = new Set<Listener>();
const threadTagListeners = new Set<Listener>();

let cachedPromptsRaw: string | null | undefined;
let cachedPrompts: readonly NexusPromptTemplate[] = DEFAULT_NEXUS_PROMPTS;

let cachedScratchpadsRaw: string | null | undefined;
let cachedScratchpads: Readonly<Record<string, NexusScratchpadEntry>> = {};

let cachedThreadTagsRaw: string | null | undefined;
let cachedThreadTags: Readonly<Record<string, readonly string[]>> = {};

function emit(listeners: Set<Listener>) {
  for (const listener of listeners) listener();
}

function readPromptsSnapshot(): readonly NexusPromptTemplate[] {
  if (typeof window === "undefined") return DEFAULT_NEXUS_PROMPTS;
  try {
    const raw = window.localStorage.getItem(PROMPT_LIBRARY_KEY);
    if (raw === cachedPromptsRaw) return cachedPrompts;
    cachedPromptsRaw = raw;
    if (!raw) {
      cachedPrompts = DEFAULT_NEXUS_PROMPTS;
      return cachedPrompts;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedPrompts = DEFAULT_NEXUS_PROMPTS;
      return cachedPrompts;
    }
    const valid = parsed.filter(
      (item): item is NexusPromptTemplate =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { id?: unknown }).id === "string" &&
        typeof (item as { title?: unknown }).title === "string" &&
        typeof (item as { body?: unknown }).body === "string",
    );
    cachedPrompts = valid;
    return cachedPrompts;
  } catch {
    return DEFAULT_NEXUS_PROMPTS;
  }
}

function writePrompts(next: readonly NexusPromptTemplate[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(PROMPT_LIBRARY_KEY, serialized);
  } catch {
    return;
  }
  cachedPromptsRaw = serialized;
  cachedPrompts = next;
  emit(promptListeners);
}

export function useNexusPrompts(): readonly NexusPromptTemplate[] {
  return useSyncExternalStore(
    (listener) => {
      promptListeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === PROMPT_LIBRARY_KEY) {
          cachedPromptsRaw = undefined;
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        promptListeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    readPromptsSnapshot,
    () => DEFAULT_NEXUS_PROMPTS,
  );
}

export function saveNexusPrompt(input: {
  readonly id?: string;
  readonly title: string;
  readonly body: string;
  readonly projectId: string | null;
}) {
  const current = readPromptsSnapshot();
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title || !body) return;
  if (input.id) {
    const updated = current.map((item) =>
      item.id === input.id
        ? { ...item, title, body, projectId: input.projectId, builtIn: false }
        : item,
    );
    writePrompts(updated);
    return;
  }
  const id = `prompt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  writePrompts([{ id, title, body, projectId: input.projectId }, ...current]);
}

export function deleteNexusPrompt(id: string) {
  const current = readPromptsSnapshot();
  writePrompts(current.filter((item) => item.id !== id));
}

export function resetDefaultNexusPrompts() {
  const current = readPromptsSnapshot();
  const existingIds = new Set(current.map((item) => item.id));
  const missingDefaults = DEFAULT_NEXUS_PROMPTS.filter((item) => !existingIds.has(item.id));
  writePrompts([...current, ...missingDefaults]);
}

function readScratchpadsSnapshot(): Readonly<Record<string, NexusScratchpadEntry>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SCRATCHPAD_KEY);
    if (raw === cachedScratchpadsRaw) return cachedScratchpads;
    cachedScratchpadsRaw = raw;
    if (!raw) {
      cachedScratchpads = {};
      return cachedScratchpads;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      cachedScratchpads = {};
      return cachedScratchpads;
    }
    cachedScratchpads = parsed as Readonly<Record<string, NexusScratchpadEntry>>;
    return cachedScratchpads;
  } catch {
    return {};
  }
}

export function scratchpadKeyForProject(projectId: string | null): string {
  return projectId ? `project:${projectId}` : "global";
}

export function filterNexusPromptsForProject(
  prompts: readonly NexusPromptTemplate[],
  projectId: string | null,
  scope: "all" | "project" = "all",
): readonly NexusPromptTemplate[] {
  const effectiveScope = projectId ? scope : "all";
  return prompts.filter((item) => {
    if (effectiveScope === "project" && item.projectId !== projectId) return false;
    if (item.projectId !== null && item.projectId !== projectId) return false;
    return true;
  });
}

export function promptTemplateSlug(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "prompt";
}

export function formatScratchpadPromptInjection(projectTitle: string | null, text: string): string {
  // oxlint-disable-next-line t3code/no-untranslated-copy -- injected prompt context prefix
  return `Context notes (${projectTitle ?? "Workspace"}):\n${text.trim()}`;
}

export function useNexusScratchpad(projectId: string | null): NexusScratchpadEntry {
  const key = scratchpadKeyForProject(projectId);
  const all = useSyncExternalStore(
    (listener) => {
      scratchpadListeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === SCRATCHPAD_KEY) {
          cachedScratchpadsRaw = undefined;
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        scratchpadListeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    readScratchpadsSnapshot,
    () => ({}) as Readonly<Record<string, NexusScratchpadEntry>>,
  );
  return all[key] ?? { text: "", updatedAt: "" };
}

export function writeNexusScratchpad(projectId: string | null, text: string) {
  if (typeof window === "undefined") return;
  const key = scratchpadKeyForProject(projectId);
  const current = readScratchpadsSnapshot();
  const next: Record<string, NexusScratchpadEntry> = { ...current };
  if (text.length === 0) {
    delete next[key];
  } else {
    next[key] = { text, updatedAt: new Date().toISOString() };
  }
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(SCRATCHPAD_KEY, serialized);
  } catch {
    return;
  }
  cachedScratchpadsRaw = serialized;
  cachedScratchpads = next;
  emit(scratchpadListeners);
}

const MAX_THREAD_TAG_LENGTH = 24;
const MAX_TAGS_PER_THREAD = 8;

export function normalizeThreadTag(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^#+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_THREAD_TAG_LENGTH)
    .replace(/-+$/g, "");
  return cleaned.length > 0 ? cleaned : null;
}

function readThreadTagsSnapshot(): Readonly<Record<string, readonly string[]>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(THREAD_TAGS_KEY);
    if (raw === cachedThreadTagsRaw) return cachedThreadTags;
    cachedThreadTagsRaw = raw;
    if (!raw) {
      cachedThreadTags = {};
      return cachedThreadTags;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      cachedThreadTags = {};
      return cachedThreadTags;
    }
    const next: Record<string, readonly string[]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!Array.isArray(value)) continue;
      const tags: string[] = [];
      for (const item of value) {
        if (typeof item !== "string") continue;
        const normalized = normalizeThreadTag(item);
        if (normalized && !tags.includes(normalized)) tags.push(normalized);
        if (tags.length >= MAX_TAGS_PER_THREAD) break;
      }
      if (tags.length > 0) next[key] = tags;
    }
    cachedThreadTags = next;
    return cachedThreadTags;
  } catch {
    return {};
  }
}

function writeThreadTags(next: Readonly<Record<string, readonly string[]>>) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(THREAD_TAGS_KEY, serialized);
  } catch {
    return;
  }
  cachedThreadTagsRaw = serialized;
  cachedThreadTags = next;
  emit(threadTagListeners);
}

export function useNexusThreadTags(): Readonly<Record<string, readonly string[]>> {
  return useSyncExternalStore(
    (listener) => {
      threadTagListeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === THREAD_TAGS_KEY) {
          cachedThreadTagsRaw = undefined;
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        threadTagListeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    readThreadTagsSnapshot,
    () => ({}) as Readonly<Record<string, readonly string[]>>,
  );
}

export function useNexusThreadTagsForThread(threadKey: string): readonly string[] {
  const all = useNexusThreadTags();
  return all[threadKey] ?? EMPTY_TAGS;
}

export function setNexusThreadTags(threadKey: string, rawTags: readonly string[]) {
  const normalized: string[] = [];
  for (const raw of rawTags) {
    const tag = normalizeThreadTag(raw);
    if (tag && !normalized.includes(tag)) normalized.push(tag);
    if (normalized.length >= MAX_TAGS_PER_THREAD) break;
  }
  const current = readThreadTagsSnapshot();
  const next: Record<string, readonly string[]> = { ...current };
  if (normalized.length === 0) {
    delete next[threadKey];
  } else {
    next[threadKey] = normalized;
  }
  writeThreadTags(next);
}

export function toggleNexusThreadTag(threadKey: string, rawTag: string) {
  const tag = normalizeThreadTag(rawTag);
  if (!tag) return;
  const current = readThreadTagsSnapshot()[threadKey] ?? EMPTY_TAGS;
  if (current.includes(tag)) {
    setNexusThreadTags(
      threadKey,
      current.filter((entry) => entry !== tag),
    );
  } else {
    setNexusThreadTags(threadKey, [...current, tag]);
  }
}

export interface ThreadTagCount {
  readonly tag: string;
  readonly count: number;
}

export function collectThreadTagCounts(
  threadKeys: Iterable<string>,
  tagsByThread: Readonly<Record<string, readonly string[]>>,
): readonly ThreadTagCount[] {
  const counts = new Map<string, number>();
  for (const key of threadKeys) {
    const tags = tagsByThread[key];
    if (!tags) continue;
    for (const tag of tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .toSorted((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
