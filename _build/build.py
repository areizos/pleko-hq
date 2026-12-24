#!/usr/bin/env python3
"""Builds hq.js from the parts in /src (joined in name order, nothing else changed).

  python3 _build/build.py          writes hq.js
  python3 _build/build.py --check  only says whether hq.js matches the parts (exit 1 if not)

The parts are not separate programs: together they are one function, so each part
only makes sense joined with the others. Never edit hq.js by hand.
"""
import pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
parts = sorted((root / "src").glob("*.js"))
built = "".join(p.read_text(encoding="utf-8") for p in parts)
target = root / "hq.js"
current = target.read_text(encoding="utf-8") if target.exists() else ""

if "--check" in sys.argv:
    if built == current:
        print("hq.js matches the %d parts in /src." % len(parts))
        sys.exit(0)
    print("hq.js does NOT match /src. Run: python3 _build/build.py")
    sys.exit(1)

target.write_text(built, encoding="utf-8")
print("hq.js written from %d parts (%d characters)." % (len(parts), len(built)))
