import { describe, expect, it } from "vite-plus/test";

import {
  collectThreadTagCounts,
  DEFAULT_NEXUS_PROMPTS,
  filterNexusPromptsForProject,
  formatScratchpadPromptInjection,
  normalizeThreadTag,
  promptTemplateSlug,
} from "./nexusStorage";
import {
  searchSlashCommandItems,
  slashCommandItemsForPromptPosition,
} from "../chat/composerSlashCommandSearch";

describe("nexusStorage helpers", () => {
  it("filters prompts by project scope while preserving global presets", () => {
    const prompts = [
      ...DEFAULT_NEXUS_PROMPTS,
      { id: "p1", title: "Alpha Only", body: "Alpha instructions", projectId: "proj-a" },
      { id: "p2", title: "Beta Only", body: "Beta instructions", projectId: "proj-b" },
    ];

    const allForA = filterNexusPromptsForProject(prompts, "proj-a", "all");
    expect(allForA.map((item) => item.id)).toContain("p1");
    expect(allForA.map((item) => item.id)).toContain("builtin-review");
    expect(allForA.map((item) => item.id)).not.toContain("p2");

    const projectOnlyForA = filterNexusPromptsForProject(prompts, "proj-a", "project");
    expect(projectOnlyForA.map((item) => item.id)).toEqual(["p1"]);
  });

  it("generates clean slugs and formatted scratchpad injections", () => {
    expect(promptTemplateSlug("Rigorous Code Review")).toBe("rigorous-code-review");
    expect(promptTemplateSlug("Root Cause Fix + Test")).toBe("root-cause-fix-test");
    expect(promptTemplateSlug("   ")).toBe("prompt");

    expect(formatScratchpadPromptInjection("NexusCode", "  Keep pure graphite.  ")).toBe(
      "Context notes (NexusCode):\nKeep pure graphite.",
    );
    expect(formatScratchpadPromptInjection(null, "Checklist")).toBe(
      "Context notes (Workspace):\nChecklist",
    );
  });
});

describe("composer slash command search for Prompt Library and Scratchpad", () => {
  const items = [
    {
      id: "slash:model",
      type: "slash-command" as const,
      command: "model" as const,
      label: "/model",
      description: "Switch model",
    },
    {
      id: "slash:notes",
      type: "slash-command" as const,
      command: "notes" as const,
      label: "/notes",
      description: "Insert workspace scratchpad notes into prompt",
    },
    {
      id: "slash:clear",
      type: "slash-command" as const,
      command: "clear" as const,
      label: "/clear",
      description: "Clear session",
    },
    {
      id: "prompt-template:builtin-review",
      type: "prompt-template" as const,
      slug: "rigorous-code-review",
      title: "Rigorous Code Review",
      body: "Review the recent changes for correctness and edge cases.",
      label: "/prompt:rigorous-code-review",
      description: "Rigorous Code Review",
    },
  ];

  it("allows /notes and saved prompts both at prompt start and mid-prompt", () => {
    const midPrompt = slashCommandItemsForPromptPosition(items, false);
    expect(midPrompt.map((item) => item.id)).toEqual([
      "slash:model",
      "slash:notes",
      "prompt-template:builtin-review",
    ]);
  });

  it("matches saved prompts by /prompt prefix, slug, title, or body", () => {
    expect(searchSlashCommandItems(items, "prompt").map((item) => item.id)).toContain(
      "prompt-template:builtin-review",
    );
    expect(searchSlashCommandItems(items, "prompt:rigorous").map((item) => item.id)).toEqual([
      "prompt-template:builtin-review",
    ]);
    expect(searchSlashCommandItems(items, "review").map((item) => item.id)).toEqual([
      "prompt-template:builtin-review",
    ]);
    expect(searchSlashCommandItems(items, "notes").map((item) => item.id)).toEqual(["slash:notes"]);
  });
});

describe("thread tags helpers", () => {
  it("normalizes user-entered thread tags cleanly", () => {
    expect(normalizeThreadTag("  #Bug Fix  ")).toBe("bug-fix");
    expect(normalizeThreadTag("Review_Ready")).toBe("review_ready");
    expect(normalizeThreadTag("###   ")).toBeNull();
    expect(normalizeThreadTag("a".repeat(40))).toHaveLength(24);
  });

  it("aggregates tag counts across visible thread keys sorted by frequency then name", () => {
    const counts = collectThreadTagCounts(["t1", "t2", "t3"], {
      t1: ["review", "bug"],
      t2: ["bug", "urgent"],
      t3: ["feature"],
      hidden: ["bug", "bug-only-hidden"],
    });
    expect(counts).toEqual([
      { tag: "bug", count: 2 },
      { tag: "feature", count: 1 },
      { tag: "review", count: 1 },
      { tag: "urgent", count: 1 },
    ]);
  });
});
