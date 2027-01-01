export const smartRouterModes = ["auto", "fast", "eco", "quality", "custom"] as const;
export type SmartRouterMode = (typeof smartRouterModes)[number];

export type RoutingWeights = Readonly<{ quality: number; speed: number; efficiency: number }>;
export const defaultRoutingWeights: RoutingWeights = { quality: 5, speed: 3, efficiency: 2 };

export interface RoutingTask {
  readonly kind: "review" | "planning" | "debugging" | "implementation" | "question";
  readonly complexity: "simple" | "moderate" | "complex";
  readonly context: "light" | "moderate" | "heavy";
}

export interface RoutingCandidate {
  readonly instanceId: string;
  readonly driver: string;
  readonly slug: string;
  readonly modelName: string;
  readonly providerName: string;
  readonly legacy: boolean;
  readonly defaultModel: boolean;
  readonly quotaUsed: number | null;
  readonly excluded?: "unavailable" | "quota" | "restricted";
}

type ModelTier = "lightweight" | "balanced" | "advanced" | "unclassified";
export interface RoutingScore {
  readonly candidate: RoutingCandidate;
  readonly score: number;
  readonly tier: ModelTier;
  readonly quality: number;
  readonly speed: number;
  readonly efficiency: number;
  readonly context: number;
}

const REVIEW = /\b(review|audit|security|revis[aã]o|audita\w*|seguran[çc]a)\b/i;
const PLANNING =
  /\b(plan|architecture|architect|migration|design|arquitetura|migra[çc][aã]o|planea\w*|redesign)\b/i;
const DEBUGGING = /\b(debug|bug|regression|crash|erro|error|falha|regress[aã]o|depura\w*)\b/i;
const IMPLEMENTATION =
  /\b(implement\w*|add|create|build|refactor\w*|fix|adiciona\w*|cria\w*|corrig\w*)\b/i;
const COMPLEX =
  /\b(codebase|concurren\w*|race condition|multi[- ]file|cross[- ]platform|data loss|multi[- ]step|concorr[êe]ncia|v[aá]rios ficheiros)\b/i;

export function classifyRoutingTask(input: {
  readonly prompt: string;
  readonly contextItems: number;
  readonly contextChars: number;
}): RoutingTask {
  // The tail often contains pasted logs. Use the lead to infer intent and all input for context.
  const intent = input.prompt.trim().slice(0, 900);
  const kind = REVIEW.test(intent)
    ? "review"
    : PLANNING.test(intent)
      ? "planning"
      : DEBUGGING.test(intent)
        ? "debugging"
        : IMPLEMENTATION.test(intent)
          ? "implementation"
          : "question";
  const contextSize = input.prompt.length + input.contextChars;
  const context =
    contextSize >= 10_000 || input.contextItems >= 5
      ? "heavy"
      : contextSize >= 1_800 || input.contextItems > 0
        ? "moderate"
        : "light";
  const complexity =
    context === "heavy" || COMPLEX.test(intent) || kind === "planning" || kind === "review"
      ? "complex"
      : kind !== "question" || context === "moderate" || intent.length > 250
        ? "moderate"
        : "simple";
  return { kind, complexity, context };
}

const tierScores = {
  lightweight: { quality: 56, speed: 94, efficiency: 94, context: 52 },
  balanced: { quality: 77, speed: 71, efficiency: 70, context: 74 },
  advanced: { quality: 95, speed: 46, efficiency: 43, context: 88 },
  unclassified: { quality: 63, speed: 62, efficiency: 62, context: 58 },
} satisfies Record<ModelTier, Omit<RoutingScore, "candidate" | "score" | "tier">>;

function inferTier(candidate: RoutingCandidate): ModelTier {
  const model = candidate.slug.toLowerCase().split("/").at(-1) ?? "";
  const tokens = model.split(/[^a-z0-9]+/);
  // The current Codex catalogue uses named families. Luna is also the app's
  // default for short background text generation. These are ranking priors only.
  if (candidate.driver === "codex" && model.startsWith("gpt-")) {
    if (tokens.includes("luna")) return "lightweight";
    if (tokens.includes("astra")) return "advanced";
  }
  if (
    tokens.some((token) =>
      ["haiku", "mini", "nano", "flash", "lite", "small", "fast"].includes(token),
    )
  ) {
    return "lightweight";
  }
  if (
    tokens.some((token) =>
      ["opus", "pro", "max", "large", "xhigh", "o1", "o3", "r1", "reasoner", "thinking"].includes(
        token,
      ),
    )
  ) {
    return "advanced";
  }
  return tokens.some((token) => ["sonnet", "codex", "gpt", "coder"].includes(token))
    ? "balanced"
    : "unclassified";
}

function weightForTask(
  mode: SmartRouterMode,
  task: RoutingTask,
  custom: RoutingWeights,
): RoutingWeights {
  switch (mode) {
    case "fast":
      return { quality: 1, speed: 7, efficiency: 2 };
    case "eco":
      return { quality: 1, speed: 2, efficiency: 7 };
    case "quality":
      return { quality: 9, speed: 1, efficiency: 0 };
    case "custom":
      return custom;
    case "auto":
      if (task.complexity === "complex") return { quality: 8, speed: 1, efficiency: 1 };
      if (task.complexity === "simple") return { quality: 2, speed: 4, efficiency: 4 };
      return defaultRoutingWeights;
  }
}

export function rankRoutingModels(input: {
  readonly candidates: readonly RoutingCandidate[];
  readonly selected: { readonly instanceId: string; readonly slug: string };
  readonly mode: SmartRouterMode;
  readonly task: RoutingTask;
  readonly custom: RoutingWeights;
}): RoutingScore[] {
  const weights = weightForTask(input.mode, input.task, input.custom);
  const contextWeight =
    input.task.context === "heavy" ? 5 : input.task.context === "moderate" ? 2 : 0;
  const total = weights.quality + weights.speed + weights.efficiency + contextWeight;
  const sameModel = (candidate: RoutingCandidate) =>
    candidate.instanceId === input.selected.instanceId && candidate.slug === input.selected.slug;

  return input.candidates
    .flatMap((candidate) => {
      if (candidate.excluded) return [];
      const tier = inferTier(candidate);
      const base = tierScores[tier];
      const codingBonus =
        input.task.kind !== "question" && /(?:codex|coder)/i.test(candidate.slug) ? 5 : 0;
      const quality = Math.min(100, base.quality + codingBonus);
      // Unknown quota is neutral. As a reported allowance runs low, Eco favours an account with room.
      const pressure = Math.max(0, (candidate.quotaUsed ?? 0) - 70);
      const efficiency = Math.max(0, base.efficiency - pressure);
      const weighted =
        quality * weights.quality +
        base.speed * weights.speed +
        efficiency * weights.efficiency +
        base.context * contextWeight;
      const score = Math.max(
        0,
        Math.round(weighted / Math.max(1, total) - (candidate.legacy ? 8 : 0)),
      );
      return [
        { candidate, tier, score, quality, speed: base.speed, efficiency, context: base.context },
      ];
    })
    .sort(
      (left, right) =>
        right.score - left.score ||
        Number(sameModel(right.candidate)) - Number(sameModel(left.candidate)) ||
        Number(right.candidate.defaultModel) - Number(left.candidate.defaultModel) ||
        left.candidate.instanceId.localeCompare(right.candidate.instanceId) ||
        left.candidate.slug.localeCompare(right.candidate.slug),
    );
}
