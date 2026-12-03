use std::sync::Arc;

use axum::Router;
use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use serde::Deserialize;

use super::image::Renderer;
use super::s3::S3Store;
use crate::app::{AppError, ServeImage};
use crate::domain::{DomainError, RawRequest};

const CACHE_CONTROL: &str = "public, max-age=31536000, immutable";

pub type Service = ServeImage<S3Store, Renderer>;

#[derive(Clone)]
struct AppState {
    service: Arc<Service>,
    store: S3Store,
}

pub fn router(service: Arc<Service>, store: S3Store) -> Router {
    Router::new()
        .route("/api/ecommerce/images/{*key}", get(image))
        .route("/health/live", get(|| async { StatusCode::OK }))
        .route("/health/ready", get(ready))
        .with_state(AppState { service, store })
}

#[derive(Debug, Deserialize)]
struct Params {
    width: Option<u32>,
    height: Option<u32>,
    fit: Option<String>,
    format: Option<String>,
    quality: Option<u8>,
}

async fn image(
    State(state): State<AppState>,
    Path(key): Path<String>,
    Query(params): Query<Params>,
    headers: HeaderMap,
) -> Response {
    let raw = RawRequest {
        width: params.width,
        height: params.height,
        fit: params.fit,
        format: params.format,
        quality: params.quality,
    };
    let accept = headers
        .get(header::ACCEPT)
        .and_then(|value| value.to_str().ok())
        .unwrap_or("");
    let served = match state.service.serve(&key, &raw, accept).await {
        Ok(served) => served,
        Err(error) => return error_response(&key, error),
    };

    let mut response_headers = HeaderMap::new();
    response_headers.insert(header::CACHE_CONTROL, HeaderValue::from_static(CACHE_CONTROL));
    if served.vary_accept {
        response_headers.insert(header::VARY, HeaderValue::from_static("Accept"));
    }
    if let Some(etag) = served
        .etag
        .as_deref()
        .and_then(|value| HeaderValue::from_str(value).ok())
    {
        let not_modified = headers.get(header::IF_NONE_MATCH).is_some_and(|value| value == etag);
        response_headers.insert(header::ETAG, etag);
        if not_modified {
            return (StatusCode::NOT_MODIFIED, response_headers).into_response();
        }
    }
    if let Ok(content_type) = HeaderValue::from_str(&served.content_type) {
        response_headers.insert(header::CONTENT_TYPE, content_type);
    }
    (StatusCode::OK, response_headers, served.bytes).into_response()
}

fn error_response(key: &str, error: AppError) -> Response {
    let status = match &error {
        AppError::NotFound => StatusCode::NOT_FOUND,
        AppError::Invalid(DomainError::NotResizable(_)) => StatusCode::UNPROCESSABLE_ENTITY,
        AppError::Invalid(DomainError::TooLarge(_) | DomainError::SourceTooLarge(_)) => StatusCode::PAYLOAD_TOO_LARGE,
        AppError::Invalid(_) => StatusCode::BAD_REQUEST,
        AppError::Busy => StatusCode::SERVICE_UNAVAILABLE,
        AppError::Unavailable(reason) => {
            tracing::error!(key, error = %reason, "serving image failed");
            return (StatusCode::BAD_GATEWAY, "image storage unavailable").into_response();
        }
    };
    let mut response = (status, error.to_string()).into_response();
    if status == StatusCode::SERVICE_UNAVAILABLE {
        response
            .headers_mut()
            .insert(header::RETRY_AFTER, HeaderValue::from_static("1"));
    }
    response
}

async fn ready(State(state): State<AppState>) -> StatusCode {
    if state.store.ping().await {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    }
}
