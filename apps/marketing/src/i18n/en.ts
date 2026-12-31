export const en = {
  layout: {
    defaultTitle: "NexusCode — Open-source desktop workbench for coding agents",
    defaultDescription:
      "Run Claude Code, Codex CLI, OpenCode, and Antigravity inside one quiet, high-speed desktop workbench with built-in token saving, prompt templates, and project notes.",
    socialImageAlt: "NexusCode desktop workbench",
    homeLabel: "NexusCode home",
    language: "Language",
    navFeatures: "Features",
    navProviders: "Providers",
    navDownload: "Download",
    navGitHub: "GitHub",
    navCta: "Download",
    mitLicensed: "MIT Open Source",
    terms: "Terms",
    privacy: "Privacy",
    security: "Security",
    legal: "Legal",
  },
  home: {
    title: "NexusCode — Open-source desktop workbench for coding agents",
    description:
      "Bring your own coding-agent subscriptions into one focused graphite workbench. Built-in Workspace MCP token saver, prompt library, project scratchpad, and voice input.",
    headline: "One graphite workbench for every coding agent.",
    lede: "Connect the Claude Code, Codex, OpenCode, or Antigravity subscriptions you already pay for. Cut token waste automatically with Workspace MCP, keep project notes beside your code, and ship without switching windows.",
    primaryCta: "Download for Windows",
    secondaryCta: "All builds & source",
    metaLicense: "MIT open source",
    metaBuild: "Windows 10/11 (x64)",
    metaCost: "Bring your own subscription",
    filmWindowTitle: "NexusCode — Launch film",
    filmWatchSound: "Unmute film",
    filmMuteSound: "Mute film",
    filmPause: "Pause",
    filmPlay: "Play",
    providersTitle: "Bring your own subscription",
    providersBody:
      "Sign in with the CLI or account you already use. NexusCode talks directly to your local agents over WebSocket with zero token markup.",
    providersBrowserSignIn: "Sign in through your browser inside NexusCode",
    providersGoogleSignIn: "Sign in with your Google account inside NexusCode",
    providersCopy: "Copy",
    providersCopied: "Copied",
    workspaceTitle: "Built like a studio instrument, not a chat widget.",
    workspaceBody:
      "No bubble threads, no floating cards competing for attention. An edge-to-edge Command Deck anchors your prompt, model picker, voice dictation, and live workspace status bar at the bottom of the window.",
    workspacePoint1Title: "Editorial notebook timeline",
    workspacePoint1Body:
      "Prompts, diffs, tool calls, and agent responses read top-to-bottom like a structured engineering log so long refactors stay scannable.",
    workspacePoint2Title: "Docked Command Deck & voice dictation",
    workspacePoint2Body:
      "Switch models, attach context, dictate tasks by voice, and monitor branch and token usage from one 28px status rail.",
    workspaceTabActive: "Active thread",
    workspaceTabDeck: "Command Deck",
    capabilitiesTitle: "Tools built into the workbench",
    capabilitiesLead:
      "Every long coding session hits the same three walls: bloated context windows, repeated prompts, and forgotten project notes. NexusCode solves them natively.",
    cap1Title: "Workspace MCP Token Saver",
    cap1Body:
      "Instead of dumping entire files into context, agents query your repository through targeted workspace tools — search, outline, read_lines, and diff — paired with a live context meter and one-click compaction.",
    cap1Tag: "Active across Codex, Claude Code & OpenCode",
    cap2Title: "Prompt Library & Project Scratchpad",
    cap2Body:
      "Save reusable audit, refactor, and review templates globally or per repository, and keep persistent Markdown scratchpad notes ready to inject into any session with one click.",
    cap2Tag: "Stored locally per workspace",
    cap3Title: "Horizontal Settings & Mini-Workbench Themes",
    cap3Body:
      "Configure providers, tools, voice, and appearance in a two-tier horizontal bar with live theme previews — Graphite, Crimson, Grove, Ocean, Ember, and Iris.",
    cap3Tag: "Instant switch, zero restart",
    cap4Title: "Local-first & remote ready",
    cap4Body:
      "The Electron desktop app bundles its own local Node WebSocket server, letting you drive sessions locally or connect from a browser on your network.",
    cap4Tag: "Single-origin WebSocket architecture",
    downloadSectionTitle: "Download NexusCode",
    downloadSectionBody:
      "Start with the standalone Windows installer or build directly from the MIT repository on macOS and Linux.",
    winCardTitle: "Windows desktop installer",
    winCardMeta: "Windows 10 & 11 · x64 · Standalone .exe",
    winCardCta: "Download installer",
    winCardSmartScreen:
      "Open-source build without an EV certificate yet: if Windows SmartScreen prompts on first run, click More info → Run anyway, or build from source below.",
    sourceCardTitle: "Build from source (macOS, Linux & Web)",
    sourceCardBody:
      "Clone the repository and run the desktop workbench or web server locally with Node.js and Vite+.",
    sourceCopy: "Copy commands",
    sourceCopied: "Copied",
    allReleasesLink: "View all releases on GitHub",
  },
  download: {
    title: "Download NexusCode",
    description:
      "Download the NexusCode Windows x64 desktop installer or build from source for macOS, Linux, and Web.",
    breadcrumb: "Download",
    heading: "Download NexusCode",
    lede: "Standalone desktop installer for Windows x64, plus direct instructions to run the web client or build from source on any platform.",
    latestLabel: "Current release",
    releasesFallback: "Releases on GitHub",
    windowsTitle: "Windows",
    windowsArch: "Windows 10, 11 (x64)",
    windowsFormat: "NSIS installer (.exe)",
    windowsButton: "Download .exe",
    smartScreenTitle: "First-run SmartScreen note",
    smartScreenBody:
      "Community releases are currently unsigned. If Windows Defender SmartScreen shows a warning, choose More info → Run anyway, or verify and build locally from the MIT source code.",
    sourceTitle: "macOS, Linux & Web",
    sourceSubtitle: "Run locally from the open-source repository",
    sourceNote:
      "Native signed macOS (.dmg) and Linux (.AppImage / .deb) bundles are on the roadmap. Until they ship, you can launch the full desktop or web workbench in two commands:",
    checksumNote: "Verify source & release notes on",
    releasesPage: "GitHub Releases",
    copy: "Copy",
    copied: "Copied",
  },
} as const;

type DeepString<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>;
};

export type Messages = DeepString<typeof en>;
