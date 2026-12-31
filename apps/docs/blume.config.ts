import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import { defineConfig } from "blume";

const DOCS_ROOT = NodePath.resolve(import.meta.dirname, "../../docs/user");

function sidebarFromReadme() {
  const readme = NodeFS.readFileSync(NodePath.join(DOCS_ROOT, "README.md"), "utf8");
  const groups: { label: string; items: string[] }[] = [];
  let inIndex = false;
  for (const rawLine of readme.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^##\s+Documentation index$/i.test(line)) {
      inIndex = true;
      continue;
    }
    if (!inIndex) continue;
    if (/^##\s/.test(line)) break;
    const heading = /^###\s+(.+)$/.exec(line);
    if (heading?.[1]) {
      groups.push({ label: heading[1], items: [] });
      continue;
    }
    const slug = /^-\s+\[[^\]]+\]\(\.\/([^)#]+)\.md/.exec(line)?.[1];
    if (slug) groups.at(-1)?.items.push(`/${slug}`);
  }
  return ["/", ...groups];
}

export default defineConfig({
  title: "NexusCode Docs",
  description:
    "How to install, use, and run NexusCode, the open-source desktop workbench for coding agents.",
  logo: { image: "/logo.svg", text: "NexusCode", href: "https://github.com/Potrix578/nexuscode" },
  github: { owner: "Potrix578", repo: "nexuscode", dir: "apps/docs" },
  theme: { mode: "dark", toggle: false },
  content: { root: DOCS_ROOT },
  navigation: {
    sidebar: sidebarFromReadme(),
    actions: [{ href: "https://github.com/Potrix578/nexuscode/releases/latest", label: "Download" }],
    repo: false,
  },
  footer: {
    copyright: `© ${new Date().getFullYear()} NexusCode · MIT licensed`,
    links: [
      { label: "GitHub", href: "https://github.com/Potrix578/nexuscode" },
      { label: "Releases", href: "https://github.com/Potrix578/nexuscode/releases" },
      { label: "Terms", href: "/terms-of-service" },
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Security", href: "/security-policy" },
    ],
  },
  ai: { openInChat: false },
  feedback: false,
  seo: { robots: false },
  deployment: { site: "https://nexuscode.dev", base: "/docs" },
});
