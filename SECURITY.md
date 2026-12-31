# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **NexusCode**, please report it responsibly through GitHub Security Advisories on [Potrix578/nexuscode](https://github.com/Potrix578/nexuscode/security/advisories/new) or contact [security@nexuscode.dev](mailto:security@nexuscode.dev).

Please do not disclose unpatched vulnerabilities in public issues or pull requests.

## Security Model

A NexusCode environment runs a local Node server as the current OS user. It is not a container sandbox: it intentionally executes configured coding-agent CLIs and local terminals with the user's permissions.

Security boundaries focus on:

1. **Authentication & Pairing:** Only paired clients with a valid scoped session credential may access RPC or WebSocket routes.
2. **Scope & Runtime-Mode Enforcement:** Narrow clients, MCP clients, and agents operating below full-access mode cannot escalate beyond their declared scopes or runtime mode.
3. **Revocation:** Revoked sessions, pairing links, or device credentials must stop granting access.
4. **Credential Hygiene:** Tokens and provider credentials must never leak into logs, error responses, or client bundles.
5. **Preview Isolation:** Rendered Markdown, file previews, and embedded preview pages are treated as untrusted content and must never execute scripts in the app origin or reach Electron IPC / Node APIs.
6. **Workspace Write Boundaries:** Workspace write operations must stay within allowed project path rules.

## Enforcement Entrypoints

- Session issuance, pairing, and DPoP: [`apps/server/src/auth/http.ts`](apps/server/src/auth/http.ts), [`apps/server/src/auth/EnvironmentAuth.ts`](apps/server/src/auth/EnvironmentAuth.ts), [`apps/server/src/auth/dpop.ts`](apps/server/src/auth/dpop.ts)
- Per-RPC scopes: [`apps/server/src/auth/RpcAuthorization.ts`](apps/server/src/auth/RpcAuthorization.ts) and [`packages/contracts/src/clientRpcPermissions.ts`](packages/contracts/src/clientRpcPermissions.ts)
- MCP access control: [`apps/server/src/auth/McpOAuth.ts`](apps/server/src/auth/McpOAuth.ts), [`apps/server/src/mcp/McpToolAccess.ts`](apps/server/src/mcp/McpToolAccess.ts)
- Workspace filesystem & assets: [`apps/server/src/workspace/WorkspaceFileSystem.ts`](apps/server/src/workspace/WorkspaceFileSystem.ts), [`apps/server/src/assets/AssetAccess.ts`](apps/server/src/assets/AssetAccess.ts)
- Desktop preview isolation: [`apps/desktop/src/preview/WebviewPreferences.ts`](apps/desktop/src/preview/WebviewPreferences.ts)

See [docs/internals/04_environment-auth.md](docs/internals/04_environment-auth.md) and [docs/internals/06_nexus-connect.md](docs/internals/06_nexus-connect.md) for architecture details.
