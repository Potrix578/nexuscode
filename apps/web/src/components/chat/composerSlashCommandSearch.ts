import { foldSearchText } from "@nexuscode/shared/path";
import {
  insertRankedSearchResult,
  normalizeSearchQuery,
  scoreQueryMatch,
} from "@nexuscode/shared/searchRanking";

import type { ComposerCommandItem } from "./ComposerCommandMenu";
import { scoreProviderSkill } from "../../providerSkillSearch";

type SlashSearchItem = Extract<
  ComposerCommandItem,
  { type: "slash-command" | "provider-slash-command" | "skill" | "prompt-template" }
>;

/** Only skills, saved prompts, /notes, the model picker and /secret work inside a message. */
export function slashCommandItemsForPromptPosition(
  items: ReadonlyArray<SlashSearchItem>,
  isAtPromptStart: boolean,
): SlashSearchItem[] {
  if (isAtPromptStart) {
    return [...items];
  }
  return items.filter(
    (item) =>
      item.type === "skill" ||
      item.type === "prompt-template" ||
      (item.type === "slash-command" &&
        (item.command === "model" || item.command === "secret" || item.command === "notes")),
  );
}

function scoreSlashCommandItem(item: SlashSearchItem, query: string): number | null {
  if (item.type === "skill") {
    if (query === "skill") {
      return 0;
    }
    const skillQuery = query.startsWith("skill:") ? query.slice("skill:".length) : query;
    const skillScore = skillQuery ? scoreProviderSkill(item.skill, skillQuery) : 0;
    if (skillScore !== null) {
      return skillScore;
    }
    return "skill".startsWith(query) ? Number.MAX_SAFE_INTEGER : null;
  }

  if (item.type === "prompt-template") {
    const commandQuery = foldSearchText(query);
    if (commandQuery === "prompt" || commandQuery === "prompts") {
      return 10;
    }
    const stripped = commandQuery.startsWith("prompt:")
      ? commandQuery.slice("prompt:".length)
      : commandQuery;
    if (!stripped) return 10;
    const scores = [
      scoreQueryMatch({
        value: foldSearchText(item.slug),
        query: stripped,
        exactBase: 1,
        prefixBase: 3,
        boundaryBase: 5,
        includesBase: 8,
        fuzzyBase: 90,
        boundaryMarkers: ["-", "_"],
      }),
      scoreQueryMatch({
        value: foldSearchText(item.title),
        query: stripped,
        exactBase: 2,
        prefixBase: 4,
        boundaryBase: 6,
        includesBase: 10,
        fuzzyBase: 100,
      }),
      scoreQueryMatch({
        value: foldSearchText(item.body),
        query: stripped,
        exactBase: 24,
        prefixBase: 26,
        boundaryBase: 28,
        includesBase: 32,
      }),
    ].filter((score): score is number => score !== null);
    if (scores.length > 0) return Math.min(...scores);
    return "prompt".startsWith(commandQuery) ? 40 : null;
  }

  const name = item.type === "slash-command" ? item.command : item.command.name;
  const isExactName = name.normalize("NFC").toLowerCase() === query.normalize("NFC");
  const description = foldSearchText(item.description);
  const commandQuery = foldSearchText(query);

  const scores = [
    scoreQueryMatch({
      value: foldSearchText(name),
      query: commandQuery,
      // "/résumé" typed in full must rank above "/resume".
      exactBase: isExactName ? 0 : 1,
      prefixBase: 2,
      boundaryBase: 4,
      includesBase: 6,
      fuzzyBase: 100,
      boundaryMarkers: ["-", "_", "/"],
    }),
    scoreQueryMatch({
      value: description,
      query: commandQuery,
      exactBase: 20,
      prefixBase: 22,
      boundaryBase: 24,
      includesBase: 26,
    }),
  ].filter((score): score is number => score !== null);

  if (scores.length === 0) {
    return null;
  }

  return Math.min(...scores);
}

export function searchSlashCommandItems(
  items: ReadonlyArray<SlashSearchItem>,
  query: string,
): SlashSearchItem[] {
  const normalizedQuery = normalizeSearchQuery(query, { trimLeadingPattern: /^\/+/ });
  if (!normalizedQuery) {
    return [...items];
  }

  const ranked: Array<{
    item: SlashSearchItem;
    score: number;
    tieBreaker: string;
  }> = [];

  for (const item of items) {
    const score = scoreSlashCommandItem(item, normalizedQuery);
    if (score === null) {
      continue;
    }

    insertRankedSearchResult(
      ranked,
      {
        item,
        score,
        tieBreaker:
          item.type === "slash-command"
            ? `0\u0000${item.command}`
            : item.type === "provider-slash-command"
              ? `1\u0000${item.command.name}\u0000${item.provider}`
              : item.type === "prompt-template"
                ? `2\u0000${item.slug}\u0000${item.id}`
                : `3\u0000${item.skill.name}\u0000${item.provider}`,
      },
      Number.POSITIVE_INFINITY,
    );
  }

  return ranked.map((entry) => entry.item);
}
