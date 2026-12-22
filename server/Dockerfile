FROM rust:1-bookworm AS builder

WORKDIR /app

COPY Cargo.toml ./
RUN mkdir -p src && printf 'fn main() {}\n' > src/main.rs && cargo build --release && rm -rf src

COPY src ./src
RUN touch src/main.rs && cargo build --release

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --shell /bin/sh appuser

WORKDIR /app

COPY --from=builder /app/target/release/server /app/server

USER appuser

EXPOSE 8080

CMD ["/app/server"]
