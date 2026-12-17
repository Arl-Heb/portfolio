"""Makes the 1200x630 share image for each case study (og/<slug>.jpg).

That's the picture LinkedIn, Messenger, email and search show when a case
study link is shared. Night background, the cover image on the right, the
title in Sora on the left. JPG because not every site reads WebP previews.

Needs Pillow (pip install pillow). Run after adding or changing a cover:
    python3 scripts/make-og-images.py
then npm run build:pages so the pages point at the new images.
"""
import json
import os
import subprocess

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
NIGHT = (21, 20, 18)        # --night
TEXT = (239, 235, 226)      # --text
GREY = (162, 157, 146)      # --grey
AQUA = (127, 227, 212)      # --aqua
LINE = (58, 56, 52)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_BOLD = os.path.join(ROOT, "fonts", "sora-latin-700-normal.woff2")
FONT_TEXT = os.path.join(ROOT, "fonts", "inter-latin-400-normal.woff2")
FONT_LABEL = os.path.join(ROOT, "fonts", "inter-latin-500-normal.woff2")

# the project data, read the same way the build script does
LOAD = """
const vm = require("vm"), fs = require("fs");
const ctx = { window: {}, document: {}, fetch: () => Promise.reject(), console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("js/charts.js", "utf8") + "\\n" + fs.readFileSync("js/projects.js", "utf8"), ctx);
process.stdout.write(JSON.stringify(ctx.window.PROJECTS.filter(p => p.sections.length)
  .map(p => ({ slug: p.slug, title: p.title, cover: p.cover }))));
"""


def wrap(draw, text, font, width):
    lines, line = [], ""
    for word in text.split():
        trial = (line + " " + word).strip()
        if draw.textlength(trial, font=font) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    lines.append(line)
    return lines


def card(project):
    img = Image.new("RGB", (W, H), NIGHT)
    draw = ImageDraw.Draw(img)

    # the cover, fitted (not cropped) into the right-hand panel
    box = (560, 60, 1150, 570)
    cover = os.path.join(ROOT, "img", project["cover"] or "")
    has_cover = project["cover"] and not project["cover"].endswith(".svg") and os.path.exists(cover)
    text_width = 440 if has_cover else 1000
    if has_cover:
        pic = Image.open(cover).convert("RGB")
        bw, bh = box[2] - box[0], box[3] - box[1]
        scale = min(bw / pic.width, bh / pic.height)
        pic = pic.resize((max(1, round(pic.width * scale)), max(1, round(pic.height * scale))), Image.LANCZOS)
        x = box[0] + (bw - pic.width) // 2
        y = box[1] + (bh - pic.height) // 2
        img.paste(pic, (x, y))
        draw.rectangle((x - 1, y - 1, x + pic.width, y + pic.height), outline=LINE, width=1)

    label = ImageFont.truetype(FONT_LABEL, 22)
    draw.text((60, 92), "CASE STUDY", font=label, fill=AQUA)

    # the title, as big as fits in four lines
    for size in (66, 60, 54, 48, 42):
        title_font = ImageFont.truetype(FONT_BOLD, size)
        lines = wrap(draw, project["title"], title_font, text_width)
        if len(lines) <= 4:
            break
    y = 140
    for line in lines:
        draw.text((60, y), line, font=title_font, fill=TEXT)
        y += round(size * 1.15)

    name = ImageFont.truetype(FONT_BOLD, 28)
    site = ImageFont.truetype(FONT_TEXT, 24)
    draw.line((60, 488, 140, 488), fill=AQUA, width=3)
    draw.text((60, 508), "Arleia Hebberd", font=name, fill=TEXT)
    draw.text((60, 548), "arleiahebberd.nz", font=site, fill=GREY)
    return img


def main():
    projects = json.loads(subprocess.check_output(["node", "-e", LOAD], cwd=ROOT))
    os.makedirs(os.path.join(ROOT, "og"), exist_ok=True)
    for project in projects:
        path = os.path.join(ROOT, "og", project["slug"] + ".jpg")
        card(project).save(path, "JPEG", quality=86, progressive=True)
        print("wrote", os.path.relpath(path, ROOT), os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    main()
