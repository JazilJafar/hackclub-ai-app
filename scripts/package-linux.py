#!/usr/bin/env python3
"""Package the Linux build output into a portable .tar.gz with sane
Unix permissions (works when cross-building from Windows, where the
host filesystem cannot store executable bits).

Usage: python scripts/package-linux.py <src-dir> <out-file>
"""
import os
import sys
import tarfile


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2

    src = os.path.abspath(sys.argv[1])
    out = os.path.abspath(sys.argv[2])
    base = os.path.basename(src)
    if not os.path.isdir(src):
        print(f"Source directory not found: {src}")
        return 1

    os.makedirs(os.path.dirname(out), exist_ok=True)

    def add(tar, full, arcname, mode, kind):
        info = tar.gettarinfo(full, arcname=arcname)
        info.mode = mode
        info.uid = 0
        info.gid = 0
        info.uname = ""
        info.gname = ""
        if kind == "dir":
            tar.addfile(info)
        else:
            with open(full, "rb") as fh:
                tar.addfile(info, fh)

    mode = "w:xz" if out.endswith((".xz", ".txz")) else "w:gz"
    with tarfile.open(out, mode, format=tarfile.GNU_FORMAT) as tar:
        add(tar, src, base, 0o755, "dir")
        for root, dirs, files in os.walk(src):
            dirs.sort()
            files.sort()
            rel_root = os.path.relpath(root, os.path.dirname(src))
            for d in dirs:
                full = os.path.join(root, d)
                arc = os.path.join(rel_root, d).replace(os.sep, "/")
                add(tar, full, arc, 0o755, "dir")
            for f in files:
                full = os.path.join(root, f)
                arc = os.path.join(rel_root, f).replace(os.sep, "/")
                add(tar, full, arc, 0o755, "file")

    print(f"Created {out} ({os.path.getsize(out) / (1024 * 1024):.1f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
