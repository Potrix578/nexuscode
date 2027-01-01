import { describe, expect, it } from "vite-plus/test";

import {
  classifyRoutingTask,
  defaultRoutingWeights,
  rankRoutingModels,
  type RoutingCandidate,
  type SmartRouterMode,
} from "./smartRouter.ts";

const candidate = (
  slug: string,
  instanceId: string,
  extra?: Partial<RoutingCandidate>,
): RoutingCandidate => ({
  slug,
  instanceId,
  driver: instanceId,
  modelName: slug,
  providerName: instanceId,
  defaultModel: false,
  legacy: false,
  quotaUsed: null,
  ...extra,
});

const fast = candidate("haiku", "claude", { quotaUsed: 97 });
const efficient = candidate("gpt-mini", "codex");
const balanced = candidate("codex", "codex");
const strongest = candidate("opus", "claude");
const candidates = [fast, efficient, balanced, strongest];

function rank(mode: SmartRouterMode, prompt: string, available = candidates) {
  return rankRoutingModels({
    candidates: available,
    selected: { slug: fast.slug, instanceId: fast.instanceId },
    mode,
    custom: { quality: 10, speed: 1, efficiency: 1 },
    task: classifyRoutingTask({ prompt, contextChars: 0, contextItems: 0 }),
  });
}

describe("Nexus Smart Router", () => {
  it.each([
    ["What does this do?", "question", "simple"],
    ["Corrige a falha no carregamento", "debugging", "moderate"],
    ["Planeia a arquitetura para a migração", "planning", "complex"],
    ["Audit the project for security issues", "review", "complex"],
    ["Implement the empty state", "implementation", "moderate"],
  ] as const)("classifies %s", (prompt, kind, complexity) => {
    expect(classifyRoutingTask({ prompt, contextChars: 0, contextItems: 0 })).toEqual({
      kind,
      complexity,
      context: "light",
    });
  });

  it("weighs context independently of intent", () => {
    expect(
      classifyRoutingTask({ prompt: "Check this", contextChars: 15_000, contextItems: 1 }),
    ).toEqual({ context: "heavy", kind: "question", complexity: "complex" });
  });

  it.each([
    ["auto", "What is JSON?", efficient],
    ["auto", "Audit concurrency in the codebase", strongest],
    ["fast", "What is JSON?", efficient],
    ["eco", "Make this concise", efficient],
    ["quality", "What is JSON?", strongest],
    ["custom", "What is JSON?", strongest],
  ] as const)("selects the expected eligible model in %s", (mode, prompt, winner) => {
    expect(rank(mode, prompt)[0]?.candidate).toBe(winner);
  });

  it("falls back to available models and returns nothing if all are blocked", () => {
    const down = { ...strongest, excluded: "unavailable" as const };
    const exhausted = { ...balanced, excluded: "quota" as const };
    const restricted = candidate("some/pro", "opencode", { excluded: "restricted" });
    expect(
      rank("quality", "Audit access", [down, exhausted, restricted, efficient])[0]?.candidate,
    ).toBe(efficient);
    expect(rank("auto", "Help", [down, exhausted, restricted])).toEqual([]);
  });

  it("keeps the existing model on a score tie and treats unknown models conservatively", () => {
    const other = candidate("small", "opencode", { quotaUsed: fast.quotaUsed });
    const unknown = candidate("alias", "codex");
    const ranked = rankRoutingModels({
      candidates: [unknown, other, fast],
      mode: "fast",
      custom: defaultRoutingWeights,
      selected: { instanceId: fast.instanceId, slug: fast.slug },
      task: { context: "light", kind: "question", complexity: "simple" },
    });
    expect(ranked.map(({ candidate }) => candidate)).toEqual([fast, other, unknown]);
    expect(ranked[2]?.tier).toBe("unclassified");
  });

  it("classifies real Claude Code, Codex, and OpenCode reasoning and lightweight models accurately", () => {
    const claudeOpus = candidate("claude-opus-4-6", "claudeAgent");
    const claudeSonnet = candidate("claude-sonnet-4-6", "claudeAgent");
    const claudeHaiku = candidate("claude-haiku-4-5", "claudeAgent");
    const openCodeR1 = candidate("deepseek/deepseek-r1", "opencode");
    const openCodeO3 = candidate("openai/o3", "opencode");
    const openCodeO4Mini = candidate("openai/o4-mini", "opencode");
    const openCodeCoder = candidate("qwen/qwen3-coder", "opencode");

    const catalog = [
      claudeOpus,
      claudeSonnet,
      claudeHaiku,
      openCodeR1,
      openCodeO3,
      openCodeO4Mini,
      openCodeCoder,
    ];

    const qualityRanked = rank("quality", "Audit concurrency across the codebase", catalog);
    expect(qualityRanked.slice(0, 3).map(({ tier }) => tier)).toEqual([
      "advanced",
      "advanced",
      "advanced",
    ]);

    const fastRanked = rank("fast", "What is this?", catalog);
    expect(fastRanked.slice(0, 2).map(({ tier }) => tier)).toEqual(["lightweight", "lightweight"]);
    expect(fastRanked.find(({ candidate: c }) => c === openCodeO4Mini)?.tier).toBe("lightweight");
    expect(fastRanked.find(({ candidate: c }) => c === openCodeCoder)?.tier).toBe("balanced");
  });
});
