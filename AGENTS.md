# NexusCode

NexusCode is an open-source, Pure Graphite desktop and web workbench for coding agents. A local Node WebSocket server connects the Electron desktop app and web interface to provider CLIs and SDKs (Claude Code, Codex CLI, OpenCode, Antigravity, Grok Build, and Muse Code).

## Core Principles

1. **Open at the core:** Distributed under the [MIT License](LICENSE).
2. **Performance without compromise:** Keep WebSocket payloads lean, avoid continuously repainting GPU-heavy CSS animations, and keep list rendering fast.
3. **Pure Graphite visual identity:** Quiet graphite surfaces (`#0f0f10` / `#141415` / `#19191b` / `#232325`), crisp off-white primary ink (`#ededed`), and semantic green (`#4cc38a`) only for live/active status and added diff lines. Threads lead the sidebar, one line each and grouped by project. A thread is a set of rounded cards (conversation, terminal, right panel) on one darker canvas that also holds the sidebar and the header, with no dividing lines between them; other pages are one framed panel. The conversation and the composer card share one centered column, and a new session puts the composer under the heading with threads to resume below it. The agents board (`/agents`) puts every thread at work on that canvas in three lanes: needs you, working, ready to review. There is no status bar. A project may have a background image, off by default: sharp on a new session, blurred and covered by the cards in a conversation.
   The comparison page (`/compare/$comparisonId`) puts agents from the same prompt side by side. Keep one by archiving the others, with their worktrees intact.
4. **Local-first & remote-ready:** Works locally with zero cloud dependency while supporting LAN and remote WebSocket connections.

## Workspace Layout

- `apps/web` — React + Vite frontend workbench
- `apps/desktop` — Electron desktop shell bundling the local server and web UI
- `apps/server` — Node + Effect WebSocket/HTTP orchestration server and Workspace MCP
- `apps/marketing` — Astro static launch & download website
- `packages/contracts` — Shared wire schemas
- `packages/shared` — Shared utilities (subpath exports, no barrel files)
- `packages/client-runtime` — Non-rendering client state and RPC orchestration

## Development & Verification

- Install dependencies with `vp i` and start local development with `vp run dev`.
- Keep user data directories read-only during automated testing; use isolated temporary state directories for verification.
- Run focused checks with `vp test run <files>` and typecheck affected packages before committing.
- Build the Windows x64 desktop installer with `vp run dist:desktop:win:x64` (outputs to `release/`).
- Build the download site with `vp run --filter @nexuscode/marketing build`.
- Never commit secrets, `.env`, `.task-cache.json`, or `release/` build artifacts.

## Architecture Notes

- Keep transport handlers thin in `apps/server`; put orchestration in Effect services (`Effect.fn("Service.operation")`).
- Put shared non-rendering client logic in `packages/client-runtime`.
- Enforce client RPC scopes on both client and server (`packages/contracts` + `apps/server/src/auth`).
- See [SECURITY.md](SECURITY.md) for trust boundaries and [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.
