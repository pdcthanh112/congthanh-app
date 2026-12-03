use std::env;
use std::time::Duration;

use crate::domain::DEFAULT_ALLOWED_SIZES;

pub struct Config {
    pub http_addr: String,
    pub s3_bucket: String,
    pub s3_region: String,
    pub s3_endpoint: Option<String>,
    pub s3_access_key: Option<String>,
    pub s3_secret_key: Option<String>,
    /// Kích thước (px) client được phép yêu cầu, ví dụ "64,128,256,640,1080".
    pub allowed_sizes: Vec<u32>,
    /// Số ảnh thu nhỏ cùng lúc; mặc định bằng số CPU.
    pub resize_concurrency: usize,
    /// Chờ tối đa bao lâu để tới lượt thu nhỏ trước khi trả 503.
    pub queue_timeout: Duration,
    pub log_format: String,
}

impl Config {
    pub fn from_env() -> anyhow::Result<Self> {
        let cpus = std::thread::available_parallelism().map_or(2, |count| count.get());
        Ok(Self {
            http_addr: optional("HTTP_ADDR").unwrap_or_else(|| "0.0.0.0:5040".to_owned()),
            s3_bucket: required("S3_BUCKET")?,
            s3_region: required("S3_REGION")?,
            s3_endpoint: optional("S3_ENDPOINT"),
            s3_access_key: optional("S3_ACCESS_KEY"),
            s3_secret_key: optional("S3_SECRET_KEY"),
            allowed_sizes: match optional("ALLOWED_SIZES") {
                Some(value) => parse_sizes(&value)?,
                None => DEFAULT_ALLOWED_SIZES.to_vec(),
            },
            resize_concurrency: match optional("RESIZE_CONCURRENCY") {
                Some(value) => value.parse()?,
                None => cpus,
            },
            queue_timeout: Duration::from_millis(match optional("RESIZE_QUEUE_TIMEOUT_MS") {
                Some(value) => value.parse()?,
                None => 2_000,
            }),
            log_format: optional("LOG_FORMAT").unwrap_or_else(|| "json".to_owned()),
        })
    }
}

fn parse_sizes(value: &str) -> anyhow::Result<Vec<u32>> {
    let sizes: Vec<u32> = value
        .split(',')
        .map(|size| size.trim().parse())
        .collect::<Result<_, _>>()?;
    anyhow::ensure!(
        !sizes.is_empty() && !sizes.contains(&0),
        "ALLOWED_SIZES must be positive integers"
    );
    Ok(sizes)
}

fn optional(key: &str) -> Option<String> {
    env::var(key).ok().filter(|value| !value.trim().is_empty())
}

fn required(key: &str) -> anyhow::Result<String> {
    optional(key).ok_or_else(|| anyhow::anyhow!("missing required environment variable {key}"))
}
