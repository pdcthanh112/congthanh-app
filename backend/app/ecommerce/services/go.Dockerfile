# syntax=docker/dockerfile:1
# Image chung cho mọi service Go. Build context: backend/app/ecommerce
#   docker build -f services/go.Dockerfile --build-arg SERVICE=inventory-service -t congthanhapp/inventory-service .
# CI dùng ko (xem .github/workflows/ci-go.yml) để build image không cần Dockerfile.
ARG GO_VERSION=1.26

FROM golang:${GO_VERSION}-alpine AS build
ARG SERVICE
ENV GOWORK=off CGO_ENABLED=0
WORKDIR /src
COPY libs/go libs/go
COPY services/${SERVICE} services/${SERVICE}
WORKDIR /src/services/${SERVICE}
RUN --mount=type=cache,target=/go/pkg/mod go mod download
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    go build -trimpath -ldflags="-s -w" -o /out/app ./cmd/server

# Cổng mỗi service đọc từ cấu hình và khai ở compose/Helm, nên image không EXPOSE cố định.
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/app /app
USER nonroot:nonroot
ENTRYPOINT ["/app"]
