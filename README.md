# NexusCode

NexusCode is an open-source, Pure Graphite desktop and web workbench for coding agents, distributed under the [MIT license](./LICENSE).

Bring your own subscriptions for **Claude Code**, **Codex CLI**, **OpenCode**, **Antigravity**, **Grok Build**, and **Muse Code** inside one fast local-first workspace.

## Download

- **Windows 10/11 (x64):** Download the latest installer (`NexusCode-0.1.18-x64.exe`) from [GitHub Releases](https://github.com/Potrix578/nexuscode/releases/latest).
- **macOS, Linux & Web:** Build and run locally from source below.

## Key Features

- **Edge-to-edge Command Deck & Status Rail:** Anchored prompt bar, model picker, voice dictation, live branch indicator, and an editorial notebook conversation timeline.
- **Workspace MCP Token Saver:** Built-in read-only repository tools (`search`, `outline`, `read_lines`, `diff`) paired with a live context meter and one-click compaction.
- **Prompt Library & Project Scratchpad:** Save reusable templates globally or per project, and keep persistent Markdown notes ready to inject into any session.
- **Horizontal Settings & Mini-Workbench Themes:** Two-tier horizontal navigation with instant theme previews (Graphite, Crimson, Grove, Ocean, Ember, and Iris).
- **Local-first & remote-ready:** Bundled Electron + Node WebSocket server architecture for local or LAN/remote browser access.

## Development & Build

Install dependencies and launch the development workbench:

```powershell
vp i
vp run dev
```

To build the Windows x64 desktop installer (`release/`):

```powershell
vp run dist:desktop:win:x64
```

To run the marketing & download website (`apps/marketing`):

```powershell
vp run --filter @nexuscode/marketing dev
```

## License

This project is distributed under the [MIT License](./LICENSE).
The interface uses [Geist](./apps/web/src/assets/fonts/Geist-OFL.txt), distributed under the SIL Open Font License.
