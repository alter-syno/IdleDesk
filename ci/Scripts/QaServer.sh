#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../server"

cargo fmt --check
cargo clippy -- -D warnings
cargo test
cargo build --release
