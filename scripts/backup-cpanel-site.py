#!/usr/bin/env python3
"""
Full-site backup from cPanel via FTP.

Downloads:
  - public_html/  (sitio en producción + api/)
  - private/      (configs de mail/leads, si existen)

Creates a timestamped .tar.gz under BACKUP_DIR and prunes old archives.

Usage:
  CPANEL_HOST=65.99.205.72 \\
  CPANEL_USER=alimen19 \\
  CPANEL_PASS='...' \\
  python3 scripts/backup-cpanel-site.py

Optional env:
  BACKUP_DIR   default: ./backups/cpanel
  KEEP         default: 8
  INCLUDE_PRIVATE  default: 1
"""
from __future__ import annotations

import ftplib
import os
import shutil
import tarfile
import time
from pathlib import Path
from typing import Callable

HOST = os.environ["CPANEL_HOST"]
USER = os.environ["CPANEL_USER"]
PASS = os.environ["CPANEL_PASS"]
BACKUP_DIR = Path(
    os.environ.get(
        "BACKUP_DIR",
        Path(__file__).resolve().parents[1] / "backups" / "cpanel",
    )
).resolve()
KEEP = max(1, int(os.environ.get("KEEP", "8")))
INCLUDE_PRIVATE = os.environ.get("INCLUDE_PRIVATE", "1").strip() not in {
    "0",
    "false",
    "False",
    "no",
}
MAX_RETRIES = int(os.environ.get("FTP_RETRIES", "5"))

REMOTE_ROOTS = ["public_html"]
if INCLUDE_PRIVATE:
    REMOTE_ROOTS.append("private")


class FtpSession:
    def __init__(self) -> None:
        self.ftp: ftplib.FTP | None = None
        self.connect()

    def connect(self) -> None:
        if self.ftp is not None:
            try:
                self.ftp.quit()
            except Exception:
                try:
                    self.ftp.close()
                except Exception:
                    pass
        ftp = ftplib.FTP()
        ftp.connect(HOST, 21, timeout=120)
        ftp.login(USER, PASS)
        ftp.set_pasv(True)
        # Keepalive-ish: Pure-FTPd idle disconnects are common on long mirrors.
        ftp.sock.settimeout(120)
        self.ftp = ftp
        print(f"  FTP connected ({HOST})")

    def with_retry(self, label: str, fn: Callable[[ftplib.FTP], object]) -> object:
        last: Exception | None = None
        for attempt in range(1, MAX_RETRIES + 1):
            assert self.ftp is not None
            try:
                return fn(self.ftp)
            except (EOFError, BrokenPipeError, ConnectionError, OSError, ftplib.error_temp) as exc:
                last = exc
                print(f"  retry {attempt}/{MAX_RETRIES} after error on {label}: {exc}")
                time.sleep(min(2 * attempt, 10))
                self.connect()
            except ftplib.error_perm as exc:
                # 550 etc — usually real permission/missing; don't spin forever
                raise exc
        assert last is not None
        raise last


def mlsd_entries(ftp: ftplib.FTP, path: str) -> list[tuple[str, dict[str, str]]]:
    try:
        return list(ftp.mlsd(path))
    except (ftplib.error_perm, AttributeError):
        # Fallback: nlst + TYPE guess via cwd/size
        names = []
        try:
            names = ftp.nlst(path)
        except ftplib.error_perm:
            return []
        out: list[tuple[str, dict[str, str]]] = []
        for raw in names:
            base = raw.rstrip("/").split("/")[-1]
            if base in (".", ".."):
                continue
            full = raw if "/" in raw else f"{path.rstrip('/')}/{base}"
            facts: dict[str, str] = {}
            cwd = ftp.pwd()
            try:
                ftp.cwd(full)
                ftp.cwd(cwd)
                facts["type"] = "dir"
            except ftplib.error_perm:
                facts["type"] = "file"
            out.append((base, facts))
        return out


def download_file(session: FtpSession, remote: str, local: Path) -> int:
    local.parent.mkdir(parents=True, exist_ok=True)

    def _retr(ftp: ftplib.FTP) -> int:
        with local.open("wb") as fh:
            ftp.retrbinary(f"RETR {remote}", fh.write)
        return local.stat().st_size

    size = session.with_retry(f"RETR {remote}", _retr)
    return int(size) if isinstance(size, int) else local.stat().st_size


def download_tree(session: FtpSession, remote_root: str, local_root: Path) -> tuple[int, int]:
    def root_exists(ftp: ftplib.FTP) -> bool:
        cwd = ftp.pwd()
        try:
            ftp.cwd(remote_root)
            ftp.cwd(cwd)
            return True
        except ftplib.error_perm:
            return False

    if not session.with_retry(f"cwd {remote_root}", root_exists):
        print(f"  skip missing remote path: {remote_root}")
        return 0, 0

    stack = [remote_root]
    files = 0
    total_bytes = 0

    while stack:
        current = stack.pop()

        def list_dir(ftp: ftplib.FTP, path: str = current) -> list[tuple[str, dict[str, str]]]:
            return mlsd_entries(ftp, path)

        entries = session.with_retry(f"LIST {current}", list_dir)
        assert isinstance(entries, list)

        for name, facts in entries:
            if name in (".", ".."):
                continue
            remote = f"{current.rstrip('/')}/{name}"
            typ = (facts.get("type") or "").lower()
            if typ in {"dir", "cdir", "pdir"}:
                stack.append(remote)
                continue
            if typ and typ not in {"file", ""}:
                # skip symlinks / other
                continue

            local = local_root / remote[len(remote_root) :].lstrip("/")
            try:
                size = download_file(session, remote, local)
                files += 1
                total_bytes += size
                if files == 1 or files % 40 == 0:
                    print(f"  [{files}] {remote} ({size} bytes)")
            except ftplib.error_perm as exc:
                print(f"  WARN skip {remote}: {exc}")

    return files, total_bytes


def prune_old(backup_dir: Path, keep: int) -> None:
    archives = sorted(
        backup_dir.glob("alimentos-site-*.tar.gz"),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    for old in archives[keep:]:
        print(f"  prune {old.name}")
        old.unlink(missing_ok=True)


def main() -> int:
    stamp = time.strftime("%Y%m%d-%H%M%S")
    work = BACKUP_DIR / f"work-{stamp}"
    archive = BACKUP_DIR / f"alimentos-site-{stamp}.tar.gz"

    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    # cleanup aborted runs
    for stale in BACKUP_DIR.glob("work-*"):
        if stale.is_dir():
            print(f"==> Removing stale {stale.name}")
            shutil.rmtree(stale, ignore_errors=True)

    work.mkdir(parents=True, exist_ok=True)

    print(f"==> Connecting {HOST} as {USER}")
    session = FtpSession()
    t0 = time.time()
    total_files = 0
    total_bytes = 0

    for remote_root in REMOTE_ROOTS:
        print(f"==> Downloading {remote_root}/")
        files, nbytes = download_tree(session, remote_root, work / remote_root)
        total_files += files
        total_bytes += nbytes
        print(f"  done {remote_root}: {files} files, {nbytes / (1024 * 1024):.1f} MB")

    try:
        assert session.ftp is not None
        session.ftp.quit()
    except Exception:
        pass

    print(f"==> Creating archive {archive.name}")
    with tarfile.open(archive, "w:gz") as tar:
        tar.add(work, arcname=f"alimentos-site-{stamp}")

    shutil.rmtree(work, ignore_errors=True)

    print(f"==> Pruning (keep={KEEP})")
    prune_old(BACKUP_DIR, KEEP)

    mb = archive.stat().st_size / (1024 * 1024)
    print(
        f"\nBackup complete in {time.time() - t0:.1f}s\n"
        f"  files: {total_files}\n"
        f"  downloaded: {total_bytes / (1024 * 1024):.1f} MB\n"
        f"  archive: {archive} ({mb:.1f} MB)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
