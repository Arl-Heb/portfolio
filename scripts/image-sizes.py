"""Writes js/image-sizes.js: the width and height of every picture in img/.

The case study pictures load as you scroll to them. Without their sizes in
the page the browser can't leave the right gap for one until it arrives, so
the text below jumps down, and a jump to a later section lands in the wrong
place. With the sizes it holds the space from the start.

Needs Pillow (pip install pillow). Run after adding or changing a picture:
    python3 scripts/image-sizes.py
tests/images.spec.js fails if a size in the file doesn't match its picture.
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sizes = {}
for name in sorted(os.listdir(os.path.join(ROOT, "img"))):
    if name.lower().endswith((".webp", ".png", ".jpg", ".jpeg")):
        with Image.open(os.path.join(ROOT, "img", name)) as picture:
            sizes[name] = list(picture.size)

lines = ",\n".join(f"  {json.dumps(name)}: {json.dumps(size)}" for name, size in sizes.items())
with open(os.path.join(ROOT, "js", "image-sizes.js"), "w", encoding="utf-8") as out:
    out.write("// made by scripts/image-sizes.py, don't edit by hand.\n"
              "// [width, height] of every picture in img/, so the page can hold\n"
              "// each one's space before it loads (see dims() in projects.js)\n"
              "window.IMG_SIZES = {\n" + lines + "\n};\n")
print(f"wrote js/image-sizes.js ({len(sizes)} pictures)")
