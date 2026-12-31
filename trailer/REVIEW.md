# NexusCode Launch Trailer — Visual & Craft Review

## Creative Calls
- **Built storyline:** *One Workbench. Zero Slop.* (24.0s, 720 frames @ 30fps, locked to 120 BPM bars across two contrasting worlds: Apple Daylight `#f5f5f7` and Pure Graphite `#141415`).
- **Storylines not built (saved in `STORYLINES.md`):** *Calm vs Chaos Split* (continuous 50/50 split screen) and *Kinetic Manifesto* (half-beat giant typography cuts).
- **Real assets used:** Official `assets/brand/logo.svg` architectural fold mark, real `assets/screens/active-workspace.jpg` desktop screenshot, and 1.6-1.8x isolated reconstructions of real NexusCode controls (Command Deck, Prompt Library, Token Saver with Workspace MCP tools, 2-tier Horizontal Settings, Mini-Workbench Themes).
- **Audio bed & causal SFX:** HeyGen catalog 120 BPM electronic build (`assets/audio/bgm.wav`, 24s exact) + rotated whooshes (`whoosh1.mp3`, `whoosh2.mp3`), crisp clicks (`click.mp3`), UI pop (`pop.mp3`), and a 2-second riser-into-impact (`riser-impact.mp3`) peaking directly on Bar 10 (`20.0s`) for the End Card.

## Issues Found in Pass 1 & Fixed
- `P0 · t=11.0s · s3-prompts-notes.html`: Prompt Library popover overlapped injected prompt text -> moved popover cleanly above Command Deck (`bottom: 368px`), tightened injected prompt to 5 words (`Refactor auth refresh. Verify tests.`), and realigned cursor path (`y: 445`).
- `P0 · t=2.0s · s1-hook.html`: Colour flood landed slightly late on Bar 1 and sub-line held 1.47s -> shifted flood to `1.66-2.02s`, landed `Meet NexusCode` right on Bar 1, and shortened sub-line to `One open agent workbench.` (holds 1.75s).
- `P1 · t=13.3-13.6s · seam 03 (S3 -> S4)`: Blank white frames lingered across iris seam -> tightened iris to `4.68-4.98s` and started S4 immediately visible (`opacity: 0.85 -> 1` from `t=0`).
- `P1 · t=19.0s · s5-settings-themes.html`: Vertical gap above Settings modal -> vertically centered composition and increased mini-workbench tile height (`148px`).
- `P1 · lint & craft`: Replaced all 7 `tl.set(..., 0)` calls with immediate `gsap.set(...)`, bumped readable UI labels to `>= 28px`, and marked background tension panes as decorative texture.

## Verification Status
- `hyperframes check --json`: **PASS** (`lint: 0/0`, `runtime: 0/0`, `layout: 0/0`, `contrast: 33/33 passed`, `craft: 0/0 across 192 samples`, `audio: 0/0`).
- Visual review sheets (`review-beats.jpg`, `review-phone.jpg`, `review-seam-01..05.jpg`) + post-fix contact sheet (`2.3s, 10.5s, 11.5s, 13.55s, 16.8s, 19.0s, 23.75s`) inspected.
- **Weakest shot:** Scene 2 (`s2-workspace`) relies on a single real desktop screenshot with a camera push; with a live multi-click screen recording of an agent run, that middle beat could show live streaming output in the full window before diving into the Command Deck.
- **Warnings kept on purpose:** None (`0 warnings`).
- **Final Render (`nexuscode-trailer.mp4`):**
  - Video: `1920x1080`, `30 fps`, `h264`, `24.000s` (`3.55 MB`), `720/720` frames rendered on hardware GPU (`0` failed motion-blur frames).
  - Audio (measured via `hyperframes audio`, not heard directly): `aac`, `48 kHz` stereo, `24.0s`, integrated loudness `-14.0 LUFS` (in `-16` to `-14 LUFS` social target), true peak `-1.2 dBTP` (`<= -1.0 dBTP`), `0` clipping samples, peak energy during the riser into End Card (`18.62s`).
