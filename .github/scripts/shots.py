"""Refresh the portfolio preview screenshots of the live stores.
Runs in GitHub Actions (see workflows/screenshots.yml). A shot is only replaced
when the page loaded properly, so a blocked or broken load keeps the old image."""
import os, sys, shutil
from playwright.sync_api import sync_playwright

OUT = os.environ.get("SHOT_OUT", "docs/img")
SITES = {
    "mua": os.environ.get("MUA_URL", "https://muasupply.com"),
    "nso": os.environ.get("NSO_URL", "https://nailsupplyonline.com"),
}
KINDS = {
    "desktop": dict(viewport={"width": 1440, "height": 900}, device_scale_factor=1, clip_h=4200, quality=76),
    "mobile": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, clip_h=3000, quality=72),
}
BAD = ("just a moment", "access denied", "attention required", "403", "404", "password")
HIDE = '[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[id*="consent" i],[class*="newsletter-popup" i]{display:none!important}'
# Shopify themes fade products in on scroll; show them right away so no shot is taken mid-fade.
SHOW = '.scroll-trigger{opacity:1!important;transform:none!important;animation:none!important}'

def shoot(browser, key, url, kind, cfg):
    cfg = dict(cfg); clip_h = cfg.pop("clip_h"); quality = cfg.pop("quality")
    ctx = browser.new_context(locale="en-US", reduced_motion="reduce", **cfg)
    page = ctx.new_page()
    try:
        try:
            page.goto(url, wait_until="networkidle", timeout=60000)
        except Exception:
            page.wait_for_timeout(3000)  # networkidle can time out on busy stores; the page is usually fine
        page.wait_for_timeout(2500)
        page.keyboard.press("Escape")
        page.add_style_tag(content=HIDE + SHOW)
        y = 0
        while y < clip_h:  # trigger lazy-loaded images
            page.evaluate("y => window.scrollTo(0, y)", y); page.wait_for_timeout(180); y += 500
        page.evaluate("window.scrollTo(0, 0)"); page.wait_for_timeout(1200)
        title = (page.title() or "").lower()
        height = page.evaluate("document.documentElement.scrollHeight")
        if height < 900 or any(b in title for b in BAD):
            print(f"SKIP {key}-{kind}: title={title!r} height={height}"); return False
        w = cfg["viewport"]["width"]
        tmp = f"/tmp/{key}-{kind}.jpg"
        page.screenshot(path=tmp, type="jpeg", quality=quality, full_page=True,
                        clip={"x": 0, "y": 0, "width": w, "height": min(height, clip_h)})
        os.makedirs(OUT, exist_ok=True)
        shutil.move(tmp, os.path.join(OUT, f"{key}-{kind}.jpg"))
        print(f"OK   {key}-{kind}: page height {height}")
        return True
    except Exception as e:
        print(f"FAIL {key}-{kind}: {e}"); return False
    finally:
        ctx.close()

with sync_playwright() as p:
    browser = p.chromium.launch()
    results = [shoot(browser, k, u, kind, cfg) for k, u in SITES.items() for kind, cfg in KINDS.items()]
    browser.close()
# Fail the run only if nothing worked at all, so one bad shot never blocks the others.
sys.exit(0 if any(results) else 1)
