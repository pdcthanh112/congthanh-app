mod adapter;
mod app;
mod config;
mod domain;

use std::sync::Arc;

use tracing_subscriber::EnvFilter;

use adapter::image::Renderer;
use adapter::s3::{S3Config, S3Store};
use app::{ServeImage, ServeOptions};
use config::Config;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let cfg = Config::from_env()?;
    init_logging(&cfg.log_format);

    let store = S3Store::new(S3Config {
        bucket: cfg.s3_bucket.clone(),
        region: cfg.s3_region.clone(),
        endpoint: cfg.s3_endpoint.clone(),
        access_key: cfg.s3_access_key.clone(),
        secret_key: cfg.s3_secret_key.clone(),
    })?;
    let renderer = Renderer::new(cfg.resize_concurrency, cfg.queue_timeout);
    let service = Arc::new(ServeImage::new(
        store.clone(),
        renderer,
        ServeOptions {
            allowed_sizes: cfg.allowed_sizes.clone(),
        },
    ));

    let listener = tokio::net::TcpListener::bind(&cfg.http_addr).await?;
    tracing::info!(addr = %cfg.http_addr, concurrency = cfg.resize_concurrency, "image-service started");
    axum::serve(listener, adapter::http::router(service, store))
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

async fn shutdown_signal() {
    let ctrl_c = tokio::signal::ctrl_c();
    #[cfg(unix)]
    {
        let mut term =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()).expect("install SIGTERM handler");
        tokio::select! {
            _ = ctrl_c => {}
            _ = term.recv() => {}
        }
    }
    #[cfg(not(unix))]
    let _ = ctrl_c.await;
    tracing::info!("shutting down");
}

fn init_logging(format: &str) {
    let filter = EnvFilter::try_from_env("LOG_LEVEL").unwrap_or_else(|_| EnvFilter::new("info"));
    let builder = tracing_subscriber::fmt().with_env_filter(filter);
    if format == "json" {
        builder.json().init()
    } else {
        builder.init()
    }
}
