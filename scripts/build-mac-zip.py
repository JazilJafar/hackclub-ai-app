"""Build a macOS .app zip from the official Electron darwin zip.

Runs on Windows/Linux without extracting to disk, so framework symlinks are
preserved through their zip external attributes.
"""
import argparse
import os
import plistlib
import shutil
import zipfile

SOURCE_APP = "Electron.app"

README = """Hack Club AI Studio for macOS
=============================

This build is unsigned (no Apple Developer ID), so macOS Gatekeeper will warn
the first time you open it.

1. Drag "Hack Club AI Studio.app" into your Applications folder.
2. Remove the quarantine flag (Terminal):

   xattr -dr com.apple.quarantine "/Applications/Hack Club AI Studio.app"

3. Optional, if it still refuses to launch — ad-hoc sign it:

   codesign --force --deep --sign - "/Applications/Hack Club AI Studio.app"

4. Right-click the app and choose "Open", then confirm.

You can also double-click "First Run (macOS).command", which does steps 2-4.
"""

FIRST_RUN = """#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
APP="$DIR/Hack Club AI Studio.app"
if [ ! -d "$APP" ]; then
  APP="$DIR/$(cd "$DIR" && ls -d *.app 2>/dev/null | head -n 1)"
fi
if [ -z "$APP" ] || [ ! -d "$APP" ]; then
  echo "Could not find the .app next to this script."
  read -r -p "Press Enter to close."
  exit 1
fi
xattr -dr com.apple.quarantine "$APP" 2>/dev/null || true
codesign --force --deep --sign - "$APP" 2>/dev/null || true
open "$APP"
"""


def add_file(zout: zipfile.ZipFile, name: str, data: bytes, mode: int) -> None:
    info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.external_attr = (mode << 16)
    info.compress_type = zipfile.ZIP_DEFLATED
    zout.writestr(info, data)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--electron-zip", required=True)
    ap.add_argument("--asar", required=True)
    ap.add_argument("--icns", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--app-name", default="Hack Club AI Studio")
    ap.add_argument("--bundle-id", default="com.hackclub.ai.studio")
    ap.add_argument("--version", default="1.0.0")
    args = ap.parse_args()

    app_dir = args.app_name + ".app"
    with open(args.asar, "rb") as fh:
        asar = fh.read()
    with open(args.icns, "rb") as fh:
        icns = fh.read()

    written_asar = False
    with zipfile.ZipFile(args.electron_zip) as zin, zipfile.ZipFile(
        args.out, "w", zipfile.ZIP_DEFLATED, compresslevel=6
    ) as zout:
        for info in zin.infolist():
            name = info.filename
            if name == SOURCE_APP + "/Contents/Resources/default_app.asar":
                continue
            if not (name == SOURCE_APP or name.startswith(SOURCE_APP + "/")):
                continue

            rel = name[len(SOURCE_APP):]
            new_name = app_dir + rel
            is_dir = name.endswith("/")

            data = None
            if name == SOURCE_APP + "/Contents/Info.plist":
                plist = plistlib.loads(zin.read(info))
                plist["CFBundleDisplayName"] = args.app_name
                plist["CFBundleName"] = args.app_name
                plist["CFBundleIdentifier"] = args.bundle_id
                plist["CFBundleShortVersionString"] = args.version
                plist["CFBundleVersion"] = args.version
                plist["CFBundleIconFile"] = "electron.icns"
                plist["NSHumanReadableCopyright"] = (
                    "Unofficial desktop client for Hack Club AI."
                )
                data = plistlib.dumps(plist, fmt=plistlib.FMT_XML, sort_keys=False)
            elif name == SOURCE_APP + "/Contents/Resources/electron.icns":
                data = icns
            elif name == SOURCE_APP + "/Contents/Resources/app.asar":
                data = asar
                written_asar = True

            out_info = zipfile.ZipInfo(new_name, info.date_time)
            out_info.create_system = info.create_system
            out_info.internal_attr = info.internal_attr
            out_info.external_attr = info.external_attr
            if is_dir:
                out_info.compress_type = zipfile.ZIP_STORED
            else:
                out_info.compress_type = zipfile.ZIP_DEFLATED

            if is_dir:
                zout.writestr(out_info, b"")
            elif data is not None:
                zout.writestr(out_info, data)
            else:
                with zin.open(info) as src, zout.open(out_info, "w") as dst:
                    shutil.copyfileobj(src, dst, 1024 * 1024)

        if not written_asar:
            add_file(
                zout,
                app_dir + "/Contents/Resources/app.asar",
                asar,
                0o100644,
            )

        add_file(zout, "README-macOS.txt", README.encode("utf-8"), 0o100644)
        add_file(
            zout,
            "First Run (macOS).command",
            FIRST_RUN.encode("utf-8"),
            0o100755,
        )

    with zipfile.ZipFile(args.out) as z:
        names = z.namelist()
        symlinks = [
            i
            for i in z.infolist()
            if ((i.external_attr >> 16) & 0o170000) == 0o120000
        ]
        asar_entry = app_dir + "/Contents/Resources/app.asar"
        assert asar_entry in names, "missing app.asar"
        assert app_dir + "/Contents/Resources/default_app.asar" not in names
        assert len(symlinks) >= 10, "symlinks were not preserved"
        plist = plistlib.loads(z.read(app_dir + "/Contents/Info.plist"))
        assert plist["CFBundleIdentifier"] == args.bundle_id
        print(
            "wrote %s | entries=%d symlinks=%d asar=%.1fMB | id=%s"
            % (
                args.out,
                len(names),
                len(symlinks),
                z.getinfo(asar_entry).file_size / (1024 * 1024),
                plist["CFBundleIdentifier"],
            )
        )


if __name__ == "__main__":
    main()
