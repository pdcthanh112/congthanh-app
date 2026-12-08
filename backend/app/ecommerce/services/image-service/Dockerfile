# syntax=docker/dockerfile:1
# Build context: thư mục gốc platform (backend/app/ecommerce), giống các service khác.
#   docker build -f services/image-service/Dockerfile -t congthanhapp/image-service .
FROM rust:1.100-slim-bookworm AS build
# libwebp được biên dịch từ mã nguồn (crate libwebp-sys): cần trình biên dịch C.
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY services/image-service services/image-service
WORKDIR /src/services/image-service
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/src/services/image-service/target \
    cargo build --release --locked && cp target/release/image-service /out-app

FROM gcr.io/distroless/cc-debian12:nonroot
COPY --from=build /out-app /app
EXPOSE 5040
USER nonroot:nonroot
ENTRYPOINT ["/app"]
