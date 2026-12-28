"""Make small WebP copies of the preview images for the home strip and project tiles.
The full-size originals are still used when a project is opened.
Output: docs/img/s/<name>.webp, and docs/img/s/cert-<ID>.webp for Coursera previews."""
import io, os, re, urllib.request
from PIL import Image

ROOT = os.environ.get("SITE_ROOT", "docs")
OUT = os.path.join(ROOT, "img", "s")
os.makedirs(OUT, exist_ok=True)
html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()

def save(im, name, width, quality=62):
    im = im.convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, name + ".webp")
    im.save(path, "WEBP", quality=quality, method=6)
    print(f"OK   {name}: {os.path.getsize(path) // 1024} KB")

for src in sorted(set(re.findall(r'(?:src|srcset|data-full)="(img/[\w-]+\.(?:jpg|png|webp))"', html))):
    name = os.path.splitext(os.path.basename(src))[0]
    try:
        save(Image.open(os.path.join(ROOT, src)), name, 520 if name.endswith("-mobile") else 760)
    except Exception as e:
        print(f"FAIL {name}: {e}")  # the page falls back to the full-size image

for url, cid in sorted(set(re.findall(r'src="(https://[^"]+~([A-Z0-9]+)\.jpeg)"', html))):
    if os.path.exists(os.path.join(OUT, f"cert-{cid}.webp")):
        continue  # certificates do not change
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            save(Image.open(io.BytesIO(r.read())), "cert-" + cid, 520, 70)
    except Exception as e:
        print(f"FAIL cert-{cid}: {e}")
