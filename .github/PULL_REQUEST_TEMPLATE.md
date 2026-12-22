## Summary
What changed and why?

## Checklist
- [ ] `bun run lint && bun run typecheck && bun run test && bun run build` (in `client/`)
- [ ] `cargo fmt --check && cargo clippy -- -D warnings && cargo test` (in `server/`)
- [ ] No secrets, `.env` values, or personal data committed
- [ ] Contract changes approved if `docs/Contract.md` was touched
