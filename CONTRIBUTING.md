# Contributing to IdleDesk

Thank you for contributing!

## Development Setup
1. Read [AGENTS.md](AGENTS.md) and [docs/Contract.md](docs/Contract.md).
2. Run checks before opening a PR:
   - Client (`client/`): `bun run format:check && bun run lint && bun run typecheck && bun run test && bun run build`
   - Server (`server/`): `cargo fmt --check && cargo clippy -- -D warnings && cargo test`

## Rules
- Never commit `.env` files, secrets, or personal data.
- Do not change [docs/Contract.md](docs/Contract.md) without maintainer approval.
- Keep PascalCase naming for custom files and folders.
