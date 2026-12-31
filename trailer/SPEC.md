# NexusCode Launch Film — Director SPEC

GOAL:    Make developers feel that NexusCode is a fast, calm, open-source coding-agent workbench with real craftsmanship and token-saving power they want to install immediately.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps (SDR)
TIME:    24.0 s x 30 fps = 720 frames; 120 BPM (15 frames/beat, 60 frames/bar)

LOOK:
  - World A (Editorial Daylight): ground #f5f5f7, surface #ffffff, hairline rgba(15,15,16,0.12), ink #0f0f10, secondary #52525b.
  - World B (Pure Graphite Workbench): ground #141415, chassis #0f0f10, surface #19191b, raised #232325, hairline rgba(237,237,237,0.10), ink #ededed, secondary #a1a1a6, muted #85858b.
  - Single semantic accent: #4cc38a (live environment / MCP Active dot & bar ONLY).
  - Display face: Inter 600/700, hero 88-108px (-0.035em tracking), section headline 56-68px (-0.025em).
  - UI & Data face: Inter 400/500 (min 28px readable copy at 1080p), JetBrains Mono 500 for metrics, shortcuts, and MCP tool tags (min 24px).
  - Medium: Precision hardware-grade flat architectural surfaces with crisp 1px hairlines and grounded contact shadows (0 36px 80px -20px rgba(0,0,0,0.65)). Zero 3D UI tilts.

OBJECTS:
  - Real NexusCode architectural fold mark (assets/brand/logo.svg), never redrawn.
  - Real NexusCode active workspace screenshot (assets/screens/active-workspace.jpg), full-width grounded frame.
  - Isolated 1.8x scale NexusCode Command Deck + Prompt Library popover + Status Bar (exact real labels: "Describe a task...", "Helium Low", "Prompts", "Notes", "Token Saver", "Minimal Safe Refactor").
  - Isolated 1.8x scale NexusCode Token Saver Inspector (exact real MCP tools: t3_workspace_search, t3_workspace_outline, t3_workspace_read_lines, t3_workspace_diff; real context bar 148k/200k -> 34k/200k; real "Compact context now" button).
  - Isolated 1.6x scale NexusCode horizontal 2-tier Settings header + Mini-Workbench Themes strip (NexusCode, Crimson, Grove, Ocean, Ember).
  - Oversized 48px high-contrast pointer cursor (macOS/desktop arrow) driving clicks on-frame.

MOTION:
  - Render-time motion blur: data-motion-blur="on" on fast UI scenes.
  - Arrivals: expo.out / power4.out (0.35-0.55s); camera pushes: power2.inOut (0.45-0.65s); exits & zoom-throughs: power3.in (0.25-0.35s).
  - Titles: varied entrances (blur-in word-by-word, clip wipe, colour ink reveal), then DEAD STILL once landed.
  - Transitions (4 distinct causal kinds):
    1. Collapse-to-hairline + Colour Flood (#f5f5f7 -> #141415) at 2.0s.
    2. Zoom-through-dock push at 8.5s.
    3. Rebound iris/wipe from Send click into Daylight World at 13.5s.
    4. Horizontal whip swap into Settings/Themes at 18.0s + riser impact into End Card at 20.0s.

SHOTS:
  - S1 Hook & Reveal [0-120f / 0.0-4.0s]: Daylight #f5f5f7, Frame 0 opens on fragmented overlapping windows + "Five tabs. One bug." -> collapses to razor line at 1.4s -> colour flood to #141415 at 2.0s (Bar 1) -> "Meet NexusCode" + "One open workbench for every coding agent." (whoosh1 at 1.85s).
  - S2 Real Workspace [120-255f / 4.0-8.5s]: Real NexusCode workspace fills 86% of frame on #0b0b0c sweep -> crisp top line "One interface. Every provider." -> camera pushes smoothly onto sidebar + timeline, then dives into Command Deck at 8.05s (whoosh2 at 8.0s).
  - S3 Prompt Library Action [255-405f / 8.5-13.5s]: 1.8x isolated Command Deck & Status Bar -> headline "Reusable prompts. One click." -> oversized cursor clicks "Prompts" at 9.4s (click.mp3) -> popover morphs open -> cursor clicks "Minimal Safe Refactor" at 10.8s (click.mp3) -> prompt populates editor -> cursor clicks Return button at 12.2s (pop.mp3) -> Send rebound launches iris wipe into S4.
  - S4 Token Saver Proof [405-540f / 13.5-18.0s]: Daylight #f5f5f7 world shift -> left headline "Cut token waste." + "Workspace MCP + live compaction." -> right 1.8x Token Saver Inspector -> MCP reads count up cleanly (t3_workspace_search, outline, read_lines, diff) -> cursor clicks "Compact context now" at 15.8s (click.mp3) -> meter compresses smoothly 148k/200k (74%) -> 34k/200k (17%) with #4cc38a confirmation (pop.mp3 at 16.3s).
  - S5 Settings & Themes Payoff [540-600f / 18.0-20.0s]: Graphite #141415 whip arrival (whoosh1 at 17.9s) -> 2-tier horizontal Settings bar + 5 Mini-Workbench theme tiles gliding cleanly into alignment -> headline "Built for speed. Yours to own." -> riser builds (riser-impact.mp3 starts at 18.0s, peaks at 20.0s) -> quick scale push out at 19.7s.
  - S6 End Card [600-720f / 20.0-24.0s]: Impact lands at 20.0s on #0f0f10 -> real NexusCode SVG mark unfolds (clip wipe + scale settle) -> "NexusCode" wordmark wipes cleanly beside it (20.35s) -> claim "The open-source agent workbench" (20.85s) -> CTA pill "Open source · Windows & Web" (21.3s) -> DEAD STILL hold through 24.0s as BGM fades out cleanly.

BANNED:
  - No black void with small UI floating in middle; no 3D tilted screenshots;
  - No glow, bloom, neon, lens flares, glowing orbs, or decorative particles;
  - No purple/blue gradients, mesh gradients, or glassmorphism cards;
  - No "01 / 02" labels, corner HUD brackets, or docked corner logo;
  - No generic fade-and-slide-up on every element; no drifting titles after landing;
  - No three-card feature grids; no title over a dimmed screenshot;
  - No typing into a prompt box as the opener;
  - No buzzwords ("unlock", "seamless", "supercharge", "revolutionize", "effortless").

QA:
  - Frame 0 (0.0s): Non-empty daylight hook thumbnail ("Five tabs. One bug." + crisp overlapping panes).
  - 2.6s: "Meet NexusCode" landed dead still, high contrast on #141415.
  - 6.0s: Real NexusCode workspace clearly readable, grounded shadow, crisp framing.
  - 10.2s & 12.0s: Prompt Library popover open with cursor on "Minimal Safe Refactor", then prompt injected cleanly in Command Deck.
  - 14.8s & 16.8s: Daylight Token Saver proof before (148k/200k) and after compaction (34k/200k, 17%), zero clipped text.
  - 19.0s: Horizontal Settings + Mini-Workbench Themes crisp & legible.
  - 22.0s: Centered End Card with real NexusCode SVG mark, wordmark, claim, and CTA pill legible even at 360px phone width.
