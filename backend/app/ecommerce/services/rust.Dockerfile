# syntax=docker/dockerfile:1
# Image chung cho service Rust (binary trùng tên service). Build context: backend/app/ecommerce
#   docker build -f services/rust.Dockerfile --build-arg SERVICE=image-service -t congthanhapp/image-service .
ARG RUST_VERSION=1.91

FROM rust:${RUST_VERSION}-slim-bookworm AS build
ARG SERVICE
# libwebp được biên dịch từ mã nguồn (crate libwebp-sys): cần trình biên dịch C.
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*
# Thư mục cố định để đường dẫn cache target không phụ thuộc biến.
WORKDIR /src/service
COPY services/${SERVICE} ./
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/src/service/target \
    cargo build --release --locked && cp target/release/${SERVICE} /out-app

FROM gcr.io/distroless/cc-debian12:nonroot
COPY --from=build /out-app /app
USER nonroot:nonroot
ENTRYPOINT ["/app"]
