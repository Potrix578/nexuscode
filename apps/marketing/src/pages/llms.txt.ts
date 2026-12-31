import type { APIRoute } from "astro";

import { CURRENT_VERSION, GITHUB_REPOSITORY_URL, WINDOWS_INSTALLER_NAME } from "../lib/site";
import { absoluteUrl, SITE_TAGLINE } from "../lib/seo";

export const GET: APIRoute = () => {
  const body = `# NexusCode

> ${SITE_TAGLINE}. NexusCode is free, MIT-licensed, and connects your own Claude Code, Codex CLI, OpenCode, Antigravity, Grok Build, and Muse Code subscriptions inside one fast desktop and web workbench.

Current desktop build: v${CURRENT_VERSION} (${WINDOWS_INSTALLER_NAME} for Windows x64).

## Official links

- [Home](${absoluteUrl("/")})
- [Download NexusCode](${absoluteUrl("/download")}): Windows x64 installer and source build instructions
- [Source code](${GITHUB_REPOSITORY_URL}): MIT-licensed repository
- [Releases](${GITHUB_REPOSITORY_URL}/releases): release builds and changelogs

## Policies

- [Security policy](${absoluteUrl("/security-policy")})
- [Privacy policy](${absoluteUrl("/privacy-policy")})
- [Terms of service](${absoluteUrl("/terms-of-service")})
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
