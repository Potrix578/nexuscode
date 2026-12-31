# Contributing to NexusCode

Thank you for your interest in contributing to **NexusCode**!

## Ways to Contribute

- **Bug reports:** Open an issue in [Potrix578/nexuscode/issues](https://github.com/Potrix578/nexuscode/issues) with clear reproduction steps, your OS/build version, and screenshots if relevant.
- **Bug fixes & focused improvements:** Pull requests that fix crashes, regressions, performance issues, or polish existing workflows are welcome.
- **Feature ideas:** Start a discussion or open an issue before making large architectural changes so we can align on scope.

## Pull Request Guidelines

1. **One focused change per PR:** Keep changes scoped to one problem across code, tests, and docs.
2. **Verify locally:** Confirm typecheck, relevant tests, and the real UI flow work before opening the PR.
3. **Include visual proof for UI changes:** Attach before/after screenshots (or a short clip for motion/interaction changes) directly in the PR description — do not commit PR-only screenshots into the repository.
4. **Keep the codebase clean:** Do not commit `.env`, local databases, build artifacts (`release/`), or cache files.

## Local Setup

```powershell
vp i
vp run dev
```

To build the Windows x64 installer locally:

```powershell
vp run dist:desktop:win:x64
```

## License

All contributions to NexusCode are licensed under the [MIT License](./LICENSE).
