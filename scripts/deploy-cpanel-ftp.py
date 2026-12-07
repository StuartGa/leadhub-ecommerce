#!/usr/bin/env python3
"""Backup WordPress public_html and upload dist/ via FTP."""
from __future__ import annotations

import ftplib
import os
import sys
import time
from pathlib import Path

HOST = os.environ["CPANEL_HOST"]
USER = os.environ["CPANEL_USER"]
PASS = os.environ["CPANEL_PASS"]
DIST = Path(os.environ.get("DIST_DIR", "dist")).resolve()
MAIL_FROM = os.environ.get(
    "MAIL_FROM", "San Patric Leads <noreply@alimentosconvenientes.com.mx>"
)
RELAY_SECRET = os.environ.get("RELAY_SECRET") or os.urandom(32).hex()

KEEP = {".well-known"}  # preserve ACME / SSL challenges


def connect() -> ftplib.FTP:
    ftp = ftplib.FTP()
    ftp.connect(HOST, 21, timeout=60)
    ftp.login(USER, PASS)
    ftp.set_pasv(True)
    return ftp


def ensure_dir(ftp: ftplib.FTP, path: str) -> None:
    parts = [p for p in path.strip("/").split("/") if p]
    cur = ""
    for part in parts:
        cur = f"{cur}/{part}" if cur else part
        try:
            ftp.mkd(cur)
        except ftplib.error_perm:
            pass


def list_names(ftp: ftplib.FTP, path: str) -> list[str]:
    ftp.cwd("/")
    try:
        return [n for n in ftp.nlst(path) if not n.endswith("/.")]
    except ftplib.error_perm:
        return []


def basename(entry: str) -> str:
    return entry.rstrip("/").split("/")[-1]


def is_dir(ftp: ftplib.FTP, path: str) -> bool:
    cwd = ftp.pwd()
    try:
        ftp.cwd(path)
        ftp.cwd(cwd)
        return True
    except ftplib.error_perm:
        return False


def move_tree(ftp: ftplib.FTP, src: str, dest: str) -> None:
    """RNFR/RNTO when possible; otherwise recurse."""
    try:
        ftp.rename(src, dest)
        print(f"  moved {src} -> {dest}")
        return
    except ftplib.error_perm as exc:
        print(f"  rename failed ({exc}); copying recursively {src}")

    if is_dir(ftp, src):
        ensure_dir(ftp, dest)
        for name in ftp.nlst(src):
            base = basename(name)
            if base in (".", ".."):
                continue
            move_tree(ftp, f"{src}/{base}", f"{dest}/{base}")
        try:
            ftp.rmd(src)
        except ftplib.error_perm:
            pass
    else:
        # download + upload + delete — only for small leftovers
        raise RuntimeError(f"Cannot move file without rename: {src}")


def upload_file(ftp: ftplib.FTP, local: Path, remote: str) -> None:
    ensure_dir(ftp, str(Path(remote).parent).replace("\\", "/"))
    with local.open("rb") as fh:
        ftp.storbinary(f"STOR {remote}", fh)


def upload_tree(ftp: ftplib.FTP, local_root: Path, remote_root: str) -> None:
    files = [p for p in local_root.rglob("*") if p.is_file() and p.name != ".DS_Store"]
    total = len(files)
    for i, path in enumerate(files, 1):
        rel = path.relative_to(local_root).as_posix()
        remote = f"{remote_root}/{rel}"
        if i == 1 or i % 25 == 0 or i == total:
            print(f"  upload [{i}/{total}] {rel}")
        upload_file(ftp, path, remote)


def main() -> int:
    if not DIST.is_dir():
        print(f"Missing dist: {DIST}", file=sys.stderr)
        return 1

    stamp = time.strftime("%Y%m%d-%H%M%S")
    backup = f"backup-wp-{stamp}"

    print(f"==> Connecting to {HOST} as {USER}")
    ftp = connect()

    print(f"==> Creating backup folder ~/{backup}")
    ensure_dir(ftp, backup)

    print("==> Moving current public_html contents into backup (keeping .well-known)")
    ftp.cwd("/public_html")
    names = [basename(n) for n in ftp.nlst()]
    names = [n for n in names if n not in (".", "..")]
    ftp.cwd("/")
    for name in names:
        if name in KEEP:
            print(f"  keep public_html/{name}")
            continue
        move_tree(ftp, f"public_html/{name}", f"{backup}/{name}")

    print(f"==> Uploading site from {DIST}")
    upload_tree(ftp, DIST, "public_html")

    print("==> Installing mail relay")
    ensure_dir(ftp, "private")
    ensure_dir(ftp, "public_html/api")

    config = f"""<?php

return [
    'secret' => '{RELAY_SECRET}',
    'default_from' => '{MAIL_FROM}',
    'allowed_recipients' => [
        'fhassey@alimentosconvenientes.com.mx',
        'oluna@alimentosconvenientes.com.mx',
    ],
];
"""
    config_path = Path("/tmp/mail-relay-config-prod.php")
    config_path.write_text(config)
    upload_file(ftp, config_path, "private/mail-relay-config.php")

    root = DIST.parent if (DIST.parent / "cpanel").is_dir() else Path.cwd()
    upload_file(ftp, root / "cpanel" / "mail-relay.php", "public_html/api/mail-relay.php")
    upload_file(ftp, root / "cpanel" / "api.htaccess", "public_html/api/.htaccess")
    config_path.unlink(missing_ok=True)

    print("==> Verifying remote files")
    for path in (
        "public_html/index.html",
        "public_html/horeca/index.html",
        "public_html/api/mail-relay.php",
        "private/mail-relay-config.php",
    ):
        try:
            ftp.size(path)
            print(f"  OK {path}")
        except ftplib.error_perm as exc:
            print(f"  MISSING {path}: {exc}")

    ftp.quit()

    print("\nDeploy complete.")
    print(f"Backup folder on server: ~/{backup}")
    print("\nVercel env to set:")
    print(f"  MAIL_RELAY_URL=https://www.alimentosconvenientes.com.mx/api/mail-relay.php")
    print(f"  MAIL_RELAY_SECRET={RELAY_SECRET}")
    print(f"  EMAIL_FROM={MAIL_FROM}")
    # Persist secret for follow-up without re-printing in chat if redirected
    Path("/tmp/cpanel_relay_secret.txt").write_text(RELAY_SECRET)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
