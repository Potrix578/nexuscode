import { ProviderDriverKind, ProviderInstanceId } from "@nexuscode/contracts/providerInstance";
import type { ServerProvider } from "@nexuscode/contracts/server";
import { defaultRoutingWeights } from "@nexuscode/client-runtime/smart-router";
import { describe, expect, it } from "vite-plus/test";

import { deriveProviderInstanceEntries } from "../../providerInstances";
import { collectRoutingCandidates, makeSmartRoutingPlan } from "./smartRouting";

const now = Date.parse("2026-01-01T10:00:00Z");
const codex = ProviderInstanceId.make("codex");
const claude = ProviderInstanceId.make("claudeAgent");
const opencode = ProviderInstanceId.make("opencode");

function model(slug: string) {
  return { slug, name: slug, isCustom: false, capabilities: null };
}

function provider(
  instanceId: ProviderInstanceId,
  models: ServerProvider["models"],
): ServerProvider {
  return {
    instanceId,
    driver: ProviderDriverKind.make(instanceId),
    displayName: instanceId,
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-01-01T10:00:00Z",
    models,
    slashCommands: [],
    skills: [],
  };
}

const codexSnapshot = provider(codex, [model("gpt-6-astra"), model("gpt-6-luna")]);
const claudeSnapshot = provider(claude, [model("claude-sonnet")]);
const openCodeSnapshot = provider(opencode, [model("google/gemini-flash")]);
const all = [codexSnapshot, claudeSnapshot, openCodeSnapshot];

function collect(
  liveProviders: readonly ServerProvider[],
  lockedInstanceId: ProviderInstanceId | null = null,
) {
  return collectRoutingCandidates({
    entries: deriveProviderInstanceEntries(all),
    options: new Map(all.map((snapshot) => [snapshot.instanceId, snapshot.models])),
    liveProviders,
    lockedInstanceId,
    canSelectModel: () => true,
    now,
  });
}

describe("Smart Router live catalogue", () => {
  it("routes only to models still listed and signed in on this environment", () => {
    const candidates = collect([
      { ...codexSnapshot, models: [model("gpt-6-luna")] },
      { ...claudeSnapshot, auth: { status: "unauthenticated" } },
    ]);
    expect(candidates.map(({ slug, excluded }) => [slug, excluded])).toEqual([
      ["gpt-6-astra", "unavailable"],
      ["gpt-6-luna", undefined],
      ["claude-sonnet", "unavailable"],
      ["google/gemini-flash", "unavailable"],
    ]);
  });

  it("falls back across providers when the preferred account is out of quota", () => {
    const candidates = collect([
      {
        ...codexSnapshot,
        usageLimits: {
          checkedAt: "2026-01-01T10:00:00Z",
          windows: [
            {
              id: "primary",
              kind: "session",
              label: "Session",
              usedPercent: 100,
              resetsAt: "2026-01-01T11:00:00Z",
            },
          ],
        },
      },
      claudeSnapshot,
      openCodeSnapshot,
    ]);
    const plan = makeSmartRoutingPlan({
      candidates,
      manual: { instanceId: codex, model: "gpt-6-astra" },
      mode: "quality",
      weights: defaultRoutingWeights,
      prompt: "Review the architecture",
      contextItems: 0,
      contextChars: 0,
    });
    expect(plan.selected?.candidate.instanceId).toBe(claude);
    expect(plan.skippedProviders).toEqual([{ name: codex, reason: "quota" }]);
  });

  it("keeps existing sessions with their provider instance and excludes unavailable backends", () => {
    const candidates = collect(
      [
        ...all.slice(0, 2),
        {
          ...openCodeSnapshot,
          models: [{ ...model("google/gemini-flash"), subProvider: "google" }],
          subProviders: [{ name: "google", unavailableReason: "Signed out" }],
        },
      ],
      codex,
    );
    expect(candidates.find(({ instanceId }) => instanceId === claude)?.excluded).toBe("restricted");
    expect(candidates.find(({ instanceId }) => instanceId === opencode)?.excluded).toBe(
      "unavailable",
    );
    expect(candidates.filter(({ excluded }) => !excluded).map(({ slug }) => slug)).toEqual([
      "gpt-6-astra",
      "gpt-6-luna",
    ]);
  });

  it("routes within Claude Code and OpenCode catalogs and falls back cleanly when models are quota-limited", () => {
    const richClaude = provider(claude, [
      model("claude-opus-4-6"),
      model("claude-sonnet-4-6"),
      model("claude-haiku-4-5"),
    ]);
    const richOpenCode = provider(opencode, [
      model("deepseek/deepseek-r1"),
      model("google/gemini-2.5-flash"),
      model("qwen/qwen3-coder"),
    ]);
    const richAll = [codexSnapshot, richClaude, richOpenCode];

    // Claude Code locked session: picks Opus for complex review, Haiku for fast simple prompt
    const claudeLocked = collectRoutingCandidates({
      entries: deriveProviderInstanceEntries(richAll),
      options: new Map(richAll.map((s) => [s.instanceId, s.models])),
      liveProviders: richAll,
      lockedInstanceId: claude,
      canSelectModel: () => true,
      now,
    });
    const claudeComplex = makeSmartRoutingPlan({
      candidates: claudeLocked,
      manual: { instanceId: claude, model: "claude-sonnet-4-6" },
      mode: "auto",
      weights: defaultRoutingWeights,
      prompt: "Audit security and concurrency across the codebase",
      contextItems: 0,
      contextChars: 0,
    });
    expect(claudeComplex.selected?.candidate.slug).toBe("claude-opus-4-6");

    const claudeSimple = makeSmartRoutingPlan({
      candidates: claudeLocked,
      manual: { instanceId: claude, model: "claude-sonnet-4-6" },
      mode: "fast",
      weights: defaultRoutingWeights,
      prompt: "What does this flag do?",
      contextItems: 0,
      contextChars: 0,
    });
    expect(claudeSimple.selected?.candidate.slug).toBe("claude-haiku-4-5");

    // OpenCode fallback when Codex & Claude are unavailable
    const openCodeOnly = collectRoutingCandidates({
      entries: deriveProviderInstanceEntries(richAll),
      options: new Map(richAll.map((s) => [s.instanceId, s.models])),
      liveProviders: [
        { ...codexSnapshot, auth: { status: "unauthenticated" } },
        { ...richClaude, status: "error" },
        richOpenCode,
      ],
      lockedInstanceId: null,
      canSelectModel: () => true,
      now,
    });
    const openCodePlan = makeSmartRoutingPlan({
      candidates: openCodeOnly,
      manual: { instanceId: codex, model: "gpt-6-luna" },
      mode: "quality",
      weights: defaultRoutingWeights,
      prompt: "Plan the database migration architecture",
      contextItems: 0,
      contextChars: 0,
    });
    expect(openCodePlan.selected?.candidate.instanceId).toBe(opencode);
    expect(openCodePlan.selected?.candidate.slug).toBe("deepseek/deepseek-r1");
    expect(openCodePlan.skippedProviders).toEqual([
      { name: codex, reason: "unavailable" },
      { name: claude, reason: "unavailable" },
    ]);
  });
});
