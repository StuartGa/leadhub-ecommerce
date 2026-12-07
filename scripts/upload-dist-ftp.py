#!/usr/bin/env python3
"""Upload dist/ over public_html via FTP (no backup, no mail-relay changes)."""
from __future__ import annotations

import ftplib
import os
import time
from pathlib import Path

HOST = os.environ["CPANEL_HOST"]
USER = os.environ["CPANEL_USER"]
PASS = os.environ["CPANEL_PASS"]
DIST = Path(os.environ.get("DIST_DIR", "dist")).resolve()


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


def upload_file(ftp: ftplib.FTP, local: Path, remote: str) -> None:
    parent = str(Path(remote).parent).replace("\\", "/")
    if parent not in (".", "public_html", "/"):
        ensure_dir(ftp, parent)
    with local.open("rb") as fh:
        ftp.storbinary(f"STOR {remote}", fh)


def main() -> int:
    if not DIST.is_dir():
        raise SystemExit(f"Missing dist: {DIST}")

    print(f"==> Connecting {HOST} as {USER}")
    ftp = connect()
    files = [p for p in DIST.rglob("*") if p.is_file() and p.name != ".DS_Store"]
    total = len(files)
    print(f"==> Uploading {total} files -> public_html/")
    t0 = time.time()
    for i, path in enumerate(files, 1):
        rel = path.relative_to(DIST).as_posix()
        if i == 1 or i % 40 == 0 or i == total:
            print(f"  [{i}/{total}] {rel}")
        upload_file(ftp, path, f"public_html/{rel}")

    for path in (
        "public_html/index.html",
        "public_html/.htaccess",
        "public_html/horeca/index.html",
    ):
        try:
            print(f"  OK {path} ({ftp.size(path)} bytes)")
        except ftplib.error_perm as exc:
            print(f"  MISSING {path}: {exc}")

    ftp.quit()
    print(f"\nDeploy complete in {time.time() - t0:.1f}s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
