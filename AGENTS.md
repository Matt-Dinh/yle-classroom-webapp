# AGENTS.md

## Design system

UI changes follow [the Anh Ngữ Miss Trang design system](docs/design-guidelines.md). Use the semantic tokens in `src/app/design-tokens.css` and reuse primitives in `src/components/ui` before composing a screen. Add missing patterns to the shared system and demonstrate them in `/design-system` when introducing a new primitive or state. Run `npm run lint` for UI changes.

## Notes

Keep dated notes in notes/. Add one when a fact, decision or fix would otherwise be lost. Never delete notes. Mark old ones stale, or superseded by a newer one.

## Git workflow (GitFlow)

Follow standard GitFlow (`main` for production releases, `develop` for integration):

- Never commit or push directly to `main` or `develop`.
- Create short-lived branches from `develop` (`feature/<slug>`, `fix/<slug>`, `docs/<slug>`, `chore/<slug>`), or from `main` only for urgent `hotfix/<slug>`.
- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`).
- Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before opening a PR.
- Cut releases via `release/vX.Y.Z` from `develop`, merge (`--no-ff`) into `main` with annotated tag `vX.Y.Z`, and merge back into `develop`. See [CONTRIBUTING.md](CONTRIBUTING.md).
