import { OrchestratorMcpFailure } from "@nexuscode/contracts/orchestratorMcp";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as McpSchema from "effect/ai/McpSchema";
import * as Tool from "effect/ai/Tool";
import * as Toolkit from "effect/ai/Toolkit";

import * as ThreadManagementService from "../../orchestration-v2/ThreadManagementService.ts";
import * as Project from "../../project/ProjectService.ts";
import * as Review from "../../review/ReviewService.ts";
import * as Vcs from "../../vcs/VcsDriverRegistry.ts";
import * as Entries from "../../workspace/WorkspaceEntries.ts";
import * as Files from "../../workspace/WorkspaceFileSystem.ts";
import * as Invocation from "../McpInvocationContext.ts";
import * as Access from "../McpToolAccess.ts";
import { readThread, unavailable } from "../threadAccess.ts";

const text = Schema.NonEmptyString;
const path = text.check(Schema.isMaxLength(1024));
const positive = Schema.Int.check(Schema.isGreaterThan(0));
const nonNegative = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
const shared = { failure: OrchestratorMcpFailure, failureMode: "return" as const };

const MAX_SEARCH_LINE_CHARS = 240;
const MAX_OUTLINE_SYMBOLS = 80;
const MAX_OUTLINE_LINE_CHARS = 140;
const MAX_SLICE_LINES = 80;
const MAX_SLICE_CHARS = 4_000;
const MAX_BATCH_CHARS = 10_000;
const MAX_DIFF_FILES = 60;
const MAX_DIFF_CHUNK_CHARS = 5_000;

const baseDeps = [
  Invocation.McpInvocationContext,
  ThreadManagementService.ThreadManagementService,
  Project.ProjectService,
] as const;

const search = Tool.make("t3_workspace_search", {
  ...shared,
  description:
    "Search workspace files (case-insensitive by default). Filter with pathPrefix; returns matches grouped by file.",
  dependencies: [...baseDeps, Entries.WorkspaceEntries],
  parameters: Schema.Struct({
    query: text.check(Schema.isMaxLength(200)),
    pathPrefix: Schema.optional(path),
    caseSensitive: Schema.optional(Schema.Boolean),
    regex: Schema.optional(Schema.Boolean),
    limit: Schema.optional(positive.check(Schema.isLessThanOrEqualTo(30))),
  }),
  success: Schema.Struct({
    files: Schema.Array(
      Schema.Struct({
        path,
        matches: Schema.Array(Schema.Struct({ line: positive, text: Schema.String })),
      }),
    ),
    truncated: Schema.Boolean,
  }),
})
  .annotate(Tool.Readonly, true)
  .annotate(McpSchema.EnabledWhen, Invocation.hiddenFromOutsideClients);

const outline = Tool.make("t3_workspace_outline", {
  ...shared,
  description:
    "List structural symbols and headings with line numbers for one file before reading targeted slices.",
  dependencies: [...baseDeps, Files.WorkspaceFileSystem],
  parameters: Schema.Struct({ path }),
  success: Schema.Struct({
    totalLines: nonNegative,
    symbols: Schema.Array(Schema.Struct({ line: positive, text: Schema.String })),
    truncated: Schema.Boolean,
  }),
})
  .annotate(Tool.Readonly, true)
  .annotate(McpSchema.EnabledWhen, Invocation.hiddenFromOutsideClients);

const read = Tool.make("t3_workspace_read_lines", {
  ...shared,
  description:
    "Read exact line ranges from 1-8 workspace files in one call. Follow nextLine for more.",
  dependencies: [...baseDeps, Files.WorkspaceFileSystem],
  parameters: Schema.Struct({
    requests: Schema.Array(
      Schema.Struct({
        path,
        startLine: Schema.optional(positive),
        endLine: Schema.optional(positive),
      }),
    ).check(Schema.isMinLength(1), Schema.isMaxLength(8)),
  }),
  success: Schema.Struct({
    slices: Schema.Array(
      Schema.Struct({
        path,
        startLine: positive,
        endLine: nonNegative,
        text: Schema.String,
        nextLine: Schema.NullOr(positive),
        truncated: Schema.Boolean,
      }),
    ),
  }),
})
  .annotate(Tool.Readonly, true)
  .annotate(McpSchema.EnabledWhen, Invocation.hiddenFromOutsideClients);

const diff = Tool.make("t3_workspace_diff", {
  ...shared,
  description:
    "Omit path to list changed files with line stats; pass path to read one file's working-tree diff (use offset to continue).",
  dependencies: [
    ...baseDeps,
    Review.ReviewService,
    Vcs.VcsDriverRegistry,
    FileSystem.FileSystem,
    Path.Path,
  ],
  parameters: Schema.Struct({
    path: Schema.optional(path),
    offset: Schema.optional(nonNegative),
  }),
  success: Schema.Struct({
    files: Schema.NullOr(
      Schema.Array(
        Schema.Struct({
          path: Schema.String,
          changeType: Schema.NullOr(Schema.String),
          additions: nonNegative,
          deletions: nonNegative,
        }),
      ),
    ),
    patch: Schema.NullOr(Schema.String),
    nextOffset: Schema.NullOr(positive),
    truncated: Schema.Boolean,
  }),
})
  .annotate(Tool.Readonly, true)
  .annotate(McpSchema.EnabledWhen, Invocation.hiddenFromOutsideClients);

export const WorkspaceToolkit = Toolkit.make(search, outline, read, diff);

const invalid = (message: string) =>
  new OrchestratorMcpFailure({ code: "invalid_request", message });

const cwd = Effect.gen(function* () {
  const context = yield* Invocation.McpInvocationContext;
  const caller = yield* Invocation.requireThreadScope(context, "workspace context");
  const {
    projection: { thread },
  } = yield* readThread(caller.thread.threadId);
  const projects = yield* Project.ProjectService;
  const project = yield* projects.getById(thread.projectId).pipe(Effect.mapError(unavailable));
  if (Option.isNone(project)) return yield* invalid("This thread has no workspace.");
  return thread.worktreePath ?? project.value.workspaceRoot;
});

const isGitSegment = (segment: string) => {
  const name = (segment.split(":")[0] ?? "").replace(/[. ]+$/, "").toUpperCase();
  return name === ".GIT" || name === "GIT~1";
};

const relativePath = (value: string) => {
  const normalized = value.replaceAll("\\", "/").replace(/\/+$/u, "");
  return normalized.length === 0 ||
    normalized.startsWith("/") ||
    normalized.startsWith("~") ||
    /[:\x00]/u.test(normalized) ||
    normalized.split("/").some((part) => part === ".." || isGitSegment(part))
    ? Effect.fail(invalid("Use a relative workspace file path."))
    : Effect.succeed(normalized);
};

const OUTLINE_LINE_PATTERN =
  /^(?:export\s+(?:default\s+)?(?:async\s+)?(?:function|class|interface|type|enum|const|let|abstract\s+class)\s+\w+|(?:async\s+)?function\s+\w+|(?:abstract\s+)?class\s+\w+|(?:interface|type|enum)\s+\w+|(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(?:fn|struct|enum|trait|impl|mod)\s+\w+|(?:async\s+)?def\s+\w+|func\s+(?:\([^)]*\)\s*)?\w+|#{1,3}\s+\S)/u;

const trimWithCap = (value: string, maxChars: number) => {
  const trimmed = value.trim();
  return trimmed.length > maxChars ? `${trimmed.slice(0, maxChars)}…` : trimmed;
};

const handlers = {
  t3_workspace_search: Access.readsAsCaller(
    ({ query, pathPrefix, caseSensitive = false, regex = false, limit = 15 }) =>
      Effect.gen(function* () {
        const prefix = pathPrefix === undefined ? undefined : yield* relativePath(pathPrefix);
        const root = yield* cwd;
        const workspace = yield* Entries.WorkspaceEntries;
        const fetchLimit = prefix === undefined ? limit : Math.min(limit * 4, 100);
        const result = yield* workspace
          .searchContents({
            cwd: root,
            query,
            limit: fetchLimit,
            caseSensitive,
            wholeWord: false,
            useRegex: regex,
          })
          .pipe(Effect.mapError(unavailable));

        const filtered =
          prefix === undefined
            ? result.matches
            : result.matches.filter(
                (match) => match.path === prefix || match.path.startsWith(`${prefix}/`),
              );
        const limited = filtered.slice(0, limit);
        const byFile = new Map<string, Array<{ line: number; text: string }>>();
        let lineClipped = false;

        for (const match of limited) {
          const trimmed = match.lineContent.trim();
          const clipped = trimmed.length > MAX_SEARCH_LINE_CHARS;
          if (clipped) lineClipped = true;
          const list = byFile.get(match.path);
          const item = {
            line: match.lineNumber,
            text: clipped ? `${trimmed.slice(0, MAX_SEARCH_LINE_CHARS)}…` : trimmed,
          };
          if (list === undefined) {
            byFile.set(match.path, [item]);
          } else {
            list.push(item);
          }
        }

        return {
          files: Array.from(byFile, ([filePath, matches]) => ({ path: filePath, matches })),
          truncated: result.truncated || filtered.length > limit || lineClipped,
        };
      }),
  ),
  t3_workspace_outline: Access.readsAsCaller(({ path }) =>
    Effect.gen(function* () {
      const relative = yield* relativePath(path);
      const root = yield* cwd;
      const files = yield* Files.WorkspaceFileSystem;
      const file = yield* files
        .readFile({ cwd: root, relativePath: relative })
        .pipe(Effect.mapError(unavailable));
      if (file.readOnly) return yield* invalid("The file resolves outside this workspace.");

      const lines = file.contents.split(/\r?\n/u);
      const symbols: Array<{ line: number; text: string }> = [];
      let truncated = file.truncated;

      for (let index = 0; index < lines.length; index++) {
        const raw = lines[index]!;
        if (raw.length === 0 || raw.startsWith("  ") || raw.startsWith("\t")) continue;
        if (!OUTLINE_LINE_PATTERN.test(raw)) continue;
        if (symbols.length >= MAX_OUTLINE_SYMBOLS) {
          truncated = true;
          break;
        }
        symbols.push({ line: index + 1, text: trimWithCap(raw, MAX_OUTLINE_LINE_CHARS) });
      }

      return {
        totalLines: lines.length,
        symbols,
        truncated,
      };
    }),
  ),
  t3_workspace_read_lines: Access.readsAsCaller(({ requests }) =>
    Effect.gen(function* () {
      const root = yield* cwd;
      const files = yield* Files.WorkspaceFileSystem;
      const fileCache = new Map<
        string,
        { readonly lines: ReadonlyArray<string>; readonly truncated: boolean }
      >();
      let remainingBatchChars = MAX_BATCH_CHARS;
      const slices: Array<{
        path: string;
        startLine: number;
        endLine: number;
        text: string;
        nextLine: number | null;
        truncated: boolean;
      }> = [];

      for (const req of requests) {
        const relative = yield* relativePath(req.path);
        const startLine = req.startLine ?? 1;
        if (req.endLine !== undefined && req.endLine < startLine) {
          return yield* invalid("endLine must be greater than or equal to startLine.");
        }

        let cached = fileCache.get(relative);
        if (cached === undefined) {
          const file = yield* files
            .readFile({ cwd: root, relativePath: relative })
            .pipe(Effect.mapError(unavailable));
          if (file.readOnly) return yield* invalid("The file resolves outside this workspace.");
          cached = {
            lines: file.contents.split(/(?<=\n)/u),
            truncated: file.truncated,
          };
          fileCache.set(relative, cached);
        }

        const start = startLine - 1;
        const requestedEnd =
          req.endLine === undefined
            ? start + MAX_SLICE_LINES
            : Math.min(req.endLine, start + MAX_SLICE_LINES);
        const limitEnd = Math.min(requestedEnd, cached.lines.length);
        const charBudget = Math.min(MAX_SLICE_CHARS, remainingBatchChars);

        let end = start;
        let sliceText = "";
        let budgetClipped = false;
        while (end < limitEnd) {
          const line = cached.lines[end]!;
          if (sliceText.length + line.length > charBudget) {
            if (end === start && remainingBatchChars >= MAX_SLICE_CHARS) {
              return yield* invalid("This line exceeds the MCP limit. Use a file reader.");
            }
            budgetClipped = true;
            break;
          }
          sliceText += line;
          end++;
        }

        remainingBatchChars = Math.max(0, remainingBatchChars - sliceText.length);
        const hasMoreInFile = end < cached.lines.length;
        const reachedRequestedEnd =
          req.endLine !== undefined && end >= Math.min(req.endLine, cached.lines.length);
        slices.push({
          path: relative,
          startLine,
          endLine: end,
          text: sliceText,
          nextLine: hasMoreInFile && !reachedRequestedEnd ? end + 1 : null,
          truncated: cached.truncated || budgetClipped,
        });
      }

      return { slices };
    }),
  ),
  t3_workspace_diff: Access.readsAsCaller(({ path, offset = 0 }) =>
    Effect.gen(function* () {
      const root = yield* cwd;
      const review = yield* Review.ReviewService;
      const vcs = yield* Vcs.VcsDriverRegistry;
      const fileSystem = yield* FileSystem.FileSystem;
      const paths = yield* Path.Path;
      const repository = yield* vcs.detect({ cwd: root }).pipe(Effect.mapError(unavailable));
      if (repository?.kind !== "git")
        return yield* invalid("This workspace is not in a Git repository.");
      const [repoRoot, workspaceRoot] = yield* Effect.all([
        fileSystem.realPath(repository.repository.rootPath),
        fileSystem.realPath(root),
      ]).pipe(Effect.mapError(unavailable));
      const prefix = paths.relative(repoRoot, workspaceRoot).replaceAll("\\", "/");
      if (paths.isAbsolute(prefix) || prefix === ".." || prefix.startsWith("../")) {
        return yield* invalid("The workspace is outside the Git repository.");
      }
      const workspacePrefix = prefix === "" ? "" : `${prefix}/`;

      if (path === undefined) {
        const result = yield* review
          .getDiffPreview({
            cwd: root,
            sourceKind: "working-tree",
            metadataOnly: true,
          })
          .pipe(Effect.mapError(unavailable));
        const source = result.sources.find((candidate) => candidate.kind === "working-tree");
        const allFiles = (source?.files ?? []).filter((file) =>
          file.path.startsWith(workspacePrefix),
        );
        const files = allFiles.slice(0, MAX_DIFF_FILES).map((file) => ({
          path: file.path.slice(workspacePrefix.length),
          changeType: file.changeType ?? null,
          additions: file.additions,
          deletions: file.deletions,
        }));
        return {
          files,
          patch: null,
          nextOffset: null,
          truncated: (source?.truncated ?? false) || allFiles.length > MAX_DIFF_FILES,
        };
      }

      const relative = yield* relativePath(path);
      const result = yield* review
        .getDiffPreview({
          cwd: root,
          sourceKind: "working-tree",
          file: {
            path: workspacePrefix + relative,
            previousPath: null,
            sourceKind: "working-tree",
          },
        })
        .pipe(Effect.mapError(unavailable));
      const source = result.sources.find((candidate) => candidate.kind === "working-tree");
      const patch = source?.diff ?? "";
      let end = Math.min(offset + MAX_DIFF_CHUNK_CHARS, patch.length);
      if (end < patch.length && /[\uDC00-\uDFFF]/u.test(patch.charAt(end))) end--;
      return {
        files: null,
        patch: patch.slice(offset, end),
        nextOffset: end < patch.length ? end : null,
        truncated: source?.truncated ?? false,
      };
    }),
  ),
} satisfies Access.Handlers<typeof WorkspaceToolkit.tools>;

export const layer = Access.toLayer(WorkspaceToolkit, handlers);
