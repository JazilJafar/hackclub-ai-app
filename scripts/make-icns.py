"""Assemble a PNG-based .icns from pre-rendered square PNGs."""
import argparse
import os
import struct

TYPES = [
    (16, "icp4"),
    (32, "icp5"),
    (64, "icp6"),
    (128, "ic07"),
    (256, "ic08"),
    (512, "ic09"),
    (1024, "ic10"),
]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--png-dir", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    chunks = []
    for size, kind in TYPES:
        path = os.path.join(args.png_dir, "icon-%d.png" % size)
        with open(path, "rb") as fh:
            data = fh.read()
        chunks.append(kind.encode("ascii") + struct.pack(">I", 8 + len(data)) + data)

    body = b"".join(chunks)
    icns = b"icns" + struct.pack(">I", 8 + len(body)) + body
    with open(args.out, "wb") as fh:
        fh.write(icns)
    print("wrote %s (%d bytes)" % (args.out, len(icns)))


if __name__ == "__main__":
    main()
