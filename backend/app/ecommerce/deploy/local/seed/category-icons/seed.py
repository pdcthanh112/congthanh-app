#!/usr/bin/env python3
"""Giả lập admin đã tải icon cho từng danh mục lên qua media-service (mục đích CATEGORY_IMAGE), chỉ dùng cho stack local.

Làm đúng những gì luồng thật để lại:
  1. Đẩy file lên MinIO (S3) ở khoá `category_image/YYYY/MM/<mediaId>.png`, giống domain.ObjectKey của media-service.
  2. Ghi bản ghi `media.media` trạng thái READY, chủ sở hữu là tài khoản admin trong Keycloak.
  3. Gắn URL công khai vào `catalog_service.categories.image` (tăng version như khi admin bấm Lưu).
Bỏ qua outbox của catalog-service vì sự kiện CategoryUpserted không mang ảnh, không consumer nào cần.

Icon lấy từ Microsoft Fluent Emoji 3D (MIT, xem LICENSE.fluentui-emoji); `icons.json` ánh xạ slug danh mục → icon.
Mặc định chỉ gắn cho danh mục chưa có ảnh, chạy lại không tạo bản trùng; `--force` thì ghi đè cả danh mục đã có ảnh.

Cách chạy (stack local đang bật, trong backend/app/ecommerce): python3 deploy/local/seed/category-icons/seed.py
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPOSE_PROJECT = os.environ.get("COMPOSE_PROJECT", "congthanhapp")
POSTGRES_CONTAINER = f"{COMPOSE_PROJECT}-postgres-1"
KEYCLOAK_URL = os.environ.get("KEYCLOAK_URL", "http://localhost:8180")
NETWORK = f"{COMPOSE_PROJECT}_default"
MINIO_IMAGE = "cgr.dev/chainguard/minio:latest@sha256:59953701f8f8d0de81aab456f0b0b6c0a1804119415559bf7ede79d944108879"
BUCKET = "ecommerce-media"
MEDIA_PUBLIC_URL = os.environ.get(
    "MEDIA_PUBLIC_URL", f"http://localhost:9000/{BUCKET}/"
)
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin@congthanh.com")

# Snowflake giống bwmarrin/snowflake trong libs/go/platform/idgen (epoch Twitter, 10 bit node, 12 bit dãy).
SNOWFLAKE_EPOCH_MS = 1288834974657
# Node 1023 dành cho script seed, không trùng NODE_ID của service nào trong docker-compose.
SEED_NODE_ID = 1023


class SnowflakeIds:
    """Sinh id Snowflake tăng dần trong một lần chạy."""

    def __init__(self, node: int) -> None:
        self.node, self.last_ms, self.step = node, -1, 0

    def next(self) -> int:
        now = int(time.time() * 1000)
        if now == self.last_ms:
            self.step = (self.step + 1) & 0xFFF
            if self.step == 0:
                while now <= self.last_ms:
                    now = int(time.time() * 1000)
        else:
            self.step = 0
        self.last_ms = now
        return ((now - SNOWFLAKE_EPOCH_MS) << 22) | (self.node << 12) | self.step


def run(cmd: list[str], stdin: str | None = None) -> str:
    res = subprocess.run(cmd, input=stdin, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        sys.exit(
            f"command failed ({' '.join(cmd[:4])} ...): {res.stderr.strip() or res.stdout.strip()}"
        )
    return res.stdout


def psql(sql: str) -> str:
    return run(
        [
            "docker",
            "exec",
            "-i",
            POSTGRES_CONTAINER,
            "psql",
            "-U",
            "postgres",
            "-d",
            "ecommerce",
            "-v",
            "ON_ERROR_STOP=1",
            "-At",
            "-F",
            "|",
        ],
        sql,
    )


def admin_owner_id() -> str:
    """Id (sub) của tài khoản admin trong realm ecommerce, làm owner_id của media như khi admin tự upload.

    Gọi admin REST của Keycloak local bằng tài khoản admin/admin của docker-compose (KEYCLOAK_ADMIN).
    """
    token_body = urllib.parse.urlencode(
        {
            "grant_type": "password",
            "client_id": "admin-cli",
            "username": "admin",
            "password": "admin",
        }
    ).encode()
    try:
        with urllib.request.urlopen(
            f"{KEYCLOAK_URL}/realms/master/protocol/openid-connect/token",
            token_body,
            timeout=60,
        ) as r:
            token = json.load(r)["access_token"]
        query = urllib.parse.urlencode({"username": ADMIN_USERNAME, "exact": "true"})
        req = urllib.request.Request(
            f"{KEYCLOAK_URL}/admin/realms/ecommerce/users?{query}",
            headers={"Authorization": f"Bearer {token}"},
        )
        with urllib.request.urlopen(req, timeout=60) as r:
            users = json.load(r)
    except (urllib.error.URLError, KeyError) as e:
        sys.exit(f"cannot read admin user from Keycloak at {KEYCLOAK_URL}: {e}")
    if not users:
        sys.exit(f"admin user {ADMIN_USERNAME} not found in Keycloak realm ecommerce")
    return users[0]["id"]


def icon_file(icon: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", icon.lower()).strip("-") + ".png"


def sql_text(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument(
        "--force", action="store_true", help="ghi đè cả danh mục đã có ảnh"
    )
    args = parser.parse_args()

    icon_by_slug: dict[str, str] = json.loads((HERE / "icons.json").read_text())
    rows = psql(
        "SELECT id, trim(slug), image IS NOT NULL FROM catalog_service.categories ORDER BY id;"
    ).splitlines()
    targets = []
    for row in rows:
        category_id, slug, has_image = row.split("|")
        if has_image == "t" and not args.force:
            continue
        icon = icon_by_slug.get(slug)
        if icon is None:
            print(f"skip {slug}: no icon mapped in icons.json")
            continue
        targets.append((category_id, slug, HERE / "icons" / icon_file(icon)))
    if not targets:
        print("every category already has an image; use --force to overwrite")
        return

    owner_id = admin_owner_id()
    ids = SnowflakeIds(SEED_NODE_ID)
    now = datetime.now(UTC)
    uploads = []
    for category_id, slug, path in targets:
        media_id = ids.next()
        key = f"category_image/{now.year:04d}/{now.month:02d}/{media_id}.png"
        uploads.append((category_id, slug, path, media_id, key))

    # Bước 1: PUT lên MinIO như trình duyệt admin PUT bằng URL ký sẵn.
    copies = " && ".join(
        f"mc cp -q --attr Content-Type=image/png /icons/{p.name} local/{BUCKET}/{k} >/dev/null"
        for _, _, p, _, k in uploads
    )
    run(
        [
            "docker",
            "run",
            "--rm",
            "--network",
            NETWORK,
            "-v",
            f"{HERE / 'icons'}:/icons:ro",
            "--entrypoint",
            "sh",
            MINIO_IMAGE,
            "-c",
            f"mc alias set local http://minio:9000 minioadmin minioadmin >/dev/null && {copies}",
        ]
    )

    # Bước 2 và 3: bản ghi media READY (như sau /complete) và gắn URL vào danh mục, trong một transaction.
    statements = ["BEGIN;"]
    for category_id, slug, path, media_id, key in uploads:
        statements.append(
            "INSERT INTO media.media (id, owner_id, purpose, object_key, file_name, content_type, size_bytes, status, completed_at) "
            f"VALUES ({media_id}, {sql_text(owner_id)}, 'CATEGORY_IMAGE', {sql_text(key)}, {sql_text(slug + '.png')}, "
            f"'image/png', {path.stat().st_size}, 'READY', now());"
        )
        statements.append(
            f"UPDATE catalog_service.categories SET image = {sql_text(MEDIA_PUBLIC_URL + key)}, "
            f"version = version + 1, updated_at = now() WHERE id = {category_id};"
        )
    statements.append("COMMIT;")
    psql("\n".join(statements))
    print(
        f"uploaded {len(uploads)} category icons to s3://{BUCKET}/category_image/ and linked them to categories"
    )


if __name__ == "__main__":
    main()
